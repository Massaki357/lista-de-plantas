// Verifica no GitHub Releases se há versão nova e instala o APK.
import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import { startActivityAsync } from 'expo-intent-launcher';
import { Platform } from 'react-native';
import { avaliarRelease, espacoNecessario, type NovaVersao } from './versao.ts';

export const REPOSITORIO = 'Massaki357/lista-de-plantas';
const URL_ULTIMA = `https://api.github.com/repos/${REPOSITORIO}/releases/latest`;
/** Página da última versão, para baixar pelo navegador se a atualização pelo app falhar. */
export const PAGINA_ULTIMA = `https://github.com/${REPOSITORIO}/releases/latest`;

/** Versão instalada, ex.: "1.0.0". */
export const versaoAtual = Application.nativeApplicationVersion ?? '0.0.0';

const arquivoAtualizacao = () => new File(Paths.cache, 'atualizacao.apk');

/** Erro com a etapa em que a atualização parou, para mostrar a mensagem certa. */
export class ErroAtualizacao extends Error {
  constructor(
    public etapa: 'espaco' | 'download' | 'instalador',
    mensagem: string
  ) {
    super(mensagem);
  }
}

const mb = (bytes: number) => Math.ceil(bytes / 1048576);

/**
 * Consulta a última release. Retorna null se não houver versão nova,
 * se estiver sem internet ou se o GitHub não responder (nunca atrapalha o uso do app).
 */
export async function verificarAtualizacao(): Promise<NovaVersao | null> {
  if (Platform.OS !== 'android') return null;
  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 10000);
  try {
    const resposta = await fetch(URL_ULTIMA, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controle.signal,
    });
    if (!resposta.ok) return null;
    return avaliarRelease(await resposta.json(), versaoAtual);
  } catch {
    return null;
  } finally {
    clearTimeout(tempo);
  }
}

/** Apaga o APK de uma atualização anterior (já instalada ou abandonada) para liberar espaço. */
export function limparAtualizacaoAntiga() {
  try {
    const f = arquivoAtualizacao();
    if (f.exists) f.delete();
  } catch {
    // sem problema: tenta de novo na próxima abertura
  }
}

/** Baixa o APK novo e abre o instalador do Android. `aoProgredir` recebe de 0 a 1. */
export async function baixarEInstalar(
  nova: NovaVersao,
  aoProgredir: (fracao: number) => void
): Promise<void> {
  const destino = arquivoAtualizacao();
  // Se já baixou antes (ex.: o Android pediu permissão e fechou o instalador), usa o mesmo arquivo.
  const jaBaixado =
    destino.exists && nova.tamanhoBytes > 0 && destino.size === nova.tamanhoBytes;
  const arquivo = jaBaixado ? destino : await baixar(nova, aoProgredir);
  aoProgredir(1);

  try {
    const uri = await getContentUriAsync(arquivo.uri);
    await startActivityAsync('android.intent.action.VIEW', {
      data: uri,
      type: 'application/vnd.android.package-archive',
      flags: 1, // FLAG_GRANT_READ_URI_PERMISSION: o instalador pode ler o arquivo
    });
  } catch (e) {
    throw new ErroAtualizacao(
      'instalador',
      'Não foi possível abrir o instalador do Android.' + detalhe(e)
    );
  }
}

async function baixar(nova: NovaVersao, aoProgredir: (fracao: number) => void): Promise<File> {
  limparAtualizacaoAntiga();

  const precisa = espacoNecessario(nova.tamanhoBytes);
  let livre = Infinity;
  try {
    livre = Paths.availableDiskSpace;
  } catch {
    // se o celular não informar, tenta assim mesmo
  }
  if (livre < precisa) {
    throw new ErroAtualizacao(
      'espaco',
      `Pouco espaço no celular: a atualização precisa de uns ${mb(precisa)} MB livres e há ${mb(livre)} MB. ` +
        'Apague fotos, vídeos ou apps que não usa e tente de novo.'
    );
  }

  let arquivo: File;
  try {
    arquivo = await File.downloadFileAsync(nova.urlApk, arquivoAtualizacao(), {
      idempotent: true,
      onProgress: ({ bytesWritten, totalBytes }) => {
        const total = totalBytes > 0 ? totalBytes : nova.tamanhoBytes;
        if (total > 0) aoProgredir(Math.min(1, bytesWritten / total));
      },
    });
  } catch (e) {
    limparAtualizacaoAntiga();
    throw new ErroAtualizacao(
      'download',
      'O download da atualização parou. Verifique a internet (de preferência Wi-Fi) e tente de novo.' +
        detalhe(e)
    );
  }
  if (nova.tamanhoBytes > 0 && arquivo.size !== nova.tamanhoBytes) {
    limparAtualizacaoAntiga();
    throw new ErroAtualizacao(
      'download',
      'O arquivo da atualização veio incompleto. Verifique a internet e tente de novo.'
    );
  }
  return arquivo;
}

function detalhe(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  return m ? ` (${m.slice(0, 120)})` : '';
}

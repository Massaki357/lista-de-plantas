// Verifica no GitHub Releases se há versão nova e instala o APK.
import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import { startActivityAsync } from 'expo-intent-launcher';
import { Platform } from 'react-native';
import { avaliarRelease, type NovaVersao } from './versao.ts';

export const REPOSITORIO = 'Massaki357/lista-de-plantas';
const URL_ULTIMA = `https://api.github.com/repos/${REPOSITORIO}/releases/latest`;

/** Versão instalada, ex.: "1.0.0". */
export const versaoAtual = Application.nativeApplicationVersion ?? '0.0.0';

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

/** Baixa o APK novo e abre o instalador do Android. `aoProgredir` recebe de 0 a 1. */
export async function baixarEInstalar(
  nova: NovaVersao,
  aoProgredir: (fracao: number) => void
): Promise<void> {
  const destino = new File(Paths.cache, 'atualizacao.apk');
  if (destino.exists) destino.delete();
  const arquivo = await File.downloadFileAsync(nova.urlApk, destino, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      const total = totalBytes > 0 ? totalBytes : nova.tamanhoBytes;
      if (total > 0) aoProgredir(Math.min(1, bytesWritten / total));
    },
  });
  aoProgredir(1);
  const uri = await getContentUriAsync(arquivo.uri);
  await startActivityAsync('android.intent.action.VIEW', {
    data: uri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION: o instalador pode ler o arquivo
  });
}

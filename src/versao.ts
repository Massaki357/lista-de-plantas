// Regras de versão (funções puras, sem acesso à rede).

export type NovaVersao = {
  versao: string;
  urlApk: string;
  tamanhoBytes: number;
  notas: string;
};

/** Converte "v1.2.3" ou "1.2.3" em [1, 2, 3]. Retorna null se não for uma versão. */
function partes(versao: string): number[] | null {
  const m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/i.exec(versao.trim());
  if (!m) return null;
  return [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)];
}

/** true se `candidata` for maior que `atual`. Versões inválidas nunca são consideradas novas. */
export function ehMaisNova(candidata: string, atual: string): boolean {
  const a = partes(candidata);
  const b = partes(atual);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

type ReleaseGitHub = {
  tag_name?: unknown;
  body?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  assets?: { name?: unknown; browser_download_url?: unknown; size?: unknown }[];
};

/** Extrai da resposta do GitHub (releases/latest) a versão e o APK, se forem mais novos que `atual`. */
export function avaliarRelease(release: ReleaseGitHub, atual: string): NovaVersao | null {
  if (release.draft || release.prerelease || typeof release.tag_name !== 'string') return null;
  if (!ehMaisNova(release.tag_name, atual)) return null;
  const apk = release.assets?.find(
    (a) =>
      typeof a.name === 'string' &&
      a.name.toLowerCase().endsWith('.apk') &&
      typeof a.browser_download_url === 'string' &&
      a.browser_download_url.startsWith('https://')
  );
  if (!apk) return null;
  return {
    versao: release.tag_name.replace(/^v/i, ''),
    urlApk: apk.browser_download_url as string,
    tamanhoBytes: typeof apk.size === 'number' ? apk.size : 0,
    notas: typeof release.body === 'string' ? release.body.trim() : '',
  };
}

/** Tamanho padrão quando o GitHub não informa o tamanho do APK. */
const TAMANHO_PADRAO = 60 * 1048576;

/**
 * Espaço livre que a atualização precisa: o APK baixado, a cópia que o Android
 * faz ao instalar e a otimização do app (cerca de 2,5× o APK) e mais 50 MB de folga.
 */
export function espacoNecessario(tamanhoApk: number): number {
  const apk = tamanhoApk > 0 ? tamanhoApk : TAMANHO_PADRAO;
  return Math.ceil(apk * 2.5) + 50 * 1048576;
}

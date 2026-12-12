// Interpreta o texto lido de uma etiqueta de preço.
// Função pura: recebe os blocos devolvidos pelo OCR e não acessa nada do aparelho.

export type DadosEtiqueta = {
  /** Nome com o código do pote, ex.: "SUNPATIENS P13-02312". Vazio se não reconhecido. */
  nome: string;
  /** Preço em centavos, ex.: 800. null se não reconhecido. */
  valorCentavos: number | null;
};

/** true se a linha contém o código do pote (P13-02312). */
export const temCodigo = (linha: string) => RE_CODIGO.test(linha);

/** Letra O lida no lugar do zero. */
const trocarOPorZero = (s: string) => s.replace(/[oO]/g, '0');

/** Código do pote: P13-02312, P 13 - O2312, P9-00123... */
const RE_CODIGO = /\bP\s*([0-9oO]{1,3})\s*[-–—]\s*([0-9oO]{3,})\b/i;

/** "R$", "RS", "R $" seguido do valor (o valor é validado depois). */
const RE_PRECO = /(?:^|[^A-Za-zÀ-ÿ])R\s*[$S]\s*([0-9oO][0-9oO.,\s]*)/i;

/** Linha que é só "R$" (o OCR às vezes separa o símbolo do número). */
const RE_SO_SIMBOLO = /^R\s*[$S]$/i;

/** Logo da etiqueta (NK / NIKEY) e variações. */
const RE_LOGO = /^(N\s*K|.*N\s*I\s*K\s*E\s*Y.*)$/i;

/**
 * Converte o número que vem depois do "R$" em centavos.
 * Exige centavos (2 dígitos depois de vírgula ou ponto). Aceita milhar: 1.250,00.
 */
export function precoParaCentavos(bruto: string): number | null {
  const s = trocarOPorZero(bruto).replace(/\s+/g, '');
  const m = /^(\d{1,3}(?:[.,]\d{3})*|\d+)[.,](\d{2})(?!\d)/.exec(s);
  if (!m) return null;
  const inteiro = Number(m[1].replace(/[.,]/g, ''));
  const centavos = Number(m[2]);
  if (!Number.isFinite(inteiro)) return null;
  return inteiro * 100 + centavos;
}

type Preco = { indice: number; centavos: number };

function acharPreco(linhas: string[]): Preco | null {
  for (let i = 0; i < linhas.length; i++) {
    let linha = linhas[i];
    // "R$" sozinho numa linha e o número na linha seguinte
    if (RE_SO_SIMBOLO.test(linha) && i + 1 < linhas.length) {
      linha = `${linha} ${linhas[i + 1]}`;
    }
    const m = RE_PRECO.exec(linha);
    if (!m) continue;
    const centavos = precoParaCentavos(m[1]);
    if (centavos !== null) return { indice: i, centavos };
  }
  return null;
}

const ehLogo = (linha: string) => RE_LOGO.test(linha);
const juntar = (partes: string[]) => partes.join(' ').replace(/\s+/g, ' ').trim();
const temLetra = (s: string) => /[A-Za-zÀ-ÿ]{2,}/.test(s);

/** Número com centavos solto na linha: 8,00 / 1.250,00 / 8.00 / 8, 00 */
const RE_NUMERO_PRECO = /\b\d{1,3}(?:[.,]\d{3})*\s*[.,]\s*\d{2}\b/g;

/**
 * Tira de uma linha tudo o que é preço, para o valor nunca entrar no nome:
 * "R$ 8,00" e o que vem depois, números com centavos soltos e "R$" sozinho.
 */
export function limparLinhaNome(linha: string): string {
  const s = linha
    .replace(RE_PRECO_NA_LINHA, '$1 ')
    .replace(RE_NUMERO_PRECO, ' ')
    .replace(/(^|\s)R\s*[$S](?=\s|$)/gi, ' ');
  return juntar([s]);
}

/** "R$ 8,00", "RS 8.OO", "R$ 1.250,00" dentro de uma linha (só o trecho do preço). */
const RE_PRECO_NA_LINHA =
  /(^|[^A-Za-zÀ-ÿ])R\s*[$S]\s*[0-9oO]{1,3}(?:[.,\s]*[0-9oO]{3})*(?:\s*[.,]\s*[0-9oO]{2})?(?![A-Za-z0-9])/gi;

/** Linhas que podem compor o nome: sem logo, sem preço e com alguma palavra. */
const paraNome = (linhas: string[]) =>
  linhas.filter((l) => !ehLogo(l)).map(limparLinhaNome).filter(temLetra);

const separarLinhas = (textos: string[]) =>
  textos
    .flatMap((t) => t.split('\n'))
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

/**
 * Monta o nome a partir das linhas que a pessoa marcou na foto:
 * limpa preços e normaliza o código do pote (P13 - O2312 -> P13-02312).
 */
export function nomeDasLinhas(textos: string[]): string {
  const partes: string[] = [];
  for (const linha of separarLinhas(textos)) {
    const m = RE_CODIGO.exec(linha);
    if (m) {
      const antes = limparLinhaNome(linha.slice(0, m.index));
      partes.push(antes, `P${trocarOPorZero(m[1])}-${trocarOPorZero(m[2])}`);
    } else if (!ehLogo(linha)) {
      partes.push(limparLinhaNome(linha));
    }
  }
  return juntar(partes);
}

export function parseEtiqueta(textos: string[]): DadosEtiqueta {
  const linhas = separarLinhas(textos);

  const preco = acharPreco(linhas);
  const valorCentavos = preco ? preco.centavos : null;

  // Nome = linhas acima do código + código normalizado
  for (let i = 0; i < linhas.length; i++) {
    const m = RE_CODIGO.exec(linhas[i]);
    if (!m) continue;
    const codigo = `P${trocarOPorZero(m[1])}-${trocarOPorZero(m[2])}`;
    const antesNaMesmaLinha = limparLinhaNome(linhas[i].slice(0, m.index));
    const acima = paraNome(linhas.slice(0, i));
    return { nome: juntar([...acima, antesNaMesmaLinha, codigo]), valorCentavos };
  }

  // Sem código: usa o texto antes do preço na mesma linha, ou a linha com palavras logo acima
  if (preco) {
    const antesDoPreco = limparLinhaNome(linhas[preco.indice]);
    if (temLetra(antesDoPreco)) return { nome: antesDoPreco, valorCentavos };
    for (let i = preco.indice - 1; i >= 0; i--) {
      const [nome] = paraNome([linhas[i]]);
      if (nome) return { nome, valorCentavos };
    }
  }

  return { nome: '', valorCentavos };
}

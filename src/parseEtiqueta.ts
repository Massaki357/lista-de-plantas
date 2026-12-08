// Interpreta o texto lido de uma etiqueta de preço.
// Função pura: recebe os blocos devolvidos pelo OCR e não acessa nada do aparelho.

export type DadosEtiqueta = {
  /** Nome com o código do pote, ex.: "SUNPATIENS P13-02312". Vazio se não reconhecido. */
  nome: string;
  /** Preço em centavos, ex.: 800. null se não reconhecido. */
  valorCentavos: number | null;
};

/** Letra O lida no lugar do zero. */
const trocarOPorZero = (s: string) => s.replace(/[oO]/g, '0');

/** Código do pote: P13-02312, P 13 - O2312, P9-00123... */
const RE_CODIGO = /\bP\s*([0-9oO]{1,3})\s*[-–—]\s*([0-9oO]{3,})\b/i;

/** "R$", "RS", "R $" seguido do valor (o valor é validado depois). */
const RE_PRECO = /R\s*[$S]\s*([0-9oO][0-9oO.,\s]*)/i;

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
const ehPreco = (linha: string) => RE_PRECO.test(linha) || RE_SO_SIMBOLO.test(linha);
const juntar = (partes: string[]) => partes.join(' ').replace(/\s+/g, ' ').trim();

export function parseEtiqueta(textos: string[]): DadosEtiqueta {
  const linhas = textos
    .flatMap((t) => t.split('\n'))
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const preco = acharPreco(linhas);
  const valorCentavos = preco ? preco.centavos : null;

  // Nome = linhas acima do código + código normalizado
  for (let i = 0; i < linhas.length; i++) {
    const m = RE_CODIGO.exec(linhas[i]);
    if (!m) continue;
    const codigo = `P${trocarOPorZero(m[1])}-${trocarOPorZero(m[2])}`;
    const antesNaMesmaLinha = linhas[i].slice(0, m.index);
    const acima = linhas.slice(0, i).filter((l) => !ehLogo(l) && !ehPreco(l));
    return { nome: juntar([...acima, antesNaMesmaLinha, codigo]), valorCentavos };
  }

  // Sem código: usa a linha logo acima do preço
  if (preco) {
    const mesma = linhas[preco.indice];
    const antesDoPreco = mesma.slice(0, RE_PRECO.exec(mesma)?.index ?? 0).trim();
    if (antesDoPreco && !RE_SO_SIMBOLO.test(mesma)) {
      return { nome: juntar([antesDoPreco]), valorCentavos };
    }
    for (let i = preco.indice - 1; i >= 0; i--) {
      if (!ehLogo(linhas[i]) && !ehPreco(linhas[i])) {
        return { nome: juntar([linhas[i]]), valorCentavos };
      }
    }
  }

  return { nome: '', valorCentavos };
}

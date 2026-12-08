// Dinheiro é sempre guardado em centavos (inteiro). Só vira texto na exibição.

/** 800 -> "8,00"; 125000 -> "1.250,00" */
export function centavosParaTexto(centavos: number): string {
  const negativo = centavos < 0;
  const abs = Math.abs(Math.round(centavos));
  const reais = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cent = (abs % 100).toString().padStart(2, '0');
  return `${negativo ? '-' : ''}${reais},${cent}`;
}

/** 800 -> "R$ 8,00" */
export const formatarReais = (centavos: number) => `R$ ${centavosParaTexto(centavos)}`;

/**
 * Converte o que a pessoa digitou em centavos.
 * Aceita "8", "8,5", "8,50", "8.50", "1.250,00", "1250", "R$ 8,00". Retorna null se inválido.
 */
export function textoParaCentavos(texto: string): number | null {
  let s = texto.replace(/R\$/gi, '').replace(/\s+/g, '');
  if (!s) return null;
  if (s.includes(',')) {
    // vírgula é o decimal; pontos são milhar
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/\.\d{3}$/.test(s) || (s.match(/\./g) ?? []).length > 1) {
    // "1.250" ou "1.250.000": pontos de milhar
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [inteiro, decimal = ''] = s.split('.');
  return Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'));
}

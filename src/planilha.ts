// Monta a planilha Excel da lista (função pura, sem acesso ao aparelho).
import * as XLSX from 'xlsx';
import type { Item } from './lista.ts';

const FORMATO_REAIS = '#,##0.00';

/** "lista-AAAA-MM-DD.xlsx" com a data local do aparelho. */
export function nomeArquivo(data = new Date()) {
  const dd = (n: number) => String(n).padStart(2, '0');
  return `lista-${data.getFullYear()}-${dd(data.getMonth() + 1)}-${dd(data.getDate())}.xlsx`;
}

export function montarPlanilha(itens: Item[]): XLSX.WorkBook {
  const linhas: (string | number | null)[][] = [
    ['Produto', 'Quantidade', 'Valor unitário (R$)', 'Observação'],
    ...itens.map((i) => [i.nome, i.quantidade, i.valorCentavos / 100, i.observacao?.trim() || null]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(linhas);

  // Coluna C: número com 2 casas
  for (let r = 1; r < linhas.length; r++) {
    const cel = ws[XLSX.utils.encode_cell({ r, c: 2 })];
    if (cel && cel.t === 'n') cel.z = FORMATO_REAIS;
  }

  const maiorNome = Math.max(10, ...itens.map((i) => i.nome.length));
  const maiorObs = Math.max(12, ...itens.map((i) => i.observacao?.trim().length ?? 0));
  ws['!cols'] = [
    { wch: Math.min(maiorNome + 2, 60) },
    { wch: 12 },
    { wch: 20 },
    { wch: Math.min(maiorObs + 2, 60) },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Lista');
  return wb;
}

/** Bytes do arquivo .xlsx. */
export function gerarXlsx(itens: Item[]): Uint8Array {
  const buffer = XLSX.write(montarPlanilha(itens), { type: 'array', bookType: 'xlsx' });
  return new Uint8Array(buffer);
}

/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { gerarXlsx, nomeArquivo } from './planilha.ts';
import type { Item } from './lista.ts';

const itens: Item[] = [
  { id: 'a', nome: 'SUNPATIENS P13-02312', valorCentavos: 800, quantidade: 3 },
  { id: 'b', nome: 'OLIVEIRA P40-00001', valorCentavos: 125000, quantidade: 1, observacao: ' Folhas amarelas ' },
];

test('nome do arquivo com data local', () => {
  assert.equal(nomeArquivo(new Date(2026, 0, 5, 23, 59)), 'lista-2026-01-05.xlsx');
});

test('planilha gerada tem cabeçalho, itens, observação, números e formatos (sem total)', () => {
  const wb = XLSX.read(gerarXlsx(itens), { type: 'array', cellStyles: true, cellNF: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const linhas = XLSX.utils.sheet_to_json<(string | number)[]>(ws, { header: 1 });

  assert.deepEqual(linhas, [
    ['Produto', 'Quantidade', 'Valor unitário (R$)', 'Observação'],
    ['SUNPATIENS P13-02312', 3, 8],
    ['OLIVEIRA P40-00001', 1, 1250, 'Folhas amarelas'],
  ]);
  assert.equal(ws['C2'].t, 'n');
  assert.equal(ws['C2'].z, '#,##0.00');
  assert.equal(ws['C3'].z, '#,##0.00');
  assert.ok(ws['!cols']?.[0]?.wch && ws['!cols'][0].wch >= 20);
});

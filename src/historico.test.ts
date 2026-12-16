/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarData, LIMITE_HISTORICO, registrar, validarHistorico } from './historico.ts';
import type { Item } from './lista.ts';

const itens: Item[] = [
  { id: 'a', nome: 'JARDINEIRA REDONDA 1', valorCentavos: 1990, quantidade: 2, observacao: 'vaso quebrado' },
];

test('cada compartilhamento entra no topo do histórico com cópia dos itens', () => {
  const h1 = registrar([], itens, new Date(2026, 11, 16, 14, 5));
  const h2 = registrar(h1, [], new Date(2026, 11, 16, 15, 0));
  assert.equal(h2.length, 2);
  assert.equal(h2[0].itens.length, 0);
  assert.deepEqual(h2[1].itens, itens);
  assert.notEqual(h2[1].itens[0], itens[0]); // mudar a lista depois não muda o histórico
  assert.equal(formatarData(h2[1].data), '16/12/2026 às 14:05');
});

test('histórico guarda no máximo o limite, saindo os mais antigos', () => {
  let h = registrar([], itens, new Date(2026, 0, 1));
  for (let i = 0; i < LIMITE_HISTORICO; i++) h = registrar(h, itens);
  assert.equal(h.length, LIMITE_HISTORICO);
  assert.ok(h.every((r) => !r.data.startsWith('2026-01-01')));
});

test('histórico corrompido é descartado sem quebrar', () => {
  const bom = registrar([], itens)[0];
  assert.deepEqual(validarHistorico(null), []);
  assert.deepEqual(validarHistorico([{ id: 'x' }, bom, { ...bom, data: 'ontem' }]), [bom]);
});

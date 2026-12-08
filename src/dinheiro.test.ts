/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { centavosParaTexto, formatarReais, textoParaCentavos } from './dinheiro.ts';
import { acharIgual, totais, validarItens, type Item } from './lista.ts';

test('formatação de centavos', () => {
  assert.equal(centavosParaTexto(800), '8,00');
  assert.equal(centavosParaTexto(5), '0,05');
  assert.equal(centavosParaTexto(125000), '1.250,00');
  assert.equal(centavosParaTexto(123456789), '1.234.567,89');
  assert.equal(formatarReais(2590), 'R$ 25,90');
});

test('texto digitado para centavos', () => {
  assert.equal(textoParaCentavos('8'), 800);
  assert.equal(textoParaCentavos('8,00'), 800);
  assert.equal(textoParaCentavos('8,5'), 850);
  assert.equal(textoParaCentavos('8.50'), 850);
  assert.equal(textoParaCentavos(' 1.250,00 '), 125000);
  assert.equal(textoParaCentavos('1.250'), 125000);
  assert.equal(textoParaCentavos('R$ 8,00'), 800);
  assert.equal(textoParaCentavos('0,10'), 10);
  assert.equal(textoParaCentavos(''), null);
  assert.equal(textoParaCentavos('abc'), null);
  assert.equal(textoParaCentavos('8,505'), null);
  assert.equal(textoParaCentavos('-8'), null);
});

const itens: Item[] = [
  { id: 'a', nome: 'SUNPATIENS P13-02312', valorCentavos: 800, quantidade: 2 },
  { id: 'b', nome: 'ORQUIDEA', valorCentavos: 4500, quantidade: 1 },
];

test('totais da lista', () => {
  assert.deepEqual(totais(itens), { quantidade: 3, centavos: 6100 });
  assert.deepEqual(totais([]), { quantidade: 0, centavos: 0 });
});

test('item igual: mesmo nome (sem diferenciar maiúsculas/espaços) e mesmo valor', () => {
  assert.equal(acharIgual(itens, ' sunpatiens  p13-02312 ', 800)?.id, 'a');
  assert.equal(acharIgual(itens, 'SUNPATIENS P13-02312', 900), undefined);
  assert.equal(acharIgual(itens, 'SUNPATIENS P13-02312', 800, 'a'), undefined);
});

test('validação do que foi salvo', () => {
  assert.deepEqual(validarItens(itens), itens);
  assert.deepEqual(validarItens(null), []);
  assert.deepEqual(validarItens([{ id: 'x' }, itens[0]]), [itens[0]]);
});

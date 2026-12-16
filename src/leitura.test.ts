/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analisarLeitura,
  expandirGrudadas,
  grudadas,
  nomeDaSelecao,
  ordenarLinhas,
  valorDaSelecao,
  type Linha,
} from './leitura.ts';

const L = (texto: string, x: number, y: number, largura = 300, altura = 40): Linha => ({
  texto,
  x,
  y,
  largura,
  altura,
});

// Etiqueta de referência como o leitor devolve: o preço grande vem primeiro na lista
const etiqueta = [
  L('R$ 8,00', 100, 300, 500, 120),
  L('SUNPATIENS', 140, 100),
  L('P13-02312', 160, 160),
  L('NIKEY', 650, 330, 100, 30),
];

test('ordena pela posição na foto, não pela ordem do leitor', () => {
  assert.deepEqual(
    ordenarLinhas(etiqueta).map((l) => l.texto),
    ['SUNPATIENS', 'P13-02312', 'R$ 8,00', 'NIKEY']
  );
});

test('etiqueta limpa: lê direto, sem pedir para marcar', () => {
  assert.deepEqual(analisarLeitura(etiqueta), {
    nome: 'SUNPATIENS P13-02312',
    valorCentavos: 800,
    precisaEscolher: false,
  });
});

test('valor nunca entra no nome, mesmo com R$ e número separados', () => {
  const r = analisarLeitura([
    L('8,00', 220, 300, 300, 120),
    L('SUNPATIENS', 140, 100),
    L('P13-02312', 160, 160),
    L('R$', 100, 300, 100, 120),
  ]);
  assert.equal(r.nome, 'SUNPATIENS P13-02312');
  assert.equal(r.valorCentavos, 800);
});

test('foto com outros textos além da etiqueta: pede para marcar o nome', () => {
  const r = analisarLeitura([
    ...etiqueta,
    L('PROMOÇÃO DA SEMANA', 50, 700),
    L('Leve 3 pague 2', 50, 760),
  ]);
  assert.equal(r.precisaEscolher, true);
  assert.equal(r.valorCentavos, 800);
});

test('letras miúdas do logo não contam como texto extra', () => {
  const r = analisarLeitura([
    ...etiqueta,
    L('flores e plantas', 640, 365, 120, 10),
    L('desde 1990', 640, 378, 120, 10),
  ]);
  assert.equal(r.precisaEscolher, false);
});

test('sem nome reconhecido mas com texto na foto: pede para marcar', () => {
  const r = analisarLeitura([L('BEGONIA', 100, 100), L('R$', 100, 200)]);
  assert.equal(r.nome, '');
  assert.equal(r.precisaEscolher, true);
});

test('foto sem texto nenhum: não pede para marcar', () => {
  assert.deepEqual(analisarLeitura([]), { nome: '', valorCentavos: null, precisaEscolher: false });
});

test('nome a partir das linhas marcadas, em ordem de leitura, sem preço', () => {
  assert.equal(
    nomeDaSelecao([L('P13 - O2312', 160, 160), L('SUNPATIENS', 140, 100), L('R$ 8,00', 100, 300)]),
    'SUNPATIENS P13-02312'
  );
});

test('texto de cartaz acima da etiqueta não entra no nome e faz pedir para marcar', () => {
  const r = analisarLeitura([
    L('PROMOCAO DA SEMANA', 50, 10, 600, 50),
    L('LEVE 3 PAGUE 2', 50, 70, 500, 50),
    // etiqueta mais abaixo na foto, separada do cartaz
    ...etiqueta.map((l) => ({ ...l, y: l.y + 400 })),
  ]);
  assert.equal(r.nome, 'SUNPATIENS P13-02312');
  assert.equal(r.valorCentavos, 800);
  assert.equal(r.precisaEscolher, true);
});

test('nome em duas linhas coladas acima do código continua inteiro', () => {
  const r = analisarLeitura([
    L('BEGONIA', 140, 50),
    L('REX VERDE', 140, 100),
    L('P15-00123', 160, 150),
    L('R$ 25,90', 100, 220, 500, 120),
  ]);
  assert.equal(r.nome, 'BEGONIA REX VERDE P15-00123');
  assert.equal(r.precisaEscolher, false);
});

test('linhas uma acima da outra seguem de cima para baixo, mesmo com caixas que se cruzam', () => {
  // Foto torta: as caixas se sobrepõem na vertical e "REDONDA 1" começa mais à esquerda
  const jardineira = L('JARDINEIRA', 200, 100, 400, 100);
  const redonda = L('REDONDA 1', 150, 150, 300, 100);
  assert.equal(nomeDaSelecao([redonda, jardineira]), 'JARDINEIRA REDONDA 1');
  assert.equal(nomeDaSelecao([jardineira, redonda]), 'JARDINEIRA REDONDA 1');
});

test('textos lado a lado continuam da esquerda para a direita', () => {
  assert.deepEqual(
    ordenarLinhas([L('VERDE', 400, 105, 200, 40), L('BEGONIA', 100, 100, 250, 40)]).map(
      (l) => l.texto
    ),
    ['BEGONIA', 'VERDE']
  );
});

const cartaz = [
  L('PROMOCAO DA SEMANA', 50, 10, 600, 50),
  L('LEVE 3 PAGUE 2', 50, 70, 500, 50),
];

test('valor com R$ pequeno no alto e o número grande ao lado', () => {
  const r = analisarLeitura([
    ...cartaz,
    L('JARDINEIRA', 140, 200),
    L('REDONDA 1', 140, 250),
    L('R$', 100, 330, 60, 40),
    L('VASO PLASTICO', 140, 360, 200, 30),
    L('19,90', 180, 320, 300, 120),
  ]);
  assert.equal(r.valorCentavos, 1990);
});

test('valor com centavos pequenos separados (R$ 12 90)', () => {
  const r = analisarLeitura([
    ...cartaz,
    L('JARDINEIRA', 140, 200),
    L('R$', 100, 300, 60, 40),
    L('12', 180, 290, 150, 120),
    L('90', 340, 290, 60, 50),
  ]);
  assert.equal(r.valorCentavos, 1290);
});

test('sem R$ legível: usa o maior número com centavos', () => {
  const r = analisarLeitura([
    ...cartaz,
    L('JARDINEIRA', 140, 200),
    L('0,50', 600, 500, 60, 20),
    L('8,00', 180, 300, 300, 120),
  ]);
  assert.equal(r.valorCentavos, 800);
});

test('valor das linhas marcadas pela pessoa', () => {
  assert.equal(valorDaSelecao([L('JARDINEIRA', 140, 200), L('R$ 19,90', 100, 300)]), 1990);
  assert.equal(valorDaSelecao([L('JARDINEIRA', 140, 200)]), null);
});

test('nome em duas linhas grudadas sem código: pega as duas, não só uma', () => {
  const r = analisarLeitura([
    L('JARDINEIRA', 140, 200, 300, 40),
    L('REDONDA 1', 150, 245, 260, 40),
    L('R$ 19,90', 100, 320, 500, 120),
  ]);
  assert.equal(r.nome, 'JARDINEIRA REDONDA 1');
  assert.equal(r.valorCentavos, 1990);
});

test('linhas grudadas: só quando estão quase uma em cima da outra', () => {
  const jardineira = L('JARDINEIRA', 140, 200, 300, 40);
  assert.equal(grudadas(jardineira, L('REDONDA 1', 150, 245, 260, 40)), true);
  // caixas que se cruzam um pouco (foto torta) também valem
  assert.equal(grudadas(jardineira, L('REDONDA 1', 120, 230, 260, 40)), true);
  // vão grande entre as linhas
  assert.equal(grudadas(jardineira, L('REDONDA 1', 150, 300, 260, 40)), false);
  // uma ao lado da outra, não em cima
  assert.equal(grudadas(jardineira, L('VASO', 700, 245, 100, 40)), false);
  // preço logo abaixo não entra no nome
  assert.equal(grudadas(jardineira, L('R$ 19,90', 140, 245, 300, 40)), false);
  // letra muito maior ou menor é outro texto
  assert.equal(grudadas(jardineira, L('VASO PLASTICO', 140, 245, 200, 15)), false);
});

test('marcar uma linha traz junto as grudadas nela, em cadeia', () => {
  const a = L('BEGONIA', 140, 50);
  const b = L('REX', 140, 95);
  const c = L('VERDE', 140, 140);
  const longe = L('PROMOCAO', 140, 400);
  assert.deepEqual(expandirGrudadas([a, b, c, longe], [c]), [c, b, a]);
});

/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEtiqueta, precoParaCentavos } from './parseEtiqueta.ts';

const ESPERADO = { nome: 'SUNPATIENS P13-02312', valorCentavos: 800 };

test('etiqueta de referência em um bloco', () => {
  assert.deepEqual(parseEtiqueta(['SUNPATIENS\nP13-02312\nR$ 8,00', 'NK\nNIKEY']), ESPERADO);
});

test('etiqueta de referência em blocos separados, com logo no meio', () => {
  assert.deepEqual(
    parseEtiqueta(['SUNPATIENS', 'P13-02312', 'NIKEY', 'R$ 8,00', 'NK']),
    ESPERADO
  );
});

test('descarta linhas vazias e espaços', () => {
  assert.deepEqual(parseEtiqueta(['  SUNPATIENS  \n\n  P13-02312 \n', '', ' R$ 8,00 ']), ESPERADO);
});

test('erros de leitura no código: espaços no hífen e O no lugar de 0', () => {
  assert.deepEqual(parseEtiqueta(['SUNPATIENS', 'P13 - O2312', 'R$ 8,00']), ESPERADO);
  assert.deepEqual(parseEtiqueta(['SUNPATIENS', 'P1O-O2312', 'R$ 8,00']).nome, 'SUNPATIENS P10-02312');
  assert.deepEqual(parseEtiqueta(['SUNPATIENS', 'P 13 -02312', 'R$ 8,00']), ESPERADO);
});

test('erros de leitura no preço: RS, espaços, ponto no lugar da vírgula, O no lugar de 0', () => {
  for (const preco of ['RS 8,00', 'R$8,00', 'R $ 8 , 00', 'R$ 8.00', 'RS 8.OO', 'r$ 8,00']) {
    assert.deepEqual(parseEtiqueta(['SUNPATIENS', 'P13-02312', preco]), ESPERADO, preco);
  }
});

test('símbolo R$ separado do número', () => {
  assert.deepEqual(parseEtiqueta(['SUNPATIENS', 'P13-02312', 'R$', '8,00']), ESPERADO);
});

test('outros tamanhos de pote', () => {
  assert.equal(parseEtiqueta(['VIOLETA', 'P9-00451', 'R$ 6,50']).nome, 'VIOLETA P9-00451');
  assert.equal(parseEtiqueta(['PALMEIRA', 'P210-10001', 'R$ 6,50']).nome, 'PALMEIRA P210-10001');
});

test('nome em duas linhas', () => {
  assert.deepEqual(parseEtiqueta(['BEGONIA', 'REX VERDE', 'P15-00123', 'R$ 25,90']), {
    nome: 'BEGONIA REX VERDE P15-00123',
    valorCentavos: 2590,
  });
});

test('nome e código na mesma linha', () => {
  assert.deepEqual(parseEtiqueta(['SUNPATIENS P13-02312', 'R$ 8,00']), ESPERADO);
});

test('preço com milhar', () => {
  assert.deepEqual(parseEtiqueta(['OLIVEIRA', 'P40-00001', 'R$ 1.250,00']), {
    nome: 'OLIVEIRA P40-00001',
    valorCentavos: 125000,
  });
});

test('etiqueta sem código usa a linha acima do preço', () => {
  assert.deepEqual(parseEtiqueta(['ORQUIDEA', 'R$ 45,00', 'NIKEY']), {
    nome: 'ORQUIDEA',
    valorCentavos: 4500,
  });
  assert.deepEqual(parseEtiqueta(['VASO GRANDE', 'NK', 'R$ 45,00']), {
    nome: 'VASO GRANDE',
    valorCentavos: 4500,
  });
});

test('texto sem preço: valor vazio, nome mantido', () => {
  assert.deepEqual(parseEtiqueta(['SUNPATIENS', 'P13-02312', 'NIKEY']), {
    nome: 'SUNPATIENS P13-02312',
    valorCentavos: null,
  });
});

test('preço sem centavos não é aceito (nunca inventa valor)', () => {
  assert.equal(parseEtiqueta(['SUNPATIENS', 'P13-02312', 'R$ 8']).valorCentavos, null);
  assert.equal(parseEtiqueta(['SUNPATIENS', 'P13-02312', '8,00']).valorCentavos, null);
});

test('nada reconhecido', () => {
  assert.deepEqual(parseEtiqueta([]), { nome: '', valorCentavos: null });
  assert.deepEqual(parseEtiqueta(['NIKEY', 'NK']), { nome: '', valorCentavos: null });
  assert.deepEqual(parseEtiqueta(['texto qualquer']), { nome: '', valorCentavos: null });
});

test('precoParaCentavos', () => {
  assert.equal(precoParaCentavos('8,00'), 800);
  assert.equal(precoParaCentavos('8.00'), 800);
  assert.equal(precoParaCentavos('1.250,00'), 125000);
  assert.equal(precoParaCentavos('12,5'), null);
  assert.equal(precoParaCentavos('abc'), null);
});

test('valor não entra no nome (erro encontrado no teste)', () => {
  assert.deepEqual(parseEtiqueta(['SUNPATIENS', 'P13-02312', '8,00', 'R$']).nome, 'SUNPATIENS P13-02312');
  assert.deepEqual(parseEtiqueta(['8,00', 'SUNPATIENS', 'P13-02312']).nome, 'SUNPATIENS P13-02312');
  assert.deepEqual(parseEtiqueta(['SUNPATIENS R$ 8,00', 'P13-02312']), ESPERADO);
  assert.deepEqual(parseEtiqueta(['R$ 8,00 SUNPATIENS', 'P13-02312']).nome, 'SUNPATIENS P13-02312');
  assert.deepEqual(parseEtiqueta(['ORQUIDEA 45,00', 'R$ 45,00']).nome, 'ORQUIDEA');
});

test('palavras com "RS" não são confundidas com preço', () => {
  assert.equal(parseEtiqueta(['CURSO 2', 'P13-02312', 'R$ 8,00']).nome, 'CURSO 2 P13-02312');
  assert.equal(parseEtiqueta(['VERSO', 'R$ 8,00']).nome, 'VERSO');
});

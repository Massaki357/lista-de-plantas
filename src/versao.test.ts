/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avaliarRelease, ehMaisNova, espacoNecessario } from './versao.ts';

test('comparação de versões', () => {
  assert.equal(ehMaisNova('v1.0.1', '1.0.0'), true);
  assert.equal(ehMaisNova('1.1.0', '1.0.9'), true);
  assert.equal(ehMaisNova('v2.0.0', '1.9.9'), true);
  assert.equal(ehMaisNova('1.0.10', '1.0.9'), true);
  assert.equal(ehMaisNova('v1.0.0', '1.0.0'), false);
  assert.equal(ehMaisNova('1.0.0', '1.0.1'), false);
  assert.equal(ehMaisNova('v1.1', '1.0.5'), true);
  assert.equal(ehMaisNova('lixo', '1.0.0'), false);
  assert.equal(ehMaisNova('v1.0.1', ''), false);
});

const release = {
  tag_name: 'v1.0.1',
  body: ' Correções ',
  draft: false,
  prerelease: false,
  assets: [
    { name: 'notas.txt', browser_download_url: 'https://github.com/x/notas.txt', size: 10 },
    { name: 'lista-plantas.apk', browser_download_url: 'https://github.com/x/lista-plantas.apk', size: 1234 },
  ],
};

test('release mais nova com APK', () => {
  assert.deepEqual(avaliarRelease(release, '1.0.0'), {
    versao: '1.0.1',
    urlApk: 'https://github.com/x/lista-plantas.apk',
    tamanhoBytes: 1234,
    notas: 'Correções',
  });
});

test('release ignorada: mesma versão, sem APK, rascunho, pré-lançamento ou link sem https', () => {
  assert.equal(avaliarRelease(release, '1.0.1'), null);
  assert.equal(avaliarRelease({ ...release, assets: [release.assets[0]] }, '1.0.0'), null);
  assert.equal(avaliarRelease({ ...release, draft: true }, '1.0.0'), null);
  assert.equal(avaliarRelease({ ...release, prerelease: true }, '1.0.0'), null);
  assert.equal(
    avaliarRelease(
      { ...release, assets: [{ name: 'a.apk', browser_download_url: 'http://x/a.apk', size: 1 }] },
      '1.0.0'
    ),
    null
  );
  assert.equal(avaliarRelease({}, '1.0.0'), null);
});

test('espaço necessário para atualizar', () => {
  const MB = 1048576;
  assert.equal(espacoNecessario(56 * MB), 140 * MB + 50 * MB);
  assert.equal(espacoNecessario(0), 150 * MB + 50 * MB);
});

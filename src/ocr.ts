import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { lerTexto } from '../modules/leitor-etiqueta/index.ts';
import type { Linha } from './leitura.ts';

/** Largura máxima da foto enviada ao leitor. Fotos maiores são reduzidas. */
export const LARGURA_OCR = 1280;

export type Leitura = {
  /** Foto já reduzida e na posição certa, a mesma que foi lida. */
  uri: string;
  /** Tamanho da foto lida, em pixels (referência para as posições das linhas). */
  largura: number;
  altura: number;
  linhas: Linha[];
};

/**
 * Reduz a foto para no máximo LARGURA_OCR de largura e grava uma cópia já "em pé"
 * (aplica a rotação do celular), para as posições do texto baterem com a foto exibida.
 */
async function prepararFoto(uri: string, largura: number) {
  const contexto = ImageManipulator.manipulate(uri);
  if (largura > LARGURA_OCR) contexto.resize({ width: LARGURA_OCR, height: null });
  const imagem = await contexto.renderAsync();
  try {
    return await imagem.saveAsync({ compress: 0.9, format: SaveFormat.JPEG });
  } finally {
    // Libera a memória nativa logo, importante em celular fraco.
    imagem.release();
    contexto.release();
  }
}

/** Prepara a foto e lê o texto no próprio aparelho, com a posição de cada linha. */
export async function lerEtiqueta(uri: string, largura: number): Promise<Leitura> {
  const foto = await prepararFoto(uri, largura);
  const lido = await lerTexto(foto.uri);
  return {
    uri: foto.uri,
    largura: lido.largura || foto.width,
    altura: lido.altura || foto.height,
    linhas: lido.linhas.filter((l) => l.texto.trim().length > 0),
  };
}

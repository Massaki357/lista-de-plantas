import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { extractTextFromImage, isSupported } from 'expo-text-extractor';

/** Largura máxima da foto enviada ao OCR. Fotos maiores são reduzidas. */
export const LARGURA_OCR = 1280;

export type ResultadoLeitura = {
  /** Blocos de texto devolvidos pelo OCR, sem tratamento. */
  textos: string[];
  /** Tempo gasto reduzindo a foto (ms). */
  msReducao: number;
  /** Tempo gasto no OCR (ms). */
  msOcr: number;
};

export const ocrDisponivel = isSupported;

/** Reduz a foto para no máximo LARGURA_OCR de largura e devolve a URI da cópia. */
async function reduzirFoto(uri: string, largura: number): Promise<string> {
  if (largura <= LARGURA_OCR) return uri;
  const contexto = ImageManipulator.manipulate(uri).resize({ width: LARGURA_OCR, height: null });
  const imagem = await contexto.renderAsync();
  try {
    const salva = await imagem.saveAsync({ compress: 0.9, format: SaveFormat.JPEG });
    return salva.uri;
  } finally {
    // Libera a memória nativa logo, importante em celular fraco.
    imagem.release();
    contexto.release();
  }
}

/** Reduz a foto e lê o texto da etiqueta no próprio aparelho. */
export async function lerEtiqueta(uri: string, largura: number): Promise<ResultadoLeitura> {
  const t0 = Date.now();
  const reduzida = await reduzirFoto(uri, largura);
  const t1 = Date.now();
  const textos = await extractTextFromImage(reduzida);
  const t2 = Date.now();
  return {
    textos,
    msReducao: t1 - t0,
    msOcr: t2 - t1,
  };
}

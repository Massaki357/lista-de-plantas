import { requireNativeModule } from 'expo-modules-core';

export type LinhaLida = {
  texto: string;
  /** Posição e tamanho da linha na imagem, em pixels. */
  x: number;
  y: number;
  largura: number;
  altura: number;
};

export type TextoLido = {
  /** Tamanho da imagem lida, em pixels. */
  largura: number;
  altura: number;
  linhas: LinhaLida[];
};

type ModuloLeitor = {
  lerTexto(endereco: string): Promise<TextoLido>;
};

const Modulo = requireNativeModule<ModuloLeitor>('LeitorEtiqueta');

/** Lê o texto da foto no próprio aparelho, com a posição de cada linha. */
export function lerTexto(endereco: string): Promise<TextoLido> {
  return Modulo.lerTexto(endereco);
}

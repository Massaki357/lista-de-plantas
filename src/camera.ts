import * as ImagePicker from 'expo-image-picker';

export type Foto = { uri: string; width: number };

export type ResultadoCamera =
  | { tipo: 'foto'; foto: Foto }
  | { tipo: 'cancelado' }
  | { tipo: 'sem-permissao' };

/** Abre a câmera do sistema. A foto vai direto para a leitura, sem tela de recorte. */
export async function fotografar(): Promise<ResultadoCamera> {
  const permissao = await ImagePicker.requestCameraPermissionsAsync();
  if (!permissao.granted) return { tipo: 'sem-permissao' };
  const r = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: false, // sem recorte: foto direto para a leitura (mais rápido)
    quality: 0.7,
  });
  if (r.canceled || !r.assets?.length) return { tipo: 'cancelado' };
  return { tipo: 'foto', foto: { uri: r.assets[0].uri, width: r.assets[0].width } };
}

/**
 * Em celular com pouca memória o Android pode fechar o app enquanto a câmera está aberta.
 * Ao reabrir, esta função devolve a foto que tinha sido tirada (ou null).
 */
export async function fotoPendente(): Promise<Foto | null> {
  try {
    const r = await ImagePicker.getPendingResultAsync();
    if (!r || !('canceled' in r) || r.canceled || !r.assets?.length) return null;
    return { uri: r.assets[0].uri, width: r.assets[0].width };
  } catch {
    return null;
  }
}

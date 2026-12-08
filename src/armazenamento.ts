import AsyncStorage from '@react-native-async-storage/async-storage';
import { validarItens, type Item } from './lista.ts';

const CHAVE = 'lista-produtos-v1';

export async function carregarLista(): Promise<Item[]> {
  try {
    const json = await AsyncStorage.getItem(CHAVE);
    return json ? validarItens(JSON.parse(json)) : [];
  } catch {
    return [];
  }
}

export async function salvarLista(itens: Item[]): Promise<void> {
  await AsyncStorage.setItem(CHAVE, JSON.stringify(itens));
}

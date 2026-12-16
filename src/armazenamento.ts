import AsyncStorage from '@react-native-async-storage/async-storage';
import { validarHistorico, type Registro } from './historico.ts';
import { validarItens, type Item } from './lista.ts';

const CHAVE = 'lista-produtos-v1';
const CHAVE_HISTORICO = 'historico-v1';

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

export async function carregarHistorico(): Promise<Registro[]> {
  try {
    const json = await AsyncStorage.getItem(CHAVE_HISTORICO);
    return json ? validarHistorico(JSON.parse(json)) : [];
  } catch {
    return [];
  }
}

export async function salvarHistorico(historico: Registro[]): Promise<void> {
  await AsyncStorage.setItem(CHAVE_HISTORICO, JSON.stringify(historico));
}

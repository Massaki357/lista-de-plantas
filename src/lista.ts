// Regras da lista de produtos (funções puras, sem acesso ao aparelho).

export type Item = {
  id: string;
  nome: string;
  valorCentavos: number;
  quantidade: number;
};

export const subtotal = (item: Item) => item.valorCentavos * item.quantidade;

export function totais(itens: Item[]) {
  let quantidade = 0;
  let centavos = 0;
  for (const i of itens) {
    quantidade += i.quantidade;
    centavos += subtotal(i);
  }
  return { quantidade, centavos };
}

const normalizarNome = (nome: string) => nome.trim().replace(/\s+/g, ' ').toUpperCase();

/** Item já existente com mesmo nome (ignorando maiúsculas e espaços) e mesmo valor. */
export function acharIgual(itens: Item[], nome: string, valorCentavos: number, ignorarId?: string) {
  const alvo = normalizarNome(nome);
  return itens.find(
    (i) => i.id !== ignorarId && i.valorCentavos === valorCentavos && normalizarNome(i.nome) === alvo
  );
}

export function novoId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Valida dados vindos do armazenamento; descarta o que estiver corrompido. */
export function validarItens(dados: unknown): Item[] {
  if (!Array.isArray(dados)) return [];
  return dados.filter(
    (i): i is Item =>
      i &&
      typeof i.id === 'string' &&
      typeof i.nome === 'string' &&
      Number.isInteger(i.valorCentavos) &&
      Number.isInteger(i.quantidade) &&
      i.quantidade > 0
  );
}

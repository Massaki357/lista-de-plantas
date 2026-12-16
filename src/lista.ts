// Regras da lista de produtos (funções puras, sem acesso ao aparelho).

export type Item = {
  id: string;
  nome: string;
  valorCentavos: number;
  quantidade: number;
  /** Observação opcional escrita pela pessoa. */
  observacao?: string;
};

/** Soma das quantidades da lista. */
export const totalUnidades = (itens: Item[]) => itens.reduce((s, i) => s + i.quantidade, 0);

/** Junta duas observações sem repetir (usado ao somar itens iguais). */
export function juntarObservacoes(a = '', b = '') {
  const x = a.trim();
  const y = b.trim();
  if (!x || x === y) return y;
  if (!y) return x;
  return `${x}; ${y}`;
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
      i.quantidade > 0 &&
      (i.observacao === undefined || typeof i.observacao === 'string')
  );
}

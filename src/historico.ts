// Histórico das listas compartilhadas (funções puras, sem acesso ao aparelho).
import { validarItens, type Item } from './lista.ts';

export type Registro = {
  id: string;
  /** Data e hora do compartilhamento (ISO). */
  data: string;
  itens: Item[];
};

/** Quantos compartilhamentos o histórico guarda; os mais antigos saem. */
export const LIMITE_HISTORICO = 200;

/** Novo registro no topo do histórico (mais recente primeiro). */
export function registrar(historico: Registro[], itens: Item[], data = new Date()): Registro[] {
  const registro: Registro = {
    id: `${data.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    data: data.toISOString(),
    itens: itens.map((i) => ({ ...i })),
  };
  return [registro, ...historico].slice(0, LIMITE_HISTORICO);
}

/** "16/12/2026 às 14:05" na hora local do aparelho. */
export function formatarData(iso: string): string {
  const d = new Date(iso);
  const dd = (n: number) => String(n).padStart(2, '0');
  return `${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${d.getFullYear()} às ${dd(d.getHours())}:${dd(d.getMinutes())}`;
}

/** Valida dados vindos do armazenamento; descarta o que estiver corrompido. */
export function validarHistorico(dados: unknown): Registro[] {
  if (!Array.isArray(dados)) return [];
  return dados
    .filter(
      (r) =>
        r &&
        typeof r.id === 'string' &&
        typeof r.data === 'string' &&
        !Number.isNaN(Date.parse(r.data)) &&
        Array.isArray(r.itens)
    )
    .map((r) => ({ id: r.id, data: r.data, itens: validarItens(r.itens) }));
}

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Item } from './lista.ts';
import { gerarXlsx, nomeArquivo } from './planilha.ts';

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Gera o .xlsx no cache do app e abre o menu de compartilhar do sistema.
 * data: dia que vai no nome do arquivo (do histórico, ao compartilhar de novo).
 */
export async function compartilharExcel(itens: Item[], data = new Date()): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Este celular não permite compartilhar arquivos.');
  }
  const arquivo = new File(Paths.cache, nomeArquivo(data));
  arquivo.create({ overwrite: true });
  await arquivo.write(gerarXlsx(itens));
  await Sharing.shareAsync(arquivo.uri, {
    mimeType: MIME_XLSX,
    dialogTitle: 'Compartilhar lista',
  });
}

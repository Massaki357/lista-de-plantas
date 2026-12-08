import { StatusBar, StyleSheet } from 'react-native';

// O app desenha por trás das barras do sistema (edge-to-edge).
// Espaço reservado: altura real da barra de status em cima; 48 dp embaixo cobre
// a barra de navegação por botões (48 dp) e por gestos (menor).
export const margens = {
  topo: StatusBar.currentHeight ?? 24,
  base: 48,
};

// Alto contraste: texto preto sobre branco, verde escuro para ações.
export const cores = {
  fundo: '#ffffff',
  texto: '#000000',
  verde: '#1b5e20',
  vermelho: '#b71c1c',
  cinza: '#666666',
  linha: '#cccccc',
};

export const estilos = StyleSheet.create({
  botao: {
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    minHeight: 60,
  },
  botaoPrincipal: { backgroundColor: cores.verde },
  botaoSecundario: { backgroundColor: cores.fundo, borderWidth: 2, borderColor: cores.verde },
  textoBotaoPrincipal: { color: '#fff', fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  textoBotaoSecundario: { color: cores.verde, fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
  desativado: { opacity: 0.4 },
});

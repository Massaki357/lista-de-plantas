import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatarReais } from './dinheiro.ts';
import { cores, estilos, margens } from './estilo.ts';
import { formatarData, type Registro } from './historico.ts';
import { totalUnidades } from './lista.ts';

type Props = {
  visivel: boolean;
  historico: Registro[];
  onCompartilhar: (registro: Registro) => void;
  onFechar: () => void;
};

/** Listas já compartilhadas, da mais recente para a mais antiga. Toque para ver os itens. */
export function Historico({ visivel, historico, onCompartilhar, onFechar }: Props) {
  const [aberto, setAberto] = useState<string | null>(null);

  return (
    <Modal
      visible={visivel}
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onFechar}
    >
      <View style={styles.tela}>
        <Text style={styles.titulo}>Histórico</Text>
        <Text style={styles.ajuda}>Listas compartilhadas. Toque numa delas para ver os itens.</Text>

        <FlatList
          style={styles.lista}
          data={historico}
          keyExtractor={(r) => r.id}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
          ListEmptyComponent={
            <Text style={styles.vazio}>
              Nada aqui ainda.{'\n'}Cada vez que você toca em "Compartilhar Excel", a lista é
              guardada aqui.
            </Text>
          }
          renderItem={({ item: r }) => {
            const expandido = aberto === r.id;
            return (
              <View>
                <Pressable style={styles.registro} onPress={() => setAberto(expandido ? null : r.id)}>
                  <Text style={styles.data}>{formatarData(r.data)}</Text>
                  <Text style={styles.resumo}>
                    {r.itens.length} {r.itens.length === 1 ? 'produto' : 'produtos'} ·{' '}
                    {totalUnidades(r.itens)} un. {expandido ? '▲' : '▼'}
                  </Text>
                </Pressable>
                {expandido && (
                  <View style={styles.detalhe}>
                    {r.itens.map((i) => (
                      <View key={i.id} style={styles.item}>
                        <Text style={styles.nomeItem}>{i.nome}</Text>
                        <Text style={styles.textoItem}>
                          {i.quantidade} × {formatarReais(i.valorCentavos)}
                        </Text>
                        {!!i.observacao && <Text style={styles.obsItem}>Obs.: {i.observacao}</Text>}
                      </View>
                    ))}
                    <Pressable
                      style={[estilos.botao, estilos.botaoSecundario, styles.botaoDeNovo]}
                      onPress={() => onCompartilhar(r)}
                    >
                      <Text style={estilos.textoBotaoSecundario}>Compartilhar Excel de novo</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          }}
        />

        <Pressable style={[estilos.botao, estilos.botaoPrincipal, styles.fechar]} onPress={onFechar}>
          <Text style={estilos.textoBotaoPrincipal}>Voltar para a lista</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.fundo,
    paddingHorizontal: 16,
    paddingTop: margens.topo + 16,
    paddingBottom: margens.base,
  },
  titulo: { fontSize: 28, fontWeight: 'bold', color: cores.texto },
  ajuda: { fontSize: 18, color: cores.texto, marginTop: 4, marginBottom: 8 },
  lista: { flex: 1 },
  vazio: { fontSize: 20, color: cores.cinza, textAlign: 'center', padding: 32, lineHeight: 30 },
  separador: { height: 1, backgroundColor: cores.linha },
  registro: { paddingVertical: 14 },
  data: { fontSize: 21, fontWeight: 'bold', color: cores.texto },
  resumo: { fontSize: 19, color: cores.texto, marginTop: 4 },
  detalhe: { paddingLeft: 12, paddingBottom: 8, borderLeftWidth: 4, borderLeftColor: cores.verde },
  item: { paddingVertical: 6 },
  nomeItem: { fontSize: 19, fontWeight: 'bold', color: cores.texto },
  textoItem: { fontSize: 18, color: cores.texto },
  obsItem: { fontSize: 17, color: cores.cinza, fontStyle: 'italic' },
  botaoDeNovo: { marginTop: 8 },
  fechar: { marginTop: 12, marginBottom: 0 },
});

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { cores, estilos, margens } from './estilo.ts';
import type { Leitura } from './ocr.ts';
import { centavosParaTexto } from './dinheiro.ts';
import { SelecionarNome } from './SelecionarNome.tsx';

export type DadosFormulario = {
  /** id do item em edição; ausente quando é item novo */
  id?: string;
  nome: string;
  valor: string;
  quantidade: string;
  /** Observação opcional */
  observacao: string;
  lendo: boolean;
  /** Avisos curtos quando a leitura não reconheceu um campo */
  avisoNome?: string;
  avisoValor?: string;
  /** Foto lida, para marcar o nome com o dedo */
  leitura?: Leitura;
  /** true mostra a tela de marcar o nome na foto */
  escolhendo?: boolean;
};

type Props = {
  dados: DadosFormulario | null;
  onMudar: (dados: Partial<DadosFormulario>) => void;
  /** proxima = true: adiciona e já abre a câmera para a próxima etiqueta */
  onConfirmar: (proxima: boolean) => void;
  onCancelar: () => void;
  onExcluir: () => void;
};

export function Formulario({ dados, onMudar, onConfirmar, onCancelar, onExcluir }: Props) {
  if (!dados) return null;
  const editando = !!dados.id;
  const qtd = parseInt(dados.quantidade, 10);

  function mudarQuantidade(delta: number) {
    const atual = Number.isFinite(qtd) ? qtd : 1;
    onMudar({ quantidade: String(Math.max(1, atual + delta)) });
  }

  const podeMarcar = !!dados.leitura && dados.leitura.linhas.length > 0;

  if (dados.escolhendo && dados.leitura) {
    return (
      <Modal
        visible
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => onMudar({ escolhendo: false })}
      >
        <SelecionarNome
          key={dados.leitura.uri}
          leitura={dados.leitura}
          valor={dados.valor}
          onUsar={(nome, valorCentavos) =>
            onMudar({
              nome,
              escolhendo: false,
              avisoNome: undefined,
              ...(valorCentavos !== null
                ? { valor: centavosParaTexto(valorCentavos), avisoValor: undefined }
                : {}),
            })
          }
          onVoltar={() => onMudar({ escolhendo: false })}
        />
      </Modal>
    );
  }

  return (
    <Modal
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancelar}
    >
      <ScrollView
        style={styles.tela}
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.titulo}>{editando ? 'Editar item' : 'Novo item'}</Text>

        {dados.lendo && (
          <View style={styles.lendo}>
            <ActivityIndicator size="large" color={cores.verde} />
            <Text style={styles.textoLendo}>Lendo etiqueta…</Text>
          </View>
        )}

        <Text style={styles.rotulo}>Nome</Text>
        <TextInput
          style={styles.campo}
          value={dados.nome}
          onChangeText={(nome) => onMudar({ nome, avisoNome: undefined })}
          editable={!dados.lendo}
          autoCapitalize="characters"
          placeholder="Ex.: SUNPATIENS P13-02312"
          placeholderTextColor={cores.cinza}
        />
        {dados.avisoNome && <Text style={styles.aviso}>{dados.avisoNome}</Text>}
        {podeMarcar && !dados.lendo && (
          <Pressable
            style={[estilos.botao, estilos.botaoSecundario, styles.botaoMarcar]}
            onPress={() => onMudar({ escolhendo: true })}
          >
            <Text style={estilos.textoBotaoSecundario}>Marcar o nome na foto</Text>
          </Pressable>
        )}

        <Text style={styles.rotulo}>Valor (R$)</Text>
        <TextInput
          style={styles.campo}
          value={dados.valor}
          onChangeText={(valor) => onMudar({ valor, avisoValor: undefined })}
          editable={!dados.lendo}
          keyboardType="decimal-pad"
          placeholder="0,00"
          placeholderTextColor={cores.cinza}
        />
        {dados.avisoValor && <Text style={styles.aviso}>{dados.avisoValor}</Text>}

        <Text style={styles.rotulo}>Quantidade</Text>
        <View style={styles.linhaQtd}>
          <Pressable
            style={styles.botaoQtd}
            onPress={() => mudarQuantidade(-1)}
            accessibilityLabel="Diminuir quantidade"
          >
            <Text style={styles.textoBotaoQtd}>−</Text>
          </Pressable>
          <TextInput
            style={[styles.campo, styles.campoQtd]}
            value={dados.quantidade}
            onChangeText={(t) => onMudar({ quantidade: t.replace(/\D/g, '') })}
            keyboardType="number-pad"
            maxLength={5}
          />
          <Pressable
            style={styles.botaoQtd}
            onPress={() => mudarQuantidade(1)}
            accessibilityLabel="Aumentar quantidade"
          >
            <Text style={styles.textoBotaoQtd}>+</Text>
          </Pressable>
        </View>

        <Text style={styles.rotulo}>Observação (opcional)</Text>
        <TextInput
          style={[styles.campo, styles.campoObs]}
          value={dados.observacao}
          onChangeText={(observacao) => onMudar({ observacao })}
          multiline
          maxLength={300}
          placeholder="Ex.: vaso quebrado"
          placeholderTextColor={cores.cinza}
        />

        <Pressable
          style={[estilos.botao, estilos.botaoPrincipal, dados.lendo && estilos.desativado]}
          onPress={() => onConfirmar(false)}
          disabled={dados.lendo}
        >
          <Text style={estilos.textoBotaoPrincipal}>{editando ? 'Salvar' : 'Adicionar'}</Text>
        </Pressable>
        {!editando && (
          <Pressable
            style={[estilos.botao, estilos.botaoSecundario, dados.lendo && estilos.desativado]}
            onPress={() => onConfirmar(true)}
            disabled={dados.lendo}
          >
            <Text style={estilos.textoBotaoSecundario}>Adicionar e tirar outra foto</Text>
          </Pressable>
        )}
        <Pressable style={[estilos.botao, estilos.botaoSecundario]} onPress={onCancelar}>
          <Text style={estilos.textoBotaoSecundario}>Cancelar</Text>
        </Pressable>
        {editando && (
          <Pressable style={[estilos.botao, styles.botaoExcluir]} onPress={onExcluir}>
            <Text style={styles.textoExcluir}>Excluir</Text>
          </Pressable>
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: 16, paddingTop: margens.topo + 16, paddingBottom: margens.base + 16 },
  titulo: { fontSize: 28, fontWeight: 'bold', color: cores.texto, marginBottom: 8 },
  lendo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 12 },
  textoLendo: { fontSize: 22, color: cores.texto },
  rotulo: { fontSize: 22, fontWeight: 'bold', color: cores.texto, marginTop: 16, marginBottom: 6 },
  campo: {
    fontSize: 24,
    color: cores.texto,
    borderWidth: 2,
    borderColor: cores.texto,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: cores.fundo,
  },
  aviso: { fontSize: 18, color: cores.vermelho, marginTop: 6 },
  botaoMarcar: { marginTop: 10, marginBottom: 0 },
  linhaQtd: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  campoObs: { minHeight: 90, textAlignVertical: 'top', marginBottom: 28 },
  botaoQtd: {
    width: 72,
    height: 64,
    borderRadius: 10,
    backgroundColor: cores.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoQtd: { color: '#fff', fontSize: 36, fontWeight: 'bold' },
  campoQtd: { flex: 1, textAlign: 'center' },
  botaoExcluir: { backgroundColor: cores.fundo, borderWidth: 2, borderColor: cores.vermelho, marginTop: 24 },
  textoExcluir: { color: cores.vermelho, fontSize: 22, fontWeight: 'bold' },
});

import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { carregarHistorico, carregarLista, salvarHistorico, salvarLista } from './src/armazenamento.ts';
import { AvisoAtualizacao } from './src/AvisoAtualizacao.tsx';
import { fotografar, fotoPendente, type Foto } from './src/camera.ts';
import { compartilharExcel } from './src/compartilhar.ts';
import { centavosParaTexto, formatarReais, textoParaCentavos } from './src/dinheiro.ts';
import { cores, estilos, margens } from './src/estilo.ts';
import { Formulario, type DadosFormulario } from './src/Formulario.tsx';
import { Historico } from './src/Historico.tsx';
import { registrar, type Registro } from './src/historico.ts';
import { acharIgual, juntarObservacoes, novoId, totalUnidades, type Item } from './src/lista.ts';
import { analisarLeitura } from './src/leitura.ts';
import { lerEtiqueta, type Leitura } from './src/ocr.ts';

const FORM_VAZIO: DadosFormulario = { nome: '', valor: '', quantidade: '1', observacao: '', lendo: false };

export default function App() {
  const [itens, setItens] = useState<Item[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [form, setForm] = useState<DadosFormulario | null>(null);
  const [exportando, setExportando] = useState(false);
  const [historico, setHistorico] = useState<Registro[]>([]);
  const [vendoHistorico, setVendoHistorico] = useState(false);
  // Identifica a leitura em andamento, para ignorar o resultado se o formulário foi fechado.
  const leituraAtual = useRef(0);

  // ---------- Carregar e salvar ----------
  useEffect(() => {
    carregarHistorico().then(setHistorico);
    carregarLista().then((lista) => {
      setItens(lista);
      setCarregado(true);
    });
    // Foto tirada antes de o Android fechar o app por falta de memória
    fotoPendente().then((foto) => foto && lerFoto(foto));
  }, []);

  useEffect(() => {
    if (!carregado) return;
    salvarLista(itens).catch(() =>
      Alert.alert('Erro ao salvar', 'Não foi possível salvar a lista no celular.')
    );
  }, [itens, carregado]);

  const unidades = totalUnidades(itens);

  // ---------- Foto e leitura ----------
  async function lerFoto(foto: Foto) {
    const id = ++leituraAtual.current;
    setForm({ ...FORM_VAZIO, lendo: true });
    let leitura: Leitura | undefined;
    let erro = '';
    try {
      leitura = await lerEtiqueta(foto.uri, foto.width);
    } catch (e) {
      erro = e instanceof Error ? e.message : String(e);
    }
    if (id !== leituraAtual.current) return; // formulário fechado ou outra leitura começou
    const { nome, valorCentavos, precisaEscolher } = leitura
      ? analisarLeitura(leitura.linhas)
      : { nome: '', valorCentavos: null, precisaEscolher: false };
    const semTexto = !!leitura && leitura.linhas.length === 0;
    setForm((f) =>
      f
        ? {
            ...f,
            lendo: false,
            leitura,
            escolhendo: precisaEscolher,
            nome: f.nome || nome,
            valor: f.valor || (valorCentavos !== null ? centavosParaTexto(valorCentavos) : ''),
            avisoNome: nome
              ? undefined
              : erro
                ? `Não deu para ler a foto (${erro}). Digite o nome.`
                : semTexto
                  ? 'Nenhum texto encontrado na foto. Chegue mais perto da etiqueta ou digite o nome.'
                  : 'Nome não reconhecido. Marque na foto ou digite.',
            avisoValor:
              valorCentavos !== null ? undefined : 'Valor (R$) não reconhecido. Digite o valor.',
          }
        : f
    );
  }

  async function aoFotografar() {
    try {
      const r = await fotografar();
      if (r.tipo === 'sem-permissao') {
        Alert.alert('Câmera bloqueada', 'Libere a câmera para este app nas configurações do celular.');
      } else if (r.tipo === 'foto') {
        await lerFoto(r.foto);
      }
    } catch (e) {
      Alert.alert('Erro na câmera', String(e));
    }
  }

  // ---------- Formulário ----------
  const mudarForm = useCallback(
    (parte: Partial<DadosFormulario>) => setForm((f) => (f ? { ...f, ...parte } : f)),
    []
  );

  function fecharForm() {
    leituraAtual.current++;
    setForm(null);
  }

  function abrirEdicao(item: Item) {
    setForm({
      id: item.id,
      nome: item.nome,
      valor: centavosParaTexto(item.valorCentavos),
      quantidade: String(item.quantidade),
      observacao: item.observacao ?? '',
      lendo: false,
    });
  }

  /** Fecha o formulário e, se pedido, já abre a câmera para a próxima etiqueta. */
  function concluir(proxima: boolean) {
    fecharForm();
    if (proxima) aoFotografar();
  }

  function confirmarForm(proxima: boolean) {
    if (!form) return;
    const nome = form.nome.trim().replace(/\s+/g, ' ');
    const valorCentavos = textoParaCentavos(form.valor);
    const quantidade = parseInt(form.quantidade, 10);
    const observacao = form.observacao.trim();
    if (!nome) return Alert.alert('Falta o nome', 'Digite o nome do produto.');
    if (valorCentavos === null) return Alert.alert('Valor inválido', 'Digite o valor, por exemplo 8,00.');
    if (!Number.isInteger(quantidade) || quantidade < 1)
      return Alert.alert('Quantidade inválida', 'A quantidade precisa ser 1 ou mais.');

    if (form.id) {
      const id = form.id;
      setItens((lista) => lista.map((i) => (i.id === id ? { ...i, nome, valorCentavos, quantidade, observacao } : i)));
      fecharForm();
      return;
    }

    const novo: Item = { id: novoId(), nome, valorCentavos, quantidade, observacao };
    const igual = acharIgual(itens, nome, valorCentavos);
    if (!igual) {
      setItens((lista) => [...lista, novo]);
      concluir(proxima);
      return;
    }
    Alert.alert(
      'Item já está na lista',
      `"${igual.nome}" por ${formatarReais(valorCentavos)} já tem ${igual.quantidade} na lista.\n\nSomar ${quantidade} à quantidade?`,
      [
        {
          text: 'Não, item separado',
          onPress: () => {
            setItens((lista) => [...lista, novo]);
            concluir(proxima);
          },
        },
        {
          text: 'Sim, somar',
          onPress: () => {
            setItens((lista) =>
              lista.map((i) =>
                i.id === igual.id
                  ? {
                      ...i,
                      quantidade: i.quantidade + quantidade,
                      observacao: juntarObservacoes(i.observacao, observacao),
                    }
                  : i
              )
            );
            concluir(proxima);
          },
        },
      ]
    );
  }

  function excluirItem() {
    if (!form?.id) return;
    const id = form.id;
    Alert.alert('Excluir item?', `"${form.nome}" vai sair da lista.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          setItens((lista) => lista.filter((i) => i.id !== id));
          fecharForm();
        },
      },
    ]);
  }

  // ---------- Lista ----------
  function limparLista() {
    const n = itens.length;
    Alert.alert(
      'Limpar a lista?',
      `${n} ${n === 1 ? 'produto vai' : 'produtos vão'} sair da lista. Isso não pode ser desfeito.\n\nListas já compartilhadas continuam no Histórico.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sim, limpar', style: 'destructive', onPress: () => setItens([]) },
      ]
    );
  }

  /** Guarda a lista no histórico local (lê do celular antes, para nunca perder registros). */
  async function guardarNoHistorico() {
    try {
      const novo = registrar(await carregarHistorico(), itens);
      await salvarHistorico(novo);
      setHistorico(novo);
    } catch {
      Alert.alert('Erro no histórico', 'Não foi possível guardar esta lista no histórico.');
    }
  }

  async function aoCompartilhar() {
    setExportando(true);
    try {
      await guardarNoHistorico();
      await compartilharExcel(itens);
    } catch (e) {
      Alert.alert('Erro ao gerar o Excel', e instanceof Error ? e.message : String(e));
    } finally {
      setExportando(false);
    }
  }

  async function compartilharDoHistorico(r: Registro) {
    try {
      await compartilharExcel(r.itens, new Date(r.data));
    } catch (e) {
      Alert.alert('Erro ao gerar o Excel', e instanceof Error ? e.message : String(e));
    }
  }

  const vazia = itens.length === 0;

  return (
    <View style={styles.tela}>
        <StatusBar style="dark" />

        <View style={styles.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={styles.total}>
              {itens.length} {itens.length === 1 ? 'produto' : 'produtos'}
            </Text>
            <Text style={styles.rotuloTotal}>{unidades} un.</Text>
          </View>
          <View style={styles.botoesTopo}>
            <Pressable style={[styles.botaoTopo, styles.botaoHistorico]} onPress={() => setVendoHistorico(true)}>
              <Text style={[styles.textoTopo, { color: cores.verde }]}>Histórico</Text>
            </Pressable>
            <Pressable
              style={[styles.botaoTopo, styles.botaoLimpar, vazia && estilos.desativado]}
              onPress={limparLista}
              disabled={vazia}
            >
              <Text style={[styles.textoTopo, { color: cores.vermelho }]}>Limpar lista</Text>
            </Pressable>
          </View>
        </View>

        <FlatList
          style={styles.lista}
          data={itens}
          keyExtractor={(i) => i.id}
          ItemSeparatorComponent={Separador}
          ListEmptyComponent={
            <Text style={styles.vazia}>
              {carregado ? 'Lista vazia.\nToque em "Fotografar etiqueta" para começar.' : 'Carregando…'}
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.item} onPress={() => abrirEdicao(item)}>
              <Text style={styles.nomeItem}>{item.nome}</Text>
              <Text style={styles.detalheItem}>
                {item.quantidade} × {formatarReais(item.valorCentavos)}
              </Text>
              {!!item.observacao && <Text style={styles.obsItem}>Obs.: {item.observacao}</Text>}
            </Pressable>
          )}
        />

        <View style={styles.rodape}>
          <Pressable style={[estilos.botao, estilos.botaoPrincipal, styles.botaoFoto]} onPress={aoFotografar}>
            <Text style={estilos.textoBotaoPrincipal}>Fotografar etiqueta</Text>
          </Pressable>
          <View style={styles.linhaBotoes}>
            <Pressable
              style={[estilos.botao, estilos.botaoSecundario, styles.metade]}
              onPress={() => setForm({ ...FORM_VAZIO })}
            >
              <Text style={estilos.textoBotaoSecundario}>Digitar item</Text>
            </Pressable>
            <Pressable
              style={[estilos.botao, estilos.botaoSecundario, styles.metade, (vazia || exportando) && estilos.desativado]}
              onPress={aoCompartilhar}
              disabled={vazia || exportando}
            >
              <Text style={estilos.textoBotaoSecundario}>
                {exportando ? 'Gerando…' : 'Compartilhar Excel'}
              </Text>
            </Pressable>
          </View>
        </View>

        <Formulario
          dados={form}
          onMudar={mudarForm}
          onConfirmar={confirmarForm}
          onCancelar={fecharForm}
          onExcluir={excluirItem}
        />

        <Historico
          visivel={vendoHistorico}
          historico={historico}
          onCompartilhar={compartilharDoHistorico}
          onFechar={() => setVendoHistorico(false)}
        />

        <AvisoAtualizacao />
    </View>
  );
}

const Separador = () => <View style={styles.separador} />;

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, paddingTop: margens.topo },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: cores.texto,
  },
  rotuloTotal: { fontSize: 18, color: cores.texto },
  total: { fontSize: 30, fontWeight: 'bold', color: cores.texto },
  botoesTopo: { gap: 8 },
  botaoTopo: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 150,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoHistorico: { borderColor: cores.verde },
  botaoLimpar: { borderColor: cores.vermelho },
  textoTopo: { fontSize: 18, fontWeight: 'bold' },
  lista: { flex: 1 },
  vazia: { fontSize: 20, color: cores.cinza, textAlign: 'center', padding: 32, lineHeight: 30 },
  item: { paddingHorizontal: 16, paddingVertical: 14 },
  nomeItem: { fontSize: 21, fontWeight: 'bold', color: cores.texto },
  detalheItem: { fontSize: 19, color: cores.texto, marginTop: 4 },
  obsItem: { fontSize: 17, color: cores.cinza, marginTop: 4, fontStyle: 'italic' },
  separador: { height: 1, backgroundColor: cores.linha },
  rodape: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: margens.base,
    borderTopWidth: 2,
    borderTopColor: cores.texto,
  },
  botaoFoto: { paddingVertical: 20 },
  linhaBotoes: { flexDirection: 'row', gap: 10 },
  metade: { flex: 1 },
});

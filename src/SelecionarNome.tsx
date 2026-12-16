import { useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { cores, estilos, margens } from './estilo.ts';
import { formatarReais, textoParaCentavos } from './dinheiro.ts';
import { expandirGrudadas, nomeDaSelecao, valorDaSelecao } from './leitura.ts';
import type { Leitura } from './ocr.ts';

type Props = {
  leitura: Leitura;
  /** Valor já lido da foto (texto do formulário, ex.: "8,00"), vazio se não leu. */
  valor: string;
  /** valorCentavos vem das linhas marcadas, se a pessoa marcou o preço também. */
  onUsar: (nome: string, valorCentavos: number | null) => void;
  onVoltar: () => void;
};

/**
 * Mostra a foto com as linhas de texto encontradas. A pessoa passa o dedo
 * sobre as linhas do nome (ou toca nelas); passar de novo sobre uma marcada desmarca.
 * Ao marcar uma linha, as linhas grudadas nela (em cima ou embaixo) são marcadas juntas.
 */
export function SelecionarNome({ leitura, valor, onUsar, onVoltar }: Props) {
  const tela = useWindowDimensions();
  const maxLargura = tela.width - 32;
  const maxAltura = tela.height * 0.55;
  const escala = Math.min(maxLargura / leitura.largura, maxAltura / leitura.altura);
  const largura = leitura.largura * escala;
  const altura = leitura.altura * escala;

  const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());
  const marcadasRef = useRef(marcadas);
  const escalaRef = useRef(escala);
  escalaRef.current = escala;
  const modo = useRef<'marcar' | 'desmarcar'>('marcar');

  /** Linha sob o dedo (com folga, porque as linhas são finas). */
  function linhaEm(e: GestureResponderEvent): number | null {
    const s = escalaRef.current;
    const x = e.nativeEvent.locationX / s;
    const y = e.nativeEvent.locationY / s;
    const folgaX = 12 / s;
    let melhor: number | null = null;
    let menorArea = Infinity;
    leitura.linhas.forEach((l, i) => {
      const dentro =
        x >= l.x - folgaX &&
        x <= l.x + l.largura + folgaX &&
        y >= l.y - l.altura * 0.4 &&
        y <= l.y + l.altura * 1.4;
      const area = l.largura * l.altura;
      if (dentro && area < menorArea) {
        melhor = i;
        menorArea = area;
      }
    });
    return melhor;
  }

  function aplicar(i: number | null) {
    if (i === null) return;
    const atual = marcadasRef.current;
    const marcada = atual.has(i);
    if ((modo.current === 'marcar') === marcada) return; // já está como queremos
    const nova = new Set(atual);
    if (marcada) {
      nova.delete(i);
    } else {
      // Marca junto as linhas grudadas (nome quebrado em duas linhas na etiqueta)
      for (const l of expandirGrudadas(leitura.linhas, [leitura.linhas[i]])) {
        nova.add(leitura.linhas.indexOf(l));
      }
    }
    marcadasRef.current = nova;
    setMarcadas(nova);
  }

  const gesto = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const i = linhaEm(e);
        modo.current = i !== null && marcadasRef.current.has(i) ? 'desmarcar' : 'marcar';
        aplicar(i);
      },
      onPanResponderMove: (e) => aplicar(linhaEm(e)),
    })
  ).current;

  const selecionadas = leitura.linhas.filter((_, i) => marcadas.has(i));
  const nome = nomeDaSelecao(selecionadas);
  const valorMarcado = valorDaSelecao(selecionadas);
  const valorAtual = valorMarcado ?? textoParaCentavos(valor);

  return (
    <View style={styles.tela}>
      <Text style={styles.titulo}>Passe o dedo sobre o nome</Text>
      <Text style={styles.ajuda}>
        Marque as linhas do nome do produto. Se o valor não aparecer embaixo, passe o dedo no
        preço também.
      </Text>

      <View style={[styles.foto, { width: largura, height: altura }]} {...gesto.panHandlers}>
        <Image
          source={{ uri: leitura.uri }}
          style={{ width: largura, height: altura }}
          pointerEvents="none"
        />
        {leitura.linhas.map((l, i) => (
          <View
            key={i}
            pointerEvents="none"
            style={[
              styles.caixa,
              marcadas.has(i) && styles.caixaMarcada,
              {
                left: l.x * escala - 2,
                top: l.y * escala - 2,
                width: l.largura * escala + 4,
                height: l.altura * escala + 4,
              },
            ]}
          />
        ))}
      </View>

      <Text style={styles.nome} numberOfLines={2}>
        {nome ? `Nome: ${nome}` : 'Nenhuma linha marcada'}
      </Text>
      <Text style={[styles.valor, valorAtual === null && styles.semValor]}>
        {valorAtual !== null ? `Valor: ${formatarReais(valorAtual)}` : 'Valor não lido: marque o preço'}
      </Text>

      <Pressable
        style={[estilos.botao, estilos.botaoPrincipal, !nome && estilos.desativado]}
        onPress={() => onUsar(nome, valorMarcado)}
        disabled={!nome}
      >
        <Text style={estilos.textoBotaoPrincipal}>Usar este nome</Text>
      </Pressable>
      <Pressable style={[estilos.botao, estilos.botaoSecundario]} onPress={onVoltar}>
        <Text style={estilos.textoBotaoSecundario}>Voltar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.fundo,
    paddingHorizontal: 16,
    paddingTop: margens.topo + 12,
    paddingBottom: margens.base,
  },
  titulo: { fontSize: 26, fontWeight: 'bold', color: cores.texto },
  ajuda: { fontSize: 17, color: cores.texto, marginTop: 4, marginBottom: 10 },
  foto: { alignSelf: 'center', backgroundColor: '#000', overflow: 'hidden' },
  caixa: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#ffd600',
    borderRadius: 4,
  },
  caixaMarcada: { borderColor: '#00e676', backgroundColor: 'rgba(0, 230, 118, 0.35)' },
  nome: { fontSize: 20, fontWeight: 'bold', color: cores.texto, marginTop: 12 },
  valor: { fontSize: 20, fontWeight: 'bold', color: cores.texto, marginTop: 4, marginBottom: 12 },
  semValor: { color: cores.vermelho },
});

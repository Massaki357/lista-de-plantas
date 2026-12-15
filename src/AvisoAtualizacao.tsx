import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ErroAtualizacao,
  PAGINA_ULTIMA,
  baixarEInstalar,
  limparAtualizacaoAntiga,
  verificarAtualizacao,
  versaoAtual,
} from './atualizacao.ts';
import { cores, estilos } from './estilo.ts';
import type { NovaVersao } from './versao.ts';

/** Intervalo mínimo entre verificações ao voltar para o app. */
const INTERVALO_MS = 10 * 60 * 1000;

/**
 * Verifica se há versão nova sempre que o app é aberto (e ao voltar para ele)
 * e mostra uma mensagem com o botão Atualizar.
 */
export function AvisoAtualizacao() {
  const [nova, setNova] = useState<NovaVersao | null>(null);
  const [progresso, setProgresso] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const [instaladorFechado, setInstaladorFechado] = useState(false);
  const ultimaVerificacao = useRef(0);
  const ignorada = useRef<string | null>(null);

  useEffect(() => {
    async function verificar() {
      if (Date.now() - ultimaVerificacao.current < INTERVALO_MS) return;
      limparAtualizacaoAntiga();
      ultimaVerificacao.current = Date.now();
      const r = await verificarAtualizacao();
      if (r && r.versao !== ignorada.current) setNova(r);
    }
    verificar();
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') verificar();
    });
    return () => sub.remove();
  }, []);

  if (!nova) return null;
  const baixando = progresso !== null;

  async function atualizar() {
    if (!nova) return;
    setErro('');
    setProgresso(0);
    try {
      await baixarEInstalar(nova, setProgresso);
      // Se o app continua aberto, a instalação não terminou (permissão, Play Protect ou Cancelar).
      setInstaladorFechado(true);
    } catch (e) {
      setErro(
        e instanceof ErroAtualizacao
          ? e.message
          : 'Não foi possível baixar a atualização. Verifique a internet e tente de novo.'
      );
    } finally {
      setProgresso(null);
    }
  }

  function agoraNao() {
    ignorada.current = nova?.versao ?? null;
    setNova(null);
  }

  const mb = nova.tamanhoBytes > 0 ? ` (${(nova.tamanhoBytes / 1048576).toFixed(0)} MB)` : '';

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={agoraNao}>
      <View style={styles.fundo}>
        <View style={styles.caixa}>
          <Text style={styles.titulo}>Nova versão disponível</Text>
          <Text style={styles.texto}>
            Versão {nova.versao}{mb}. Você está usando a {versaoAtual}.
          </Text>
          {!!nova.notas && !instaladorFechado && (
            <Text style={styles.notas} numberOfLines={6}>
              {nova.notas}
            </Text>
          )}
          {!!erro && <Text style={styles.erro}>{erro}</Text>}
          {instaladorFechado && !erro && !baixando && (
            <Text style={styles.dica}>
              A atualização ainda não foi instalada. Toque em Atualizar de novo (não baixa outra
              vez).{'\n'}• Se abrir a tela &quot;Instalar apps desconhecidos&quot;, ative
              &quot;Permitir desta fonte&quot; e volte.{'\n'}• Se aparecer o Google Play Protect,
              toque em &quot;Mais detalhes&quot; e depois em &quot;Instalar sem verificar&quot;.{'\n'}• Se
              aparecer &quot;App não instalado&quot;, desinstale o app e use &quot;Baixar pelo
              navegador&quot;.
            </Text>
          )}

          {baixando ? (
            <View style={styles.baixando}>
              <ActivityIndicator size="large" color={cores.verde} />
              <Text style={styles.texto}>Baixando… {Math.round((progresso ?? 0) * 100)}%</Text>
            </View>
          ) : (
            <>
              <Pressable style={[estilos.botao, estilos.botaoPrincipal]} onPress={atualizar}>
                <Text style={estilos.textoBotaoPrincipal}>Atualizar</Text>
              </Pressable>
              {(!!erro || instaladorFechado) && (
                <Pressable
                  style={[estilos.botao, estilos.botaoSecundario]}
                  onPress={() => Linking.openURL(PAGINA_ULTIMA)}
                >
                  <Text style={estilos.textoBotaoSecundario}>Baixar pelo navegador</Text>
                </Pressable>
              )}
              <Pressable style={[estilos.botao, estilos.botaoSecundario]} onPress={agoraNao}>
                <Text style={estilos.textoBotaoSecundario}>Agora não</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  caixa: { backgroundColor: cores.fundo, borderRadius: 16, padding: 20 },
  titulo: { fontSize: 26, fontWeight: 'bold', color: cores.texto, marginBottom: 10 },
  texto: { fontSize: 20, color: cores.texto, marginBottom: 12 },
  notas: { fontSize: 18, color: cores.cinza, marginBottom: 12 },
  dica: { fontSize: 18, color: cores.texto, marginBottom: 12 },
  erro: { fontSize: 18, color: cores.vermelho, marginBottom: 12 },
  baixando: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
});

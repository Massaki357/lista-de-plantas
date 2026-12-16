// Interpreta as linhas lidas da foto usando a posição de cada uma (funções puras).
import {
  limparLinhaNome,
  nomeDasLinhas,
  parseEtiqueta,
  precoParaCentavos,
  temCodigo,
} from './parseEtiqueta.ts';

export type Linha = {
  texto: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
};

export type Analise = {
  nome: string;
  valorCentavos: number | null;
  /** true quando a foto tem texto além da etiqueta e a pessoa deve marcar o nome. */
  precisaEscolher: boolean;
};

/** Quantas linhas "sobrando" fazem o app pedir para marcar o nome. */
const LIMITE_EXTRAS = 2;

const centroY = (l: Linha) => l.y + l.altura / 2;

const sobrepoeX = (a: Linha, b: Linha) =>
  Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x) > 0;

/**
 * Ordem de leitura: de cima para baixo e, na mesma altura, da esquerda para a direita.
 * Duas linhas só ficam na mesma fileira se estiverem lado a lado (sem se cruzar na
 * horizontal). Linhas uma em cima da outra seguem a ordem de cima para baixo, mesmo
 * com a foto um pouco torta.
 */
export function ordenarLinhas(linhas: Linha[]): Linha[] {
  const porAltura = [...linhas].sort((a, b) => centroY(a) - centroY(b));
  const fileiras: Linha[][] = [];
  for (const l of porAltura) {
    const ultima = fileiras[fileiras.length - 1];
    const ref = ultima?.[0];
    // Mesma fileira: as duas linhas se sobrepõem na vertical em pelo menos metade da menor
    const sobreposicao = ref
      ? Math.min(l.y + l.altura, ref.y + ref.altura) - Math.max(l.y, ref.y)
      : 0;
    const ladoALado = !!ultima && ultima.every((o) => !sobrepoeX(o, l));
    if (ref && ladoALado && sobreposicao >= Math.min(l.altura, ref.altura) / 2) {
      ultima.push(l);
    } else {
      fileiras.push([l]);
    }
  }
  return fileiras.flatMap((f) => f.sort((a, b) => a.x - b.x));
}

const temPalavra = (s: string) => /[A-Za-zÀ-ÿ]{2,}/.test(s);
const RE_LOGO = /^(N\s*K|.*N\s*I\s*K\s*E\s*Y.*)$/i;

function mediana(valores: number[]) {
  if (!valores.length) return 0;
  const v = [...valores].sort((a, b) => a - b);
  return v[Math.floor(v.length / 2)];
}

/**
 * Lê nome e valor e decide se a foto tem texto demais.
 * Linhas "sobrando" são as que têm palavras mas não entraram no nome nem são preço ou logo.
 * Textos bem menores que o nome (letras miúdas do logo) não contam.
 */
export function analisarLeitura(linhas: Linha[]): Analise {
  const ordenadas = ordenarLinhas(linhas);
  const lido = parseEtiqueta(ordenadas.map((l) => l.texto));
  const valorCentavos = lido.valorCentavos ?? valorPelaPosicao(ordenadas);
  const iCodigo = ordenadas.findIndex((l) => temCodigo(l.texto));
  // Com o código achado, o nome são só as linhas coladas acima dele na foto
  let linhasNome =
    iCodigo >= 0
      ? blocoDoNome(ordenadas, iCodigo)
      : ordenadas.filter((l) => {
          const parte = nomeDasLinhas([l.texto]);
          return parte !== '' && lido.nome.includes(parte);
        });
  // Nome em duas linhas grudadas: entra a outra linha também
  linhasNome = expandirGrudadas(ordenadas, linhasNome);
  const nome = linhasNome.length
    ? nomeDasLinhas(ordenarLinhas(linhasNome).map((l) => l.texto))
    : lido.nome;

  const comPalavra = ordenadas.filter(
    (l) => temPalavra(limparLinhaNome(l.texto)) && !RE_LOGO.test(l.texto.trim())
  );
  if (!nome) {
    return { nome, valorCentavos, precisaEscolher: comPalavra.length > 0 };
  }

  const noNome = (l: Linha) => {
    const parte = nomeDasLinhas([l.texto]);
    return parte !== '' && nome.includes(parte);
  };
  const alturaNome = mediana(ordenadas.filter(noNome).map((l) => l.altura));
  const extras = comPalavra.filter((l) => !noNome(l) && l.altura >= alturaNome * 0.5);

  return { nome, valorCentavos, precisaEscolher: extras.length >= LIMITE_EXTRAS };
}

/**
 * Linhas do nome: o código e as linhas logo acima dele, alinhadas com ele e sem vão grande
 * entre uma e outra. Textos mais distantes (cartazes, outras etiquetas) ficam de fora.
 */
function blocoDoNome(ordenadas: Linha[], iCodigo: number): Linha[] {
  const codigo = ordenadas[iCodigo];
  const bloco: Linha[] = [codigo];
  let topo = codigo;
  for (let i = iCodigo - 1; i >= 0; i--) {
    const l = ordenadas[i];
    if (!sobrepoeX(l, codigo)) continue;
    const vao = topo.y - (l.y + l.altura);
    if (vao > Math.max(l.altura, topo.altura) * 1.2) break;
    if (vao < -topo.altura / 2) continue; // mesma fileira do código
    bloco.unshift(l);
    topo = l;
  }
  return bloco;
}

/** Linha que pode fazer parte do nome: tem palavra ou o código do pote (não é preço nem logo). */
const podeSerNome = (l: Linha) =>
  !RE_LOGO.test(l.texto.trim()) && (temPalavra(limparLinhaNome(l.texto)) || temCodigo(l.texto));

/**
 * true quando as duas linhas estão grudadas uma em cima da outra: tamanho de letra
 * parecido, quase sem vão entre elas e alinhadas na horizontal. É assim que fica
 * um nome quebrado em duas linhas na etiqueta.
 */
export function grudadas(a: Linha, b: Linha): boolean {
  if (a === b || !podeSerNome(a) || !podeSerNome(b)) return false;
  const [cima, baixo] = centroY(a) <= centroY(b) ? [a, b] : [b, a];
  const menor = Math.min(a.altura, b.altura);
  const maior = Math.max(a.altura, b.altura);
  if (maior > menor * 1.8) return false;
  const vao = baixo.y - (cima.y + cima.altura);
  if (vao > menor * 0.6 || vao < -menor * 0.6) return false;
  const sobreposicaoX =
    Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x);
  return sobreposicaoX >= Math.min(a.largura, b.largura) * 0.3;
}

/** Junta às linhas escolhidas todas as linhas grudadas nelas (em cadeia). */
export function expandirGrudadas(todas: Linha[], escolhidas: Linha[]): Linha[] {
  const grupo = [...escolhidas];
  for (let i = 0; i < grupo.length; i++) {
    for (const l of todas) {
      if (!grupo.includes(l) && grudadas(grupo[i], l)) grupo.push(l);
    }
  }
  return grupo;
}

/** Nome a partir das linhas marcadas pela pessoa, na ordem de leitura. */
export function nomeDaSelecao(linhas: Linha[]): string {
  return nomeDasLinhas(ordenarLinhas(linhas).map((l) => l.texto));
}

/** "R$" sozinho (ou como o leitor costuma confundir: RS, R5, R, $). */
const RE_SIMBOLO = /^(R\s*[$S5]?|\$)$/i;
/** Linha que é só um número com centavos: 8,00 / 1.250,00 / 8.00 */
const RE_SO_NUMERO = /^[0-9oO]{1,3}(?:[.,][0-9oO]{3})*\s*[.,]\s*[0-9oO]{2}$/;
/** Linha que é só um número (reais ou centavos separados: "12" e "90"). */
const RE_INTEIRO = /^[0-9oO]{1,5}$/;

/**
 * Valor pela posição, quando o texto sozinho não bastou:
 * 1. o número logo à direita do "R$" (centavos pequenos ao lado também valem: 12 e 90);
 * 2. senão, o maior número com centavos da foto (o preço é o texto maior da etiqueta).
 */
function valorPelaPosicao(linhas: Linha[]): number | null {
  for (const s of linhas.filter((l) => RE_SIMBOLO.test(l.texto.trim()))) {
    const naFaixa = (l: Linha) =>
      l !== s && l.y < s.y + s.altura * 2 && l.y + l.altura > s.y - s.altura;
    const numero = linhas
      .filter(
        (l) =>
          naFaixa(l) &&
          l.x >= s.x + s.largura * 0.5 &&
          l.x - (s.x + s.largura) < s.altura * 4
      )
      .sort((a, b) => a.x - b.x)[0];
    if (!numero) continue;
    const texto = numero.texto.trim();
    const direto = precoParaCentavos(texto);
    if (direto !== null) return direto;
    // Centavos pequenos logo depois do número: R$ 12 ⁹⁰
    const centavos = linhas
      .filter(
        (l) =>
          l !== numero &&
          naFaixa(l) &&
          l.x >= numero.x + numero.largura * 0.5 &&
          l.x - (numero.x + numero.largura) < numero.altura
      )
      .sort((a, b) => a.x - b.x)[0];
    const c = centavos?.texto.trim();
    if (RE_INTEIRO.test(texto) && c && /^[0-9oO]{2}$/.test(c)) {
      return precoParaCentavos(`${texto},${c}`);
    }
  }
  const numeros = linhas
    .filter((l) => RE_SO_NUMERO.test(l.texto.trim()))
    .sort((a, b) => b.altura - a.altura);
  return numeros.length ? precoParaCentavos(numeros[0].texto.trim()) : null;
}

/** Valor a partir das linhas marcadas pela pessoa (se ela passou o dedo no preço também). */
export function valorDaSelecao(linhas: Linha[]): number | null {
  const ordenadas = ordenarLinhas(linhas);
  return parseEtiqueta(ordenadas.map((l) => l.texto)).valorCentavos ?? valorPelaPosicao(ordenadas);
}

import type { Ponto } from "../../graficos/escala";

export interface SankeyNode {
  id: string;
  /** Nome à vista. Sem ele, o `id`. */
  label?: string;
  /** Camada fixa, a partir de 0. Sem ela, sai das ligações. */
  layer?: number;
}
export interface SankeyLink { source: string; target: string; value: number }

export interface No { id: string; nome: string; /** Posição em `nodes`. */ indice: number; camada: number; valor: number; entra: number; sai: number; saem: Faixa[]; entram: Faixa[] }
export interface Faixa { de: No; para: No; valor: number }
/** O que ocupa lugar em uma camada: um nó ou, sem `no`, a passagem de uma ligação que pula essa camada. */
interface Item { no?: No; valor: number; ordem: number; y: number; antes: Trecho[]; depois: Trecho[] }
/** Pedaço de ligação entre duas camadas vizinhas. `deY` e `paraY` são a posição dentro de cada ponta, em unidades do valor. */
interface Trecho { de: Item; para: Item; valor: number; deY: number; paraY: number }

export interface Grafo {
  /** Os nós com volume, por camada e, nela, na ordem do desenho. */
  nos: No[];
  faixas: Faixa[];
  /** Ligações que voltam: não têm como ser desenhadas em um fluxo que só anda para frente. */
  voltas: Faixa[];
  /** Todas as válidas, inclusive as de valor zero e as que voltam. */
  todas: Faixa[];
  camadas: number;
  total: number;
  problemas: string[];
  itens: Item[][];
  trechos: Map<Faixa, Trecho[]>;
}

const soma = <T,>(lista: T[], valor: (item: T) => number) => lista.reduce((s, item) => s + valor(item), 0);

/** Confere os dados, tira as voltas e decide a camada e a ordem de cada nó. Não depende do tamanho da tela. */
export function montar(nodes: SankeyNode[], links: SankeyLink[], ordem: "auto" | "data" = "auto"): Grafo {
  const problemas: string[] = [], porId = new Map<string, No>(), fixa = new Map<No, number>(), unicas = new Map<string, Faixa>();
  for (const { id, label, layer } of nodes) {
    if (porId.has(id)) { problemas.push(`nó repetido: ${id}`); continue; }
    const no: No = { id, nome: label ?? id, indice: porId.size, camada: 0, valor: 0, entra: 0, sai: 0, saem: [], entram: [] };
    porId.set(id, no);
    if (layer !== undefined) fixa.set(no, layer);
  }
  for (const { source, target, value } of links) {
    const de = porId.get(source), para = porId.get(target), chave = JSON.stringify([source, target]), igual = unicas.get(chave);
    if (!de || !para) problemas.push(`ligação com um nó que não existe: ${source} → ${target}`);
    else if (!(value >= 0 && value < Infinity)) problemas.push(`valor inválido em ${source} → ${target}: ${value}`);
    else if (igual) igual.valor += value;
    else unicas.set(chave, { de, para, valor: value });
  }
  const todas = [...unicas.values()], voltas = new Set<Faixa>(), lista = [...porId.values()];
  let faixas = todas.filter(f => f.valor > 0);
  const ligar = () => {
    for (const no of lista) { no.saem = []; no.entram = []; }
    for (const f of faixas) { f.de.saem.push(f); f.para.entram.push(f); }
  };
  ligar();

  // Busca em profundidade: chegar a um nó que ainda está aberto fecha um ciclo, e essa ligação é a volta.
  const aberto = new Map<No, boolean>(), sequencia: No[] = [];
  const visitar = (no: No) => {
    aberto.set(no, true);
    for (const f of no.saem) {
      if (aberto.get(f.para)) voltas.add(f);
      else if (!aberto.has(f.para)) visitar(f.para);
    }
    aberto.set(no, false);
    sequencia.push(no);
  };
  for (const no of [...lista.filter(no => !no.entram.length), ...lista]) if (!aberto.has(no)) visitar(no);
  for (const no of sequencia.reverse()) no.camada = fixa.get(no) ?? Math.max(0, ...no.entram.filter(f => !voltas.has(f)).map(f => f.de.camada + 1));
  for (const f of faixas) if (f.de.camada >= f.para.camada) voltas.add(f);
  if (voltas.size) problemas.push(`ligações que voltam, fora do desenho: ${[...voltas].map(f => `${f.de.id} → ${f.para.id}`).join(", ")}`);
  faixas = faixas.filter(f => !voltas.has(f));
  ligar();

  const nos = lista.filter(no => no.saem.length || no.entram.length), ultima = Math.max(0, ...nos.map(no => no.camada));
  for (const no of nos) {
    no.entra = soma(no.entram, f => f.valor);
    no.sai = soma(no.saem, f => f.valor);
    no.valor = Math.max(no.entra, no.sai);
    if (!no.saem.length && !fixa.has(no)) no.camada = ultima;
  }
  const usadas = [...new Set(nos.map(no => no.camada))].sort((a, b) => a - b);
  for (const no of nos) no.camada = usadas.indexOf(no.camada);

  const itens: Item[][] = usadas.map(() => []), doNo = new Map<No, Item>(), trechos = new Map<Faixa, Trecho[]>();
  const criar = (camada: number, valor: number, no?: No) => {
    const item: Item = { no, valor, ordem: 0, y: 0, antes: [], depois: [] };
    itens[camada]!.push(item);
    return item;
  };
  for (const no of nos) doNo.set(no, criar(no.camada, no.valor, no));
  for (const f of faixas) {
    const partes: Trecho[] = [];
    let de = doNo.get(f.de)!;
    for (let c = f.de.camada + 1; c <= f.para.camada; c++) {
      const para = c === f.para.camada ? doNo.get(f.para)! : criar(c, f.valor), trecho = { de, para, valor: f.valor, deY: 0, paraY: 0 };
      de.depois.push(trecho);
      para.antes.push(trecho);
      partes.push(trecho);
      de = para;
    }
    trechos.set(f, partes);
  }
  ordenar(itens, ordem === "auto");
  // Em cada nó, as ligações saem e chegam na ordem de quem está do outro lado: assim não se cruzam ali.
  for (const item of itens.flat()) {
    let y = 0;
    for (const t of item.depois.sort((a, b) => a.para.ordem - b.para.ordem)) { t.deY = y; y += t.valor; }
    y = 0;
    for (const t of item.antes.sort((a, b) => a.de.ordem - b.de.ordem)) { t.paraY = y; y += t.valor; }
  }
  return { nos: itens.flat().flatMap(i => i.no ?? []), faixas, voltas: [...voltas], todas, camadas: usadas.length, total: soma(nos, no => no.valor - no.entra), problemas, itens, trechos };
}

/** Quantas ligações de `a` e `b` se cruzam, com `a` antes de `b`. */
const cruzamDepois = (a: Item, b: Item) => soma(a.depois, x => soma(b.depois, y => Number(x.para.ordem > y.para.ordem)));
const cruzamAntes = (a: Item, b: Item) => soma(a.antes, x => soma(b.antes, y => Number(x.de.ordem > y.de.ordem)));
export const cruzamentos = (itens: Item[][]) => soma(itens, camada => soma(camada, a => soma(camada, b => a.ordem < b.ordem ? cruzamDepois(a, b) : 0)));

/** Leva cada item para perto da média dos vizinhos, indo e voltando, e troca pares enquanto melhorar. Fica a melhor ordem vista. */
function ordenar(itens: Item[][], buscar: boolean) {
  const numerar = (camada: Item[]) => camada.forEach((item, i) => { item.ordem = i; });
  itens.forEach(numerar);
  if (!buscar) return;
  let melhor = cruzamentos(itens), guardada = itens.map(c => [...c]);
  for (let volta = 0; volta < 16 && melhor > 0; volta++) {
    const indo = volta % 2 === 0;
    for (const camada of indo ? itens : [...itens].reverse()) {
      const media = new Map(camada.map(item => {
        const lado = indo ? item.antes : item.depois;
        return [item, lado.length ? soma(lado, t => (indo ? t.de : t.para).ordem * t.valor) / soma(lado, t => t.valor) : item.ordem];
      }));
      camada.sort((a, b) => media.get(a)! - media.get(b)!);
      numerar(camada);
    }
    for (let mudou = true, limite = 0; mudou && limite < 8; limite++) {
      mudou = false;
      for (const camada of itens) for (let i = 1; i < camada.length; i++) {
        const a = camada[i - 1]!, b = camada[i]!;
        if (cruzamAntes(b, a) + cruzamDepois(b, a) >= cruzamAntes(a, b) + cruzamDepois(a, b)) continue;
        camada[i - 1] = b;
        camada[i] = a;
        b.ordem = i - 1;
        a.ordem = i;
        mudou = true;
      }
    }
    const agora = cruzamentos(itens);
    if (agora < melhor) { melhor = agora; guardada = itens.map(c => [...c]); }
  }
  guardada.forEach((camada, c) => { itens[c] = camada; numerar(camada); });
}

export interface Medidas {
  /** Da borda da primeira camada à da última. */
  ao: number;
  /** Espaço para empilhar os nós. Cresce se os rótulos não couberem. */
  atraves: number;
  /** Largura do nó. */
  no: number;
  espaco: number;
  /** Quanto o rótulo passa do nó, antes e depois dele, quando o nó tem espessura `h`. */
  rotulos: (no: No, h: number) => [antes: number, depois: number];
}
export interface Plano {
  nos: { no: No; x: number; y: number; h: number }[];
  faixas: { faixa: Faixa; pontos: Ponto[]; espessura: number }[];
  /** Pixels por unidade de valor. */
  escala: number;
  atraves: number;
}

/** Posições, no sentido do fluxo (`x`) e através dele (`y`). Quem desenha troca os dois quando o fluxo desce. */
export function dispor({ itens, faixas, trechos, camadas }: Grafo, { ao, atraves, no, espaco, rotulos }: Medidas): Plano {
  /** Onde cada item começa, com todos encostados, e o fim da pilha. */
  const empilhar = (camada: Item[], k: number) => {
    let y = 0, sobrou = 0;
    const inicio = camada.map((item, i) => {
      const [antes, depois] = item.no ? rotulos(item.no, item.valor * k) : [0, 0], livre = item.no && camada[i - 1]?.no ? espaco : espaco / 2;
      const aqui = y + (i ? Math.max(livre, sobrou + antes) : antes);
      y = aqui + item.valor * k;
      sobrou = depois;
      return aqui;
    });
    return { inicio, fim: y + sobrou };
  };
  const altura = (k: number) => Math.max(0, ...itens.map(camada => empilhar(camada, k).fim));
  // Rótulo e espaço levam no máximo 65% da área; o resto é do volume.
  atraves = Math.max(atraves, altura(0) / 0.65);
  let escala = 0, teto = atraves / Math.max(...itens.map(c => soma(c, i => i.valor)));
  for (let i = 0; i < 40; i++) { const k = (escala + teto) / 2; if (altura(k) <= atraves) escala = k; else teto = k; }

  const pilhas = itens.map(camada => empilhar(camada, escala));
  /** A posição mais perto da desejada que mantém a ordem e o espaço: quem se aperta anda em bloco, na média. */
  const assentar = (camada: Item[], desejado: number[]) => {
    const { inicio, fim } = pilhas[itens.indexOf(camada)]!, blocos: { media: number; peso: number; n: number }[] = [];
    camada.forEach((item, i) => {
      let bloco = { media: desejado[i]! - inicio[i]!, peso: item.valor, n: 1 };
      for (let a = blocos.at(-1); a && a.media > bloco.media; a = blocos.at(-1)) {
        blocos.pop();
        const peso = a.peso + bloco.peso;
        bloco = { media: (a.media * a.peso + bloco.media * bloco.peso) / peso, peso, n: a.n + bloco.n };
      }
      blocos.push(bloco);
    });
    let i = 0;
    for (const b of blocos) for (const ate = i + b.n; i < ate; i++) camada[i]!.y = inicio[i]! + Math.max(0, Math.min(atraves - fim, b.media));
  };
  itens.forEach((camada, c) => camada.forEach((item, i) => { item.y = pilhas[c]!.inicio[i]! + (atraves - pilhas[c]!.fim) / 2; }));
  /** Onde o item ficaria para as faixas daqueles lados saírem retas. */
  const reto = (item: Item, antes: boolean, depois: boolean) => {
    const a = antes ? item.antes : [], d = depois ? item.depois : [], peso = soma([...a, ...d], t => t.valor);
    return peso ? (soma(a, t => t.valor * (t.de.y + (t.deY - t.paraY) * escala)) + soma(d, t => t.valor * (t.para.y + (t.paraY - t.deY) * escala))) / peso : item.y;
  };
  for (let volta = 0; volta < 10; volta++) {
    const indo = volta % 2 === 0, dois = volta > 5;
    for (const camada of indo ? itens : [...itens].reverse()) assentar(camada, camada.map(i => reto(i, indo || dois, !indo || dois)));
  }

  const x = (camada: number) => camadas > 1 ? camada * (ao - no) / (camadas - 1) : 0;
  return {
    escala, atraves,
    nos: itens.flatMap((camada, c) => camada.flatMap(i => i.no ? { no: i.no, x: x(c), y: i.y, h: i.valor * escala } : [])),
    faixas: faixas.map(faixa => ({
      faixa, espessura: faixa.valor * escala,
      // 2 px de respiro entre a faixa e os nós das pontas.
      pontos: trechos.get(faixa)!.flatMap((t, i, { length }): Ponto[] => [[x(faixa.de.camada + i) + no + (i ? 0 : 2), t.de.y + t.deY * escala], [x(faixa.de.camada + i + 1) - (i < length - 1 ? 0 : 2), t.para.y + t.paraY * escala]]),
    })),
  };
}

export function contorno(pontos: Ponto[], espessura: number, vertical: boolean) {
  const n = (v: number) => Number(v.toFixed(2)), p = ([x, y]: Ponto) => vertical ? `${n(y)},${n(x)}` : `${n(x)},${n(y)}`;
  const lado = (l: Ponto[]) => l.slice(1).map((fim, i) => {
    const ini = l[i]!, meio = (ini[0] + fim[0]) / 2;
    return ini[1] === fim[1] ? `L${p(fim)}` : `C${p([meio, ini[1]])} ${p([meio, fim[1]])} ${p(fim)}`;
  }).join("");
  const volta = pontos.map(([x, y]): Ponto => [x, y + espessura]).reverse();
  return `M${p(pontos[0]!)}${lado(pontos)}L${p(volta[0]!)}${lado(volta)}Z`;
}

/** Quanto de cada faixa e de cada nó passa pelo alvo, de 0 a 1. Em um nó com várias entradas, cada saída leva todas na mesma proporção. */
export function trajeto(grafo: Grafo, alvo: No | Faixa) {
  const faixas = new Map<Faixa, number>(), nos = new Map<No, number>();
  const andar = (inicio: No, volume: number, frente: boolean) => {
    const passa = new Map([[inicio, volume]]);
    for (const no of frente ? grafo.nos : [...grafo.nos].reverse()) {
      const parte = (passa.get(no) ?? 0) / no.valor;
      if (!parte) continue;
      nos.set(no, parte);
      for (const f of frente ? no.saem : no.entram) {
        const outro = frente ? f.para : f.de;
        faixas.set(f, parte);
        passa.set(outro, (passa.get(outro) ?? 0) + f.valor * parte);
      }
    }
  };
  const faixa = "de" in alvo;
  andar(faixa ? alvo.para : alvo, alvo.valor, true);
  andar(faixa ? alvo.de : alvo, alvo.valor, false);
  if (faixa) faixas.set(alvo, 1);
  return { faixas, nos };
}

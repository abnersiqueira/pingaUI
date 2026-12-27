import { useRef, useState } from "react";
import { mesmo } from "./valores";

export interface DataGridChange<T> { id: string; key: string; value: unknown; previous: unknown; row: T }
export interface DataGridFailure { id: string; key: string; message: string }
export type DataGridSource = "edit" | "paste" | "fill" | "clear" | "undo" | "redo" | "retry" | "discard";
export type DataGridSave = void | DataGridFailure[] | Promise<void | DataGridFailure[]>;

/** O que uma célula guarda: um valor que serve para a coluna, ou o texto que não serviu e o porquê. */
export type Conteudo = { value: unknown } | { texto: string; message: string };
/** Só existe enquanto a célula difere da linha recebida: salvando, com falha ou com valor inválido. */
export interface Nota<T> { status: "saving" | "error" | "invalid"; row: T; value?: unknown; texto?: string; message?: string; lote?: object }
export type Notas<T> = ReadonlyMap<string, Readonly<Record<string, Nota<T>>>>;
export interface Mudanca<T> { id: string; key: string; row: T; novo: Conteudo }
type Passo<T> = Mudanca<T> & { antes: Conteudo };

const LIMITE = 100;
const chave = (c: { id: string; key: string }) => `${c.id}\n${c.key}`;
export const conteudoDe = <T,>(nota: Nota<T> | undefined, value: unknown): Conteudo =>
  !nota ? { value } : nota.status === "invalid" ? { texto: nota.texto!, message: nota.message! } : { value: nota.value };
const igual = (a: Conteudo, b: Conteudo) => ("texto" in a ? "texto" in b && a.texto === b.texto : "value" in b && mesmo(a.value, b.value));

interface Opcoes<T> {
  valorDe: (row: T, key: string) => unknown;
  linhaDe: (id: string) => T | undefined;
  onChange?: (changes: DataGridChange<T>[], source: DataGridSource) => DataGridSave;
  textoDoErro: (erro: unknown) => string;
}

/** Leva as mudanças para fora, guarda o que ainda não foi salvo e sabe desfazer. */
export function useMudancas<T>({ valorDe, linhaDe, onChange, textoDoErro }: Opcoes<T>) {
  const [notas, setNotas] = useState<Notas<T>>(() => new Map());
  // Duas mudanças no mesmo evento: a segunda precisa ver a primeira.
  const atual = useRef(notas);
  const voos = useRef(new Map<string, Promise<void>>());
  const feitas = useRef<Passo<T>[][]>([]), desfeitas = useRef<Passo<T>[][]>([]);

  const anotar = (itens: { id: string; key: string; nota?: Nota<T> }[]) => {
    const mapa = new Map(atual.current), tocadas = new Map<string, Record<string, Nota<T>>>();
    for (const { id, key, nota } of itens) {
      const linha = tocadas.get(id) ?? { ...mapa.get(id) };
      tocadas.set(id, linha);
      if (nota) linha[key] = nota; else delete linha[key];
    }
    for (const [id, linha] of tocadas) if (Object.keys(linha).length) mapa.set(id, linha); else mapa.delete(id);
    atual.current = mapa;
    setNotas(mapa);
  };

  const enviar = (itens: { id: string; key: string; row: T; value: unknown }[], source: DataGridSource) => {
    if (!itens.length) return;
    const changes = itens.map(({ id, key, row, value }) => ({ id, key, value, previous: valorDe(row, key), row }));
    // A mesma célula espera o envio anterior: fora de ordem, o servidor ficaria com o valor velho.
    const antes = new Set(changes.flatMap(c => voos.current.get(chave(c)) ?? []));
    const chamar = () => onChange?.(changes, source);
    let volta: ReturnType<typeof chamar>;
    try { volta = antes.size ? Promise.all(antes).then(chamar) : chamar(); } catch (erro) { volta = Promise.reject(erro); }
    const lote = {}, espera = volta instanceof Object && "then" in volta;
    const concluir = (falhas: DataGridFailure[] | void, erro?: string) => {
      const mensagens = new Map(falhas?.map(f => [chave(f), f.message]));
      anotar(changes.flatMap(({ id, key, row, value }) => {
        // Um valor mais novo já tomou o lugar deste.
        if (espera && atual.current.get(id)?.[key]?.lote !== lote) return [];
        const message = erro ?? mensagens.get(chave({ id, key }));
        return [{ id, key, nota: message === undefined ? undefined : { status: "error" as const, row, value, message } }];
      }));
    };
    if (!espera) return concluir(volta as DataGridFailure[] | undefined);
    anotar(changes.map(({ id, key, row, value }) => ({ id, key, nota: { status: "saving", row, value, lote } })));
    const fim = (volta as Promise<DataGridFailure[] | void>).then(falhas => concluir(falhas), erro => concluir(undefined, textoDoErro(erro)));
    for (const c of changes) voos.current.set(chave(c), fim);
    void fim.then(() => { for (const c of changes) if (voos.current.get(chave(c)) === fim) voos.current.delete(chave(c)); });
  };

  /** Devolve as células que mudaram de fato. */
  const aplicar = (mudancas: Mudanca<T>[], source: DataGridSource, historia = true) => {
    const passos: Passo<T>[] = [], envio: Parameters<typeof enviar>[0] = [], anotacoes: Parameters<typeof anotar>[0] = [];
    for (const m of mudancas) {
      const { id, key, novo } = m, row = linhaDe(id) ?? m.row, nota = atual.current.get(id)?.[key], valor = valorDe(row, key), antes = conteudoDe(nota, valor);
      if (source !== "retry" && igual(antes, novo)) continue;
      passos.push({ id, key, row, novo, antes });
      if ("texto" in novo) anotacoes.push({ id, key, nota: { status: "invalid", row, ...novo } });
      // Igual à linha não precisa ir, a não ser que outro valor já esteja a caminho.
      else if (source === "retry" || nota?.status === "saving" || !mesmo(valor, novo.value)) envio.push({ id, key, row, value: novo.value });
      else anotacoes.push({ id, key });
    }
    if (historia && passos.length) { feitas.current = [...feitas.current.slice(1 - LIMITE), passos]; desfeitas.current = []; }
    if (anotacoes.length) anotar(anotacoes);
    enviar(envio, source);
    return passos;
  };

  const voltar = (source: "undo" | "redo") => {
    const [de, para] = source === "undo" ? [feitas, desfeitas] : [desfeitas, feitas], passos = de.current.at(-1);
    if (!passos) return [];
    de.current = de.current.slice(0, -1);
    para.current = [...para.current, passos];
    return aplicar(passos.map(p => ({ ...p, novo: source === "undo" ? p.antes : p.novo })), source, false);
  };

  return { notas, aplicar, voltar };
}

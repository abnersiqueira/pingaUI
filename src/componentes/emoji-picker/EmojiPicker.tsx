"use client";

import { Clock, Dumbbell, Flag, Heart, Leaf, Lightbulb, Plane, Search, Smile, User, Utensils } from "lucide-react";
import { forwardRef, memo, useCallback, useEffect, useId, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { useEsc } from "../../ganchos/useEsc";
import { traco } from "../../pecas/icone";
import { Button } from "../button/Button";
import { Spinner } from "../spinner/Spinner";
import { andar, buscar, comTom, ler, semTom, type Emoji, type EmojiSkinTone } from "./emojis-busca";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./emoji-picker.module.css";

export interface EmojiPickerLabels {
  search: string;
  recent: string;
  /** Na ordem da barra: carinhas, pessoas, natureza, comida, viagem, atividades, objetos, símbolos e bandeiras. */
  categories: string[];
  categoryBar: string;
  loading: string;
  failed: string;
  retry: string;
  results: (count: number) => string;
  empty: string;
  skinTone: string;
  /** Do amarelo à pele escura. */
  skinTones: string[];
}
const textos: EmojiPickerLabels = {
  search: "Buscar emoji", recent: "Usados há pouco",
  categories: ["Carinhas e emoções", "Pessoas", "Animais e natureza", "Comida e bebida", "Viagens e lugares", "Atividades", "Objetos", "Símbolos", "Bandeiras"],
  categoryBar: "Categorias", loading: "Carregando emojis", failed: "Não foi possível carregar os emojis.", retry: "Tentar de novo",
  results: n => n === 1 ? "1 emoji" : `${n} emojis`, empty: "Nenhum emoji encontrado. Tente outra palavra.",
  skinTone: "Tom de pele", skinTones: ["Amarelo", "Pele clara", "Pele morena clara", "Pele morena", "Pele morena escura", "Pele escura"],
};
const icones = [Smile, User, Leaf, Utensils, Plane, Dumbbell, Lightbulb, Heart, Flag];

export interface EmojiPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect" | "children"> {
  onSelect: (emoji: string, details: { name: string }) => void;
  /** Emojis no primeiro grupo, do mais novo ao mais antigo. Lidos só quando o seletor aparece, para a grade não andar sob o ponteiro. */
  recent?: string[];
  skinTone?: EmojiSkinTone;
  defaultSkinTone?: EmojiSkinTone;
  onSkinToneChange?: (tone: EmojiSkinTone) => void;
  labels?: Partial<EmojiPickerLabels>;
}

let dados: Promise<Emoji[][]> | undefined;
/** Uma vez por página. Se falhar, a próxima chamada pede de novo. */
const carregar = () => dados ??= import("./emojis").then(m => ler(m.default)).catch(e => { dados = undefined; throw e; });

interface GrupoProps { nome: string; emojis: Emoji[]; tom: EmojiSkinTone }
/** São quase 2 mil botões: só refaz o grupo que mudou. */
const Grupo = memo(function Grupo({ nome, emojis, tom }: GrupoProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className={styles.grupo} style={{ "--_linhas": Math.ceil(emojis.length / 8) } as object}>
      <div id={id} className={styles.nome}>{nome}</div>
      <div className={styles.grade}>
        {emojis.map(e => <button key={e.emoji} type="button" role="option" aria-selected={false} tabIndex={-1} aria-label={e.nome} title={e.nome} className={styles.emoji}>{e.tom ? comTom(e.emoji, tom) : e.emoji}</button>)}
      </div>
    </div>
  );
});

export const EmojiPicker = forwardRef<HTMLDivElement, EmojiPickerProps>(function EmojiPicker(
  { onSelect, recent, skinTone, defaultSkinTone = 0, onSkinToneChange, labels, className, ...props }, ref,
) {
  const t = { ...textos, ...labels }, id = useId();
  const [grupos, setGrupos] = useState<Emoji[][] | null>(null), [falhou, setFalhou] = useState(false);
  const [texto, setTexto] = useState(""), [tomInterno, setTomInterno] = useState(defaultSkinTone), [atual, setAtual] = useState(0);
  const [usados] = useState(recent);
  const rolagem = useRef<HTMLDivElement>(null), barraRef = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null);
  const tom = skinTone ?? tomInterno;

  const pedir = useCallback(() => {
    let vale = true;
    setFalhou(false);
    carregar().then(g => { if (vale) setGrupos(g); }, () => { if (vale) setFalhou(true); });
    return () => { vale = false; };
  }, []);
  useEffect(pedir, [pedir]);

  const todos = useMemo(() => grupos?.flat() ?? [], [grupos]);
  const recentes = useMemo(() => {
    const porEmoji = new Map(todos.map(e => [semTom(e.emoji), e]));
    // Com o tom que a pessoa usou: por isso, fora da troca de tom.
    return [...new Set(usados)].flatMap(u => { const e = porEmoji.get(semTom(u)); return e ? [{ ...e, emoji: u, tom: false }] : []; });
  }, [todos, usados]);
  const buscando = Boolean(texto.trim());
  const visiveis = useMemo(() => {
    if (!grupos) return [];
    if (buscando) { const achados = buscar(todos, texto); return achados.length ? [achados] : []; }
    return recentes.length ? [recentes, ...grupos] : grupos;
  }, [grupos, todos, recentes, texto, buscando]);
  const nomes = buscando ? [t.results(visiveis[0]?.length ?? 0)] : recentes.length ? [t.recent, ...t.categories] : t.categories;
  const barra = recentes.length ? [Clock, ...icones] : icones, nomesDaBarra = recentes.length ? [t.recent, ...t.categories] : t.categories;

  // Com texto, Esc limpa a busca; sem, fecha a camada em volta.
  useEsc(Boolean(texto), () => { if (document.activeElement !== campo.current) return false; setTexto(""); });

  const botoes = () => [...rolagem.current!.querySelectorAll<HTMLButtonElement>("[role=option]")];
  // Um só botão da grade entra no Tab. Pelo DOM: pelo estado, cada seta refaria um grupo inteiro.
  const parar = (botao: HTMLElement | undefined) => {
    rolagem.current?.querySelectorAll<HTMLElement>("[role=option][tabindex='0']").forEach(b => { b.tabIndex = -1; });
    if (botao) botao.tabIndex = 0;
  };
  useEffect(() => {
    if (!visiveis.length) return;
    parar(rolagem.current!.querySelector<HTMLElement>("[role=option]") ?? undefined);
    rolagem.current!.scrollTop = 0;
    setAtual(0);
  }, [visiveis]);

  // Em tela estreita, a barra acompanha a categoria à vista.
  useEffect(() => {
    const b = barraRef.current!, botao = b.children[atual] as HTMLElement | undefined;
    if (botao) b.scrollLeft = botao.offsetLeft - (b.clientWidth - botao.offsetWidth) / 2;
  }, [atual]);

  const escolher = (indice: number) => {
    const e = visiveis.flat()[indice];
    if (e) onSelect(e.tom ? comTom(e.emoji, tom) : e.emoji, { name: e.nome });
  };
  const teclarNaGrade = (e: KeyboardEvent) => {
    const lista = botoes(), indice = lista.indexOf(e.target as HTMLButtonElement);
    if (indice < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^(Arrow|Home|End|Page)/.test(e.key)) {
      e.preventDefault();
      const colunas = getComputedStyle(lista[indice]!.parentElement!).gridTemplateColumns.split(" ").length;
      const novo = andar(visiveis.map(g => g.length), colunas, indice, e.key);
      (novo === null ? campo.current : lista[novo])?.focus();
    } else if (e.key.length === 1 && e.key !== " ") campo.current?.focus(); // A letra cai na busca.
  };
  const irPara = (g: number) => {
    if (buscando) flushSync(() => setTexto(""));
    const caixa = rolagem.current!, grupo = caixa.querySelectorAll<HTMLElement>("[role=group]")[g];
    // Só a grade rola; scrollIntoView moveria também a página.
    if (grupo) caixa.scrollTop += grupo.getBoundingClientRect().top - caixa.getBoundingClientRect().top;
    parar(grupo?.querySelector<HTMLElement>("[role=option]") ?? undefined);
  };
  const aoRolar = () => {
    const caixa = rolagem.current!, topo = caixa.getBoundingClientRect().top + 2;
    if (!buscando) setAtual(Math.max(0, [...caixa.querySelectorAll("[role=group]")].findLastIndex(g => g.getBoundingClientRect().top <= topo)));
  };

  return (
    <div ref={ref} className={[styles.seletor, className].filter(Boolean).join(" ")} {...props}>
      <div className={styles.busca}>
        <Search {...traco} size={16} />
        <input ref={campo} type="search" aria-label={t.search} placeholder={t.search} value={texto} autoComplete="off" autoCapitalize="none" spellCheck={false}
          onChange={e => setTexto(e.target.value)}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown") { e.preventDefault(); rolagem.current?.querySelector<HTMLElement>("[role=option]")?.focus(); }
            // Mesmo sem busca, o Enter não pode enviar o formulário em volta.
            else if (e.key === "Enter") { e.preventDefault(); if (buscando) escolher(0); }
          }}
        />
      </div>
      <div ref={barraRef} className={styles.barra} role="group" aria-label={t.categoryBar}>
        {barra.map((Icone, i) => (
          <button key={nomesDaBarra[i]} type="button" aria-label={nomesDaBarra[i]} title={nomesDaBarra[i]} aria-current={!buscando && atual === i || undefined} disabled={!grupos} onClick={() => irPara(i)}><Icone {...traco} size={18} /></button>
        ))}
      </div>
      <div ref={rolagem} className={styles.rolagem} role={visiveis.length ? "listbox" : undefined} aria-label={visiveis.length ? "Emojis" : undefined} onScroll={aoRolar} onKeyDown={teclarNaGrade}
        onFocus={e => { if (e.target.role === "option") parar(e.target); }}
        onClick={e => { const b = (e.target as Element).closest<HTMLButtonElement>("[role=option]"); if (b) escolher(botoes().indexOf(b)); }}
      >
        {visiveis.map((g, i) => <Grupo key={nomes[i] ?? i} nome={nomes[i] ?? ""} emojis={g} tom={tom} />)}
        {visiveis.length ? null : (
          <div className={styles.vazio}>
            {falhou ? <><span>{t.failed}</span><Button size="sm" variant="secondary" onClick={pedir}>{t.retry}</Button></> : grupos ? <span>{t.empty}</span> : <Spinner size="lg" />}
          </div>
        )}
      </div>
      <div role="status" className={leitor.srOnly}>{falhou ? t.failed : !grupos ? t.loading : buscando ? (visiveis.length ? nomes[0] : t.empty) : ""}</div>
      <fieldset className={styles.tons}>
        <legend className={leitor.srOnly}>{t.skinTone}</legend>
        {t.skinTones.map((nome, i) => (
          <label key={nome} title={nome}>
            <input type="radio" name={`${id}-tom`} aria-label={nome} checked={tom === i} onChange={() => { setTomInterno(i as EmojiSkinTone); onSkinToneChange?.(i as EmojiSkinTone); }} />
            <span aria-hidden="true">{comTom("✋", i as EmojiSkinTone)}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
});

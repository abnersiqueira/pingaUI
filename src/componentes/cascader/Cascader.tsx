"use client";

import { Check, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { combina, palavras, paraBusca } from "../../pecas/busca";
import { traco } from "../../pecas/icone";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./cascader.module.css";

export interface CascaderOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** O nível seguinte. Sem ele, a opção pode ser escolhida. */
  options?: CascaderOption[];
}
export interface CascaderLabels {
  search: string;
  back: string;
  /** Depois do nome da opção que leva a outro nível, só para o leitor de tela. */
  opens: string;
  level: (name: string, count: number) => string;
  results: (shown: number, total: number) => string;
  empty: string;
}
const padrao: CascaderLabels = {
  search: "Buscar em tudo", back: "Voltar", opens: "abre mais opções",
  level: (nome, n) => `${nome}, ${n === 1 ? "1 opção" : `${n} opções`}`,
  results: (n, total) => n < total ? `Mostrando ${n} de ${total}. Continue digitando.` : n === 1 ? "1 resultado" : `${n} resultados`,
  empty: "Nada encontrado. Tente outra palavra.",
};

export interface CascaderProps {
  label: ReactNode;
  options: CascaderOption[];
  /** O `value` de cada nível, do primeiro ao último. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (path: string[], options: CascaderOption[]) => void;
  placeholder?: string;
  help?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  id?: string;
  className?: string;
  labels?: Partial<CascaderLabels>;
}

/** As opções do caminho. Para onde o caminho deixa de existir, para junto. */
function seguir(options: CascaderOption[], caminho: string[]) {
  const achadas: CascaderOption[] = [];
  let nivel: CascaderOption[] | undefined = options;
  for (const v of caminho) {
    const o: CascaderOption | undefined = nivel?.find(x => x.value === v);
    if (!o) break;
    achadas.push(o); nivel = o.options;
  }
  return achadas;
}
interface Folha { caminho: CascaderOption[]; busca: string; disabled: boolean }
const folhas = (options: CascaderOption[], antes: CascaderOption[] = []): Folha[] => options.flatMap(o => {
  const caminho = [...antes, o];
  return o.options ? folhas(o.options, caminho) : [{ caminho, busca: paraBusca(caminho.map(c => c.label).join(" ")), disabled: caminho.some(c => c.disabled) }];
});
/** Uma lista de cidades inteira travaria a cada letra. */
const MAXIMO = 100;

export function Cascader({ label, options, value, defaultValue, onValueChange, placeholder = "Selecione", help, error, disabled, id, className, labels }: CascaderProps) {
  const t = { ...padrao, ...labels }, auto = useId(), base = id ?? auto;
  const [interno, setInterno] = useState(defaultValue ?? []), escolhido = seguir(options, value ?? interno);
  const [aberto, setAberto] = useState(false), [caminho, setCaminho] = useState<string[]>([]), [texto, setTexto] = useState("");
  const [ativo, setAtivo] = useState(0), [volta, setVolta] = useState(false);
  const lista = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null);

  const pais = seguir(options, caminho), nivel = pais.length ? (pais.at(-1)!.options ?? []) : options;
  const digitadas = palavras(texto), buscando = digitadas.length > 0;
  // Só ao abrir: percorrer a árvore inteira a cada desenho da página seria desperdício.
  const todas = useMemo(() => aberto ? folhas(options) : [], [aberto, options]);
  const achadas = useMemo(() => buscando ? todas.filter(f => combina(f.busca, digitadas)) : [], [todas, texto]);
  const linhas = buscando
    ? achadas.slice(0, MAXIMO).map(f => ({ opcao: f.caminho.at(-1)!, caminho: f.caminho, disabled: f.disabled }))
    : nivel.map(o => ({ opcao: o, caminho: [...pais, o], disabled: Boolean(o.disabled) }));
  const valor = JSON.stringify(escolhido.map(o => o.value)), eAtual = (c: CascaderOption[]) => JSON.stringify(c.map(o => o.value)) === valor;

  const mudar = (abrir: boolean) => {
    if (abrir) {
      // Abre no nível do que já foi escolhido, com ele em destaque.
      const onde = escolhido.slice(0, -1), irmas = onde.at(-1)?.options ?? options;
      setCaminho(onde.map(o => o.value)); setTexto(""); setVolta(false);
      setAtivo(Math.max(0, irmas.findIndex(o => o.value === escolhido.at(-1)?.value)));
    }
    setAberto(abrir);
  };
  const entrar = (o: CascaderOption) => { setVolta(false); setCaminho([...pais.map(p => p.value), o.value]); setAtivo(0); };
  const voltar = () => {
    const saindo = pais.at(-1);
    if (!saindo) return;
    const acima = pais.at(-2)?.options ?? options;
    setVolta(true); setCaminho(pais.slice(0, -1).map(p => p.value)); setAtivo(Math.max(0, acima.indexOf(saindo)));
  };
  const usar = (i: number) => {
    const linha = linhas[i];
    if (!linha || linha.disabled) return;
    if (linha.opcao.options) { entrar(linha.opcao); return; }
    const novo = linha.caminho.map(o => o.value);
    setInterno(novo); onValueChange?.(novo, linha.caminho);
    setAberto(false);
  };
  const andar = (de: number, passo: 1 | -1) => {
    for (let i = 1; i <= linhas.length; i++) {
      const j = (de + passo * i + linhas.length * i) % linhas.length;
      if (!linhas[j]!.disabled) return j;
    }
    return de;
  };
  const teclar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const fazer = (f: () => void) => { e.preventDefault(); f(); };
    if (e.key === "ArrowDown") fazer(() => setAtivo(andar(ativo, 1)));
    else if (e.key === "ArrowUp") fazer(() => setAtivo(andar(ativo, -1)));
    else if (e.key === "Enter") fazer(() => usar(ativo));
    // Sem texto não há cursor para mover: as setas trocam de nível.
    else if (!texto && e.key === "ArrowRight" && linhas[ativo]?.opcao.options) fazer(() => usar(ativo));
    else if (!texto && (e.key === "ArrowLeft" || e.key === "Backspace")) fazer(voltar);
  };

  // Com texto, Esc limpa a busca; sem, fecha.
  useEsc(aberto && Boolean(texto), () => { setTexto(""); setAtivo(0); });

  useIsoLayoutEffect(() => {
    // Só a lista rola: scrollIntoView moveria a página.
    const caixa = lista.current, linha = caixa?.querySelector<HTMLElement>("[data-ativo]");
    if (!caixa || !linha) return;
    const c = caixa.getBoundingClientRect(), l = linha.getBoundingClientRect();
    if (l.top < c.top) caixa.scrollTop -= c.top - l.top;
    else if (l.bottom > c.bottom) caixa.scrollTop += l.bottom - c.bottom;
  });

  const idOpcao = (i: number) => `${base}-opcao-${i}`, onde = pais.at(-1);
  const aviso = buscando ? (linhas.length ? t.results(linhas.length, achadas.length) : t.empty) : onde ? t.level(onde.label, nivel.length) : "";
  return (
    <div className={[styles.campo, className].filter(Boolean).join(" ")} data-invalid={error ? true : undefined}>
      <label id={`${base}-rotulo`} className={styles.rotulo} htmlFor={base}>{label}</label>
      <Popover open={aberto} onOpenChange={mudar}>
        <PopoverTrigger id={base} type="button" disabled={disabled} className={styles.gatilho} aria-labelledby={`${base}-rotulo ${base}-valor`} aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${base}-erro` : help ? `${base}-ajuda` : undefined}
          onKeyDown={e => { if (e.key === "ArrowDown" && !aberto) { e.preventDefault(); mudar(true); } }}>
          <span id={`${base}-valor`} className={styles.valor} data-vazio={!escolhido.length || undefined}>{escolhido.map(o => o.label).join(" / ") || placeholder}</span>
          <ChevronDown {...traco} size={16} />
        </PopoverTrigger>
        <PopoverContent className={styles.painel} aria-labelledby={`${base}-rotulo`}
          // Em toque, focar a busca abriria o teclado por cima da lista.
          onOpenAutoFocus={e => { e.preventDefault(); (matchMedia?.("(pointer: coarse)").matches ? e.currentTarget as HTMLElement : campo.current)?.focus(); }}>
          <div className={styles.busca}>
            <Search {...traco} size={16} />
            <input ref={campo} type="text" role="combobox" aria-label={t.search} placeholder={t.search} aria-expanded aria-controls={`${base}-lista`} aria-autocomplete="list" aria-activedescendant={linhas.length ? idOpcao(ativo) : undefined}
              autoComplete="off" spellCheck={false} value={texto} onChange={e => { setTexto(e.target.value); setAtivo(0); }} onKeyDown={teclar} />
          </div>
          {onde && !buscando ? (
            <button type="button" className={styles.voltar} aria-label={`${t.back}: ${onde.label}`} onClick={() => { voltar(); if (!matchMedia?.("(pointer: coarse)").matches) campo.current?.focus(); }}>
              <ChevronLeft {...traco} size={16} /><span>{pais.map(o => o.label).join(" / ")}</span>
            </button>
          ) : null}
          <div ref={lista} className={styles.rolagem}>
            <div key={buscando ? "busca" : caminho.join("\n")} id={`${base}-lista`} role="listbox" aria-label={onde?.label ?? (typeof label === "string" ? label : t.search)} className={styles.lista} data-back={volta || undefined} data-parado={buscando || undefined}>
              {linhas.map((l, i) => (
                // O foco fica na busca; o clique não pode tirá-lo de lá.
                <div key={l.caminho.map(o => o.value).join("\n")} id={idOpcao(i)} role="option" aria-selected={eAtual(l.caminho)} aria-disabled={l.disabled || undefined} data-ativo={i === ativo || undefined} className={styles.opcao}
                  onMouseDown={e => e.preventDefault()} onPointerMove={() => { if (i !== ativo && !l.disabled) setAtivo(i); }} onClick={() => usar(i)}>
                  <span className={styles.nome}>{l.opcao.label}{buscando && l.caminho.length > 1 ? <small><span className={leitor.srOnly}>, </span>{l.caminho.slice(0, -1).map(o => o.label).join(" / ")}</small> : null}</span>
                  {l.opcao.options ? <><span className={leitor.srOnly}>, {t.opens}</span><ChevronRight {...traco} size={16} /></> : eAtual(l.caminho) ? <Check {...traco} size={16} /> : null}
                </div>
              ))}
            </div>
            {linhas.length ? null : <p className={styles.vazio}>{t.empty}</p>}
            {achadas.length > linhas.length && buscando ? <p className={styles.vazio}>{aviso}</p> : null}
          </div>
          <div role="status" className={leitor.srOnly}>{aviso}</div>
        </PopoverContent>
      </Popover>
      {error ? <span id={`${base}-erro`} role="alert" className={styles.erro}>{error}</span> : help ? <span id={`${base}-ajuda`} className={styles.ajuda}>{help}</span> : null}
    </div>
  );
}

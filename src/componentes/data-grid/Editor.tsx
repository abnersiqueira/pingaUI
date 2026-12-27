"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { combina, palavras, paraBusca } from "../../pecas/busca";
import camadaCss from "../../pecas/camada.module.css";
import { traco } from "../../pecas/icone";
import { useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import styles from "./data-grid.module.css";
import type { DataGridColumnType } from "./valores";

export type Entrada = { texto: string } | { value: unknown };
/** Para onde ir depois de gravar. Sem ele, quem saiu foi o foco. */
export type Rumo = "baixo" | "cima" | "frente" | "tras" | "fica";
interface Props {
  type?: DataGridColumnType;
  options?: readonly { value: string; label: string }[];
  /** Com que texto abre: vazio quando a pessoa já começou a digitar por cima. */
  texto: string;
  valor: unknown;
  trava: boolean;
  label: string;
  dica?: string;
  erro?: string;
  descricao?: string;
  className?: string;
  classeOpcoes?: string;
  aoGravar: (entrada: Entrada | null, rumo?: Rumo) => void;
  aoDigitar: () => void;
}

const nada = (e: Event) => e.preventDefault();
const noToque = () => window.matchMedia?.("(pointer: coarse)").matches ?? false;

/** O campo dentro da célula. Texto quebra linha com Alt+Enter; data usa o calendário do aparelho no toque; escolha abre a lista e filtra. */
export function Editor({ type = "text", options = [], texto, valor, trava, label, dica, erro, descricao, className, classeOpcoes, aoGravar, aoDigitar }: Props) {
  const camada = useCamada(), vidro = useVidro(), lista = useId(), campo = useRef<HTMLInputElement & HTMLTextAreaElement>(null), fechou = useRef(false);
  const [toque] = useState(noToque);
  const calendario = type === "date" && toque && !trava, escolha = type === "select" && !trava, varias = type === "text" || trava;
  const [v, setV] = useState(() => (calendario ? String(valor ?? "").slice(0, 10) : texto)), [mudou, setMudou] = useState(false);
  const visiveis = escolha && mudou ? options.filter(o => combina(paraBusca(o.label), palavras(v))) : options;
  const [ativa, setAtiva] = useState(() => options.findIndex(o => o.value === valor));
  const marcada = Math.min(ativa, visiveis.length - 1);

  useIsoLayoutEffect(() => {
    const el = campo.current!;
    el.focus({ preventScroll: true });
    if (escolha) el.select(); else if (!calendario) el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  useIsoLayoutEffect(() => {
    const el = campo.current!;
    if (!varias) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [v, varias]);
  useIsoLayoutEffect(() => { if (marcada >= 0) document.getElementById(`${lista}-${marcada}`)?.scrollIntoView?.({ block: "nearest" }); }, [marcada, lista]);

  const gravar = (rumo?: Rumo, dada?: { value: string }) => {
    if (fechou.current) return;
    // Um valor recusado deixa o campo aberto: só a saída do foco fecha de vez.
    if (!rumo) fechou.current = true;
    const opcao = dada ?? (escolha && rumo && !(mudou && !v.trim()) ? visiveis[marcada] : undefined);
    aoGravar(opcao ? { value: opcao.value } : mudou && !trava ? { texto: v } : null, rumo);
  };
  const digitar = (texto: string) => { setV(texto); setMudou(true); setAtiva(0); aoDigitar(); };
  const teclar = (e: KeyboardEvent<HTMLInputElement & HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (escolha && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setAtiva(Math.max(0, Math.min(visiveis.length - 1, marcada + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === "Enter" && e.altKey && varias && !trava) {
      e.preventDefault();
      e.currentTarget.setRangeText("\n", e.currentTarget.selectionStart!, e.currentTarget.selectionEnd!, "end");
      digitar(e.currentTarget.value);
    } else if (e.key === "Enter") { e.preventDefault(); gravar(e.shiftKey ? "cima" : "baixo"); }
    else if (e.key === "Tab") { e.preventDefault(); gravar(e.shiftKey ? "tras" : "frente"); }
  };

  const Campo = varias ? "textarea" : "input";
  const input = (
    <Campo
      ref={campo as Ref<never>} className={juntar(styles.editor, className)} aria-label={label} value={v} readOnly={trava} placeholder={dica}
      {...(varias ? { rows: 1 } : { type: calendario ? "date" : "text", autoComplete: "off" })}
      inputMode={type === "number" || type === "money" ? "decimal" : type === "date" ? "numeric" : escolha && toque && options.length < 9 ? "none" : undefined}
      aria-invalid={erro ? true : undefined} aria-describedby={erro ? descricao : undefined}
      {...(escolha ? { role: "combobox", "aria-expanded": visiveis.length > 0, "aria-controls": lista, "aria-autocomplete": "list" as const, "aria-activedescendant": marcada >= 0 ? `${lista}-${marcada}` : undefined } : {})}
      onChange={e => digitar(e.target.value)} onKeyDown={teclar}
      // Trocar de janela também tira o foco, mas o campo continua sendo o da página.
      onBlur={() => { if (document.activeElement !== campo.current) gravar(); }}
    />
  );
  if (!escolha) return input;
  return (
    <Popover.Root open={visiveis.length > 0}>
      <Popover.Anchor asChild>{input}</Popover.Anchor>
      <Popover.Portal container={camada}>
        <Popover.Content id={lista} role="listbox" aria-label={label} {...vidro.atributos} className={juntar(vidro.classe, camadaCss.flutua, styles.opcoes, classeOpcoes)} align="start" sideOffset={4} collisionPadding={8} onOpenAutoFocus={nada} onCloseAutoFocus={nada}>
          {visiveis.map((o, i) => (
            // O pressionar não tira o foco do campo; o soltar escolhe.
            <div key={o.value} id={`${lista}-${i}`} role="option" aria-selected={o.value === valor} data-ativa={i === marcada || undefined}
              onMouseDown={e => e.preventDefault()} onClick={() => gravar("fica", o)}>
              <span>{o.label}</span>{o.value === valor ? <Check size={16} {...traco} /> : null}
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

"use client";

import { ArrowLeft, Check, ChevronRight, Lock, TriangleAlert } from "lucide-react";
import { forwardRef, useContext, useId, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import indicador from "../../pecas/indicador.module.css";
import toque from "../../pecas/toque.module.css";
import SegmentedControl from "../segmented-control/segmented-control";
import { Slider } from "../slider/slider";
import { Switch } from "../switch/switch";
import { DentroDe, usePainel, type ControlPart } from "./contexto";
import css from "./control-panel.module.css";
import { useValor } from "./pedidos";

interface LinhaProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  label: string;
  icon?: ReactNode;
  /** Política que impede a mudança, em poucas palavras: "Definido pela empresa". O controle fica bloqueado, com o motivo escrito. */
  lockedReason?: string;
  /** O que a linha controla está com valores diferentes. A primeira mudança iguala tudo. */
  mixed?: boolean;
  classNames?: Partial<Record<ControlPart, string>>;
}
interface Estado { lento?: boolean; motivo?: string }

/** Rótulo e, embaixo, o valor. A situação ocupa o lugar do valor: nada muda de lugar enquanto se espera. */
function Texto({ id, label, icon, valor, estado, lockedReason, classNames = {} }: Pick<LinhaProps, "icon" | "lockedReason" | "classNames"> & { id: string; /** Sem ele, só a situação. */ label?: string; valor?: ReactNode; estado?: Estado }) {
  const { labels } = usePainel();
  const [situacao, marca, texto] = lockedReason ? ["locked", <Lock key="" size={12} {...traco} />, lockedReason]
    : estado?.lento ? ["applying", <span key="" className={indicador.spinner} data-spinning="" />, labels.applying]
      : estado?.motivo ? ["failed", <TriangleAlert key="" size={12} {...traco} />, `${labels.failed} ${estado.motivo}`]
        : [undefined, null, valor];
  return (
    <>
      {icon ? <span className={juntar(css.icone, classNames.icon)} aria-hidden="true">{icon}</span> : null}
      <span className={css.texto}>
        {label ? <span id={`${id}r`} className={juntar(css.rotulo, classNames.label)}>{label}</span> : null}
        {texto ? <span id={`${id}v`} className={juntar(css.valor, classNames.value)} data-status={situacao}>{marca}<span>{texto}</span></span> : null}
      </span>
    </>
  );
}
const useLinha = (label: string) => `${useContext(DentroDe)}/${label}`;

interface ChaveProps { id: string; className?: string; checked: boolean | null; descrita: boolean; estado: Estado; lockedReason?: string; aoMudar: (ligado: boolean) => void }
const Chave = ({ id, className, checked, descrita, estado, lockedReason, aoMudar }: ChaveProps) => (
  <Switch
    id={id} className={juntar(css.chave, className)} checked={checked === true} data-mixed={checked === null ? "" : undefined}
    aria-labelledby={`${id}r`} aria-describedby={descrita || lockedReason || estado.motivo ? `${id}v` : undefined} aria-busy={estado.lento || undefined}
    // Continua no Tab: quem não enxerga descobre que existe, e por que não muda.
    aria-disabled={lockedReason ? true : undefined}
    onCheckedChange={ligado => { if (!lockedReason) aoMudar(ligado); }}
  />
);

/** O que a mudança devolve: uma promessa, quando depende do servidor. Se ela falha, a linha volta ao valor e mostra a mensagem do erro. */
type Mudar<T> = (valor: T) => void | Promise<unknown>;

export interface ControlToggleProps extends LinhaProps {
  checked: boolean;
  onCheckedChange: Mudar<boolean>;
  /** O valor por escrito. Sem ele, "Ligado", "Desligado" ou "Misto". */
  valueText?: ReactNode;
}
/** Liga e desliga. A linha inteira é o alvo. */
export const ControlToggle = forwardRef<HTMLDivElement, ControlToggleProps>(function ControlToggle({ label, icon, lockedReason, mixed, classNames, checked, onCheckedChange, valueText, className, ...props }, ref) {
  const id = useId(), { labels } = usePainel(), { mostrado, pedir, ...estado } = useValor(useLinha(label), label, mixed ? null : checked, onCheckedChange);
  return (
    <div ref={ref} {...props} className={juntar(css.linha, css.alvo, className)} data-locked={lockedReason ? "" : undefined}>
      <label className={css.nome} htmlFor={id}><Texto {...{ id, label, icon, lockedReason, classNames, estado }} valor={valueText ?? (mostrado === null ? labels.mixed : mostrado ? labels.on : labels.off)} /></label>
      <Chave id={id} className={classNames?.control} checked={mostrado} descrita={!!valueText || mostrado === null} estado={estado} lockedReason={lockedReason} aoMudar={pedir} />
    </div>
  );
});

export interface ControlRangeProps extends LinhaProps {
  value: number;
  /** A cada passo do arraste. Para o que muda só na tela. Numa falha, recebe de volta o valor anterior. */
  onValueChange?: (value: number) => void;
  /** Ao soltar ou a cada tecla. */
  onValueCommit?: Mudar<number>;
  min?: number;
  max?: number;
  step?: number;
  /** O valor por escrito: "60%". */
  format?: (value: number) => string;
}
/** Um valor em uma faixa. */
export const ControlRange = forwardRef<HTMLDivElement, ControlRangeProps>(function ControlRange({ label, icon, lockedReason, mixed, classNames, value, onValueChange, onValueCommit, min, max, step, format = v => v.toLocaleString("pt-BR"), className, ...props }, ref) {
  const id = useId(), { labels } = usePainel(), { mostrado, pedir, ...estado } = useValor(useLinha(label), label, mixed ? null : value, onValueCommit, onValueChange);
  // Durante o arraste, o valor é do dedo. `inicio`: para onde voltar.
  const [dedo, setDedo] = useState<number | null>(null), inicio = useRef<{ valor: number | null } | null>(null), agora = dedo ?? mostrado;
  return (
    <div ref={ref} {...props} className={juntar(css.linha, className)}>
      <span className={css.nome}><Texto {...{ id, label, icon, lockedReason, classNames, estado }} valor={agora === null ? labels.mixed : format(agora)} /></span>
      <Slider
        className={juntar(css.faixa, agora === null && css.mista, classNames?.control)} label={label} showValue={false} value={agora ?? value} min={min} max={max} step={step} format={format} disabled={!!lockedReason}
        onValueChange={v => {
          inicio.current ??= { valor: mostrado };
          // O arraste desfeito devolve o valor do começo e não confirma: a faixa volta a seguir quem usa.
          const voltou = v === (inicio.current.valor ?? value);
          setDedo(voltou ? null : v);
          onValueChange?.(v);
        }}
        onValueCommit={v => { const de = inicio.current; inicio.current = null; setDedo(null); if (de && v !== de.valor) void pedir(v, de.valor); }}
      />
    </div>
  );
});

export interface ControlOption { value: string; label: string; /** Só em `list`. */ description?: string }
export interface ControlChoiceProps extends LinhaProps {
  options: ControlOption[];
  value: string;
  onValueChange: Mudar<string>;
  valueText?: ReactNode;
  /** Uma opção por linha, para nomes longos ou mais de três. Fica melhor dentro de uma `ControlSection`. */
  list?: boolean;
}
/** Uma entre poucas opções. */
export const ControlChoice = forwardRef<HTMLDivElement, ControlChoiceProps>(function ControlChoice({ label, icon, lockedReason, mixed, classNames, options, value, onValueChange, valueText, list, className, ...props }, ref) {
  const id = useId(), { labels } = usePainel(), { mostrado, pedir, ...estado } = useValor(useLinha(label), label, mixed ? null : value, onValueChange);
  const texto = { id, lockedReason, classNames, estado, valor: valueText ?? (mostrado === null ? labels.mixed : undefined) };
  const mudar = (v: string) => { if (v !== mostrado) void pedir(v); };
  // O que estava em cima da lista ao abrir fica até o fim: se a linha some, as opções sobem para baixo do ponteiro.
  const [cabeca] = useState(texto.valor), { lento, ...falha } = estado;
  if (list) return (
    <div ref={ref} role="radiogroup" aria-label={label} {...props} className={juntar(css.lista, className)}>
      <Texto {...texto} estado={undefined} valor={texto.valor ?? (cabeca && "\u00a0")} />
      {options.map(o => (
        <label key={o.value} className={juntar(css.linha, css.alvo, css.opcao, classNames?.control)} data-locked={lockedReason ? "" : undefined}>
          <input type="radio" name={id} checked={o.value === mostrado} disabled={!!lockedReason} onChange={() => mudar(o.value)} />
          <span className={css.texto}><span className={css.rotulo}>{o.label}</span><Texto id={`${id}${o.value}`} valor={o.description} estado={{ lento: lento && o.value === mostrado }} /></span>
          <Check className={css.visto} size={16} {...traco} />
        </label>
      ))}
      {/* Embaixo das opções: o motivo pode ter mais de uma linha, e nada sai do lugar. */}
      <Texto {...texto} valor={undefined} lockedReason={undefined} estado={falha} />
    </div>
  );
  return (
    <div ref={ref} {...props} className={juntar(css.linha, className)}>
      <span className={css.nome}><Texto {...texto} label={label} icon={icon} /></span>
      {lockedReason
        ? <span className={juntar(css.valor, classNames?.control)}>{options.find(o => o.value === mostrado)?.label}</span>
        : <SegmentedControl className={juntar(css.escolha, classNames?.control)} fullWidth label={label} options={options} value={mostrado ?? ""} onValueChange={mudar} />}
    </div>
  );
});

export interface ControlSectionProps extends LinhaProps {
  /** Identifica a seção em `section`. */
  value: string;
  valueText?: ReactNode;
  /** Com os dois, a linha também liga e desliga: são dois alvos. */
  checked?: boolean;
  onCheckedChange?: Mudar<boolean>;
  /** O que aparece no lugar da lista. */
  children: ReactNode;
}
/** Uma linha que abre mais ajustes no lugar da lista, com "Voltar". */
export const ControlSection = forwardRef<HTMLDivElement, ControlSectionProps>(function ControlSection({ value, label, icon, lockedReason, mixed, classNames, valueText, checked, onCheckedChange, className, children, ...props }, ref) {
  const id = useId(), { labels, secao, palco, ir } = usePainel(), liga = checked !== undefined;
  const { mostrado, pedir, ...estado } = useValor(useLinha(label), label, mixed ? null : !!checked, onCheckedChange), aberta = secao === value;
  return (
    <>
      <div ref={ref} {...props} className={juntar(css.linha, css.alvo, className)}>
        <button type="button" className={css.nome} aria-expanded={aberta} data-abre={value} onClick={event => ir(value, event.nativeEvent)}>
          <Texto {...{ id, label, icon, lockedReason, classNames, estado }} valor={valueText ?? (liga ? mostrado === null ? labels.mixed : mostrado ? labels.on : labels.off : undefined)} />
          <ChevronRight className={css.seta} size={16} {...traco} />
        </button>
        {liga ? <Chave id={id} className={classNames?.control} checked={mostrado} descrita={!!valueText || mostrado === null} estado={estado} lockedReason={lockedReason} aoMudar={pedir} /> : null}
      </div>
      {aberta && palco ? createPortal(<DentroDe.Provider value={value}><Secao label={label}>{children}</Secao></DentroDe.Provider>, palco) : null}
    </>
  );
});

function Secao({ label, children }: { label: string; children: ReactNode }) {
  const id = useId(), { labels, classNames, ir, cobrir } = usePainel();
  useIsoLayoutEffect(() => { cobrir(true); return () => cobrir(false); }, [cobrir]);
  return (
    <div role="group" aria-labelledby={id} className={juntar(css.face, css.secao, classNames.section)}>
      <div className={css.topo}>
        <button type="button" className={juntar(toque.toque, fechar.fechar, classNames.back)} aria-label={labels.back} data-voltar="" onClick={event => ir(null, event.nativeEvent)}><ArrowLeft size={18} {...traco} /></button>
        <span id={id} className={juntar(css.titulo, classNames.title)}>{label}</span>
      </div>
      {children}
    </div>
  );
}

"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { useNaTela } from "../../ganchos/useNaTela";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { calmo } from "../../pecas/letras";
import toque from "../../pecas/toque.module.css";
import { Troca } from "../../pecas/Troca";
import { Vao } from "../../pecas/Vao";
import { Button } from "../button/Button";
import SegmentedControl from "../segmented-control/segmented-control";
import styles from "./cta-section.module.css";

export interface CtaAction {
  label: string;
  /** Vira um link. */
  href?: string;
  onClick?: () => void;
  /** Sem `href` nem `onClick`, o botão responde no lugar com este texto. */
  confirmedLabel?: string;
}
export type CtaVariant = "centered" | "split" | "banner";
export interface CtaSectionProps {
  /** `centered` fecha a página, com o texto à esquerda; `split` divide com uma imagem do produto; `banner` é uma linha que se dispensa. */
  variant?: CtaVariant;
  title?: string;
  description?: string;
  primaryAction?: CtaAction;
  /** Não aparece em `banner`. `null` tira. */
  secondaryAction?: CtaAction | null;
  /** Letra miúda, em `centered`. */
  note?: string;
  /** Endereços de fotos ao lado da letra miúda, em `centered`. */
  faces?: string[];
  /** Vantagens curtas, em `split`. */
  points?: string[];
  /** No lugar do cartão de exemplo, em `split`. */
  visual?: ReactNode;
  /** Em `banner`: mostra o botão de dispensar e avisa depois de fechar. */
  onDismiss?: () => void;
  className?: string;
}

const textos: Record<CtaVariant, { title: string; description: string; primary: CtaAction; secondary?: CtaAction; note?: string; points?: string[] }> = {
  centered: { title: "Comece ainda hoje", description: "Chame a equipe e use tudo por 14 dias, sem pagar nada.", note: "Não pedimos cartão", primary: { label: "Testar grátis", confirmedLabel: "Tudo certo" }, secondary: { label: "Falar com vendas", confirmedLabel: "Já ligamos" } },
  split: { title: "O time inteiro em um lugar só", description: "Conversas, tarefas e clientes na mesma tela.", points: ["Seus dados vêm junto, em um passo", "Acesso por função e registro de tudo", "Cancele quando quiser"], primary: { label: "Criar um espaço", confirmedLabel: "Espaço criado" }, secondary: { label: "Marcar uma conversa", confirmedLabel: "Marcada" } },
  banner: { title: "Fluxos automáticos no ar", description: "Passe a conversa para a pessoa certa sem escrever código.", primary: { label: "Ver como funciona", confirmedLabel: "Abrindo" } },
};

function Acao({ acao: { label, href, onClick, confirmedLabel }, principal, size }: { acao: CtaAction; principal?: boolean; size?: "sm" }) {
  const [feita, setFeita] = useState(false), variant = principal ? "primary" : "secondary";
  useEffect(() => { if (!feita) return; const volta = setTimeout(() => setFeita(false), 1800); return () => clearTimeout(volta); }, [feita]);
  if (href) return <Button asChild variant={variant} size={size}><PingaLink href={href} onClick={onClick}>{label}{principal ? <ArrowRight {...traco} size={16} /> : null}</PingaLink></Button>;
  return (
    <Button variant={variant} size={size} aria-live="polite" onClick={() => { if (onClick) onClick(); else if (confirmedLabel) setFeita(true); }}>
      <Troca chave={String(feita)}><span className={styles.rotulo}>{feita ? confirmedLabel : label}{feita ? <Check {...traco} size={16} /> : principal ? <ArrowRight {...traco} size={16} /> : null}</span></Troca>
    </Button>
  );
}

const passos = ["Criar o espaço", "Trazer 214 conversas", "Convidar 4 pessoas"];
/** O exemplo do produto: cada passo se cumpre quando o cartão aparece na tela. */
function Preparo() {
  const caixa = useRef<HTMLDivElement>(null), [feitos, setFeitos] = useState(0), [vendo, setVendo] = useState(false), pronto = feitos === passos.length;
  useNaTela(caixa, ver => { if (ver) { setVendo(true); if (calmo()) setFeitos(passos.length); } }, !pronto);
  useEffect(() => { if (!vendo || pronto) return; const proximo = setTimeout(() => setFeitos(feitos + 1), 700); return () => clearTimeout(proximo); }, [vendo, feitos, pronto]);
  return (
    <div ref={caixa} className={styles.preparo}>
      <p><span className={styles.marca} aria-hidden="true" /><strong>Loja Aurora</strong><span data-pronto={pronto || undefined}>{pronto ? "Pronto" : "Preparando"}</span></p>
      <span className={styles.trilho} aria-hidden="true"><i style={{ scale: `${feitos / passos.length} 1` }} /></span>
      <ol>{passos.map((p, i) => <li key={p} data-feito={i < feitos || undefined}><Check {...traco} size={16} />{p}</li>)}</ol>
    </div>
  );
}

export const CtaSection = forwardRef<HTMLElement, CtaSectionProps>(function CtaSection({ variant = "centered", title, description, primaryAction, secondaryAction, note, faces = [], points, visual, onDismiss, className }, ref) {
  const t = textos[variant], [aberta, setAberta] = useState(true), miudo = note ?? t.note, segunda = secondaryAction === undefined ? t.secondary : secondaryAction;
  const principal = primaryAction ?? t.primary, titulo = title ?? t.title, texto = description ?? t.description;
  if (variant === "banner") return (
    <Vao open={aberta}>
      <section ref={ref} className={juntar(styles.raiz, className)} data-variant="banner" aria-label={titulo}>
        <div className={styles.faixa}>
          <p><strong>{titulo}</strong><span>{texto}</span></p>
          <Acao acao={principal} principal size="sm" />
          {onDismiss ? <button type="button" className={`${toque.toque} ${fechar.fechar} ${styles.dispensar}`} aria-label="Dispensar" onClick={() => { setAberta(false); onDismiss(); }}><X {...traco} size={16} /></button> : null}
        </div>
      </section>
    </Vao>
  );
  const acoes = <div className={styles.acoes}><Acao acao={principal} principal />{segunda ? <Acao acao={segunda} /> : null}</div>;
  return (
    <section ref={ref} className={juntar(styles.raiz, className)} data-variant={variant}>
      <div className={styles.dentro}>
        <div className={styles.texto}>
          <h2>{titulo}</h2>
          <p>{texto}</p>
          {variant === "centered"
            ? miudo || faces.length ? <p className={styles.miudo}>{faces.length ? <span className={styles.rostos}>{faces.map((src, i) => <img key={i} src={src} alt="" width={28} height={28} loading="lazy" />)}</span> : null}{miudo}</p> : null
            : <ul>{(points ?? t.points ?? []).map(p => <li key={p}><Check {...traco} size={16} />{p}</li>)}</ul>}
          {acoes}
        </div>
        {variant === "split" ? <div className={styles.visual}>{visual ?? <Preparo />}</div> : null}
      </div>
    </section>
  );
});

export function CtaSectionBlock() {
  const [variant, setVariant] = useState<CtaVariant>("centered"), [volta, setVolta] = useState(0);
  return (
    <div className={styles.mostra}>
      <SegmentedControl label="Formato da chamada" options={[{ value: "centered", label: "Fechamento" }, { value: "split", label: "Dividido" }, { value: "banner", label: "Faixa" }]} value={variant} onValueChange={v => setVariant(v as CtaVariant)} />
      <CtaSection key={`${variant}${volta}`} variant={variant} onDismiss={variant === "banner" ? () => { setTimeout(() => setVolta(v => v + 1), 1200); } : undefined} />
    </div>
  );
}

export default CtaSectionBlock;

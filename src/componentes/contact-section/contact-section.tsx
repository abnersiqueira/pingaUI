"use client";

import { Check, Clock, Mail, MessageCircle, Phone, Users } from "lucide-react";
import { forwardRef, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { mensagemDaFalha } from "../../pecas/falha";
import { traco } from "../../pecas/icone";
import { Marca } from "../../pecas/Marca";
import { andar } from "../../pecas/setas";
import { Vao } from "../../pecas/Vao";
import { Badge } from "../badge/badge";
import { Button } from "../button/Button";
import { ChipGroup } from "../chip-group/chip-group";
import { CopyButton } from "../copy-button/CopyButton";
import { Input } from "../input/input";
import SegmentedControl from "../segmented-control/segmented-control";
import { Textarea } from "../textarea/textarea";
import styles from "./contact-section.module.css";

export type ContactSectionVariant = "form" | "channels" | "offices";
export interface ContactMessage { name: string; email: string; topic: string; message: string }
export interface ContactChannel {
  value: string;
  label: string;
  /** Uma linha embaixo do nome, como o tempo de resposta. */
  meta: string;
  icon?: ReactNode;
  /** O que aparece com o canal escolhido. */
  detail: ReactNode;
}
export interface ContactOffice {
  city: string;
  /** O nome do fuso, como `America/Sao_Paulo`: dele vêm a hora local e se está aberto. */
  timeZone: string;
  address: string[];
  email?: string;
  /** Abre e fecha, na hora local de 0 a 24. Sem ele, das 9 às 18, de segunda a sexta. */
  hours?: [number, number];
}
export interface ContactSectionProps {
  /** `form` confere e confirma, `channels` lista jeitos de falar, `offices` mostra a hora de cada lugar. */
  variant?: ContactSectionVariant;
  title?: string;
  description?: string;
  /** Os assuntos do formulário. */
  topics?: string[];
  /** Recebe a mensagem conferida. Se a promessa falhar, o formulário continua como estava, com o erro. */
  onSubmit?: (message: ContactMessage) => void | Promise<void>;
  channels?: ContactChannel[];
  channel?: string;
  defaultChannel?: string;
  onChannelChange?: (value: string) => void;
  offices?: ContactOffice[];
  className?: string;
}

const Canal = ({ children, acao }: { children: ReactNode; acao: string }) => {
  const [feito, setFeito] = useState(false);
  return <><p>{children}</p><Button size="sm" onClick={() => setFeito(true)}>{acao}</Button><p role="status" className={styles.feito}>{feito ? "É só uma demonstração: aqui entra a ação do seu sistema." : ""}</p></>;
};
export const contactExampleChannels: ContactChannel[] = [
  { value: "conversa", label: "Conversar agora", meta: "Resposta em poucos minutos", icon: <MessageCircle {...traco} size={18} />, detail: <Canal acao="Abrir conversa">Uma pessoa da equipe responde sobre instalação, temas e componentes.</Canal> },
  { value: "email", label: "Mandar um e-mail", meta: "Resposta em até um dia útil", icon: <Mail {...traco} size={18} />, detail: <Canal acao="Escrever e-mail">Melhor para casos com imagens, arquivos ou muitos detalhes.</Canal> },
  { value: "vendas", label: "Falar com vendas", meta: "Dias úteis, das 9h às 18h", icon: <Phone {...traco} size={18} />, detail: <Canal acao="Pedir uma ligação">Planos, contratos e migração de outro sistema.</Canal> },
  { value: "comunidade", label: "Perguntar à comunidade", meta: "Gente que usa todo dia", icon: <Users {...traco} size={18} />, detail: <Canal acao="Entrar na comunidade">Troque ideias com quem já montou telas parecidas com a sua.</Canal> },
];
export const contactExampleOffices: ContactOffice[] = [
  { city: "São Paulo", timeZone: "America/Sao_Paulo", address: ["Rua do Exemplo, 100, sala 4", "São Paulo, SP, 01000-000"], email: "sp@exemplo.com.br" },
  { city: "Manaus", timeZone: "America/Manaus", address: ["Avenida do Exemplo, 200", "Manaus, AM, 69000-000"], email: "am@exemplo.com.br" },
  { city: "Lisboa", timeZone: "Europe/Lisbon", address: ["Rua do Exemplo 10, 3.º", "1000-000 Lisboa, Portugal"], email: "pt@exemplo.com.br" },
];
const titulos: Record<ContactSectionVariant, [string, string]> = { form: ["Fale com a nossa equipe", "Tire uma dúvida, conte um problema ou peça um componente."], channels: ["Escolha como falar", "Tem um jeito para cada caso."], offices: ["Venha nos visitar", "Avise antes, e a gente passa um café."] };
const LIMITE = 500, vazia = { name: "", email: "", message: "" };

function Formulario({ topics, onSubmit }: { topics: string[]; onSubmit?: ContactSectionProps["onSubmit"] }) {
  const form = useRef<HTMLFormElement>(null), feito = useRef<HTMLHeadingElement>(null), [dados, setDados] = useState(vazia), [assunto, setAssunto] = useState(topics[0] ?? ""), [erros, setErros] = useState<Partial<typeof vazia>>({}), [falha, setFalha] = useState(""), [fase, setFase] = useState<"livre" | "enviando" | "enviada">("livre");
  const campo = (nome: keyof typeof vazia) => ({ name: nome, value: dados[nome], error: erros[nome], onChange: (event: { target: { value: string } }) => { setDados({ ...dados, [nome]: event.target.value }); setErros({ ...erros, [nome]: undefined }); setFalha(""); } });
  useEffect(() => { if (fase === "enviada") feito.current?.focus(); }, [fase]);
  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    if (fase !== "livre") return;
    const achados: Partial<typeof vazia> = {};
    if (!dados.name.trim()) achados.name = "Informe seu nome";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) achados.email = dados.email.trim() ? "Este e-mail não parece completo" : "Informe seu e-mail";
    if (!dados.message.trim()) achados.message = "Conte como podemos ajudar";
    setErros(achados);
    const primeiro = Object.keys(achados)[0];
    if (primeiro) { form.current!.querySelector<HTMLElement>(`[name="${primeiro}"]`)?.focus(); return; }
    setFalha("");
    setFase("enviando");
    try { await onSubmit?.({ name: dados.name.trim(), email: dados.email.trim(), topic: assunto, message: dados.message.trim() }); setFase("enviada"); }
    catch (e) { setFalha(mensagemDaFalha(e, "Não foi possível enviar. Tente de novo.")); setFase("livre"); }
  };
  const restam = LIMITE - dados.message.length;
  if (fase === "enviada") return (
    <div className={styles.cartao} data-enviada="">
      <span className={styles.selo} aria-hidden="true"><Check {...traco} size={20} /></span>
      <h3 ref={feito} tabIndex={-1}>Mensagem enviada</h3>
      <p>Obrigado, {dados.name.trim().split(/\s+/)[0]}. A resposta vai para <strong>{dados.email.trim()}</strong>.</p>
      <Button size="sm" variant="secondary" onClick={() => { setDados(vazia); setFase("livre"); }}>Escrever outra</Button>
    </div>
  );
  return (
    <form ref={form} className={styles.cartao} noValidate aria-label="Formulário de contato" onSubmit={enviar}>
      <div className={styles.dupla}><Input label="Nome" autoComplete="name" placeholder="Ana Souza" {...campo("name")} /><Input label="E-mail de trabalho" type="email" autoComplete="email" placeholder="nome@exemplo.com.br" {...campo("email")} /></div>
      {topics.length ? <div className={styles.assunto}><span aria-hidden="true">Assunto</span><ChipGroup label="Assunto" multiple={false} options={topics.map(t => ({ value: t, label: t }))} value={[assunto]} onValueChange={([novo]) => { if (novo) setAssunto(novo); }} /></div> : null}
      <Textarea label="Mensagem" rows={4} maxLength={LIMITE} placeholder="Conte o que você está montando" description={restam === 1 ? "Resta 1 caractere" : `Restam ${restam} caracteres`} {...campo("message")} />
      <Vao open={falha !== ""}><p role="alert" className={styles.falha}>{falha}</p></Vao>
      <div className={styles.pe}>{onSubmit ? null : <p>Só demonstração. Nenhum e-mail é enviado.</p>}<Button type="submit" loading={fase === "enviando"}>Enviar mensagem</Button></div>
    </form>
  );
}

function Canais({ channels, atual, mudar }: { channels: ContactChannel[]; atual?: ContactChannel; mudar: (valor: string) => void }) {
  const id = useId(), marca = useRef<DOMRect | null>(null);
  return (
    <div className={styles.canais}>
      <div role="tablist" aria-label="Formas de contato" className={styles.abas} onKeyDown={event => { const novo = andar(event, event.currentTarget.querySelectorAll("button")); if (novo) novo.click(); }}>
        {channels.map(c => (
          <button key={c.value} type="button" role="tab" id={`${id}-${c.value}`} aria-selected={c === atual} aria-controls={`${id}-painel`} tabIndex={c === atual ? 0 : -1} onClick={() => mudar(c.value)}>
            {c === atual ? <Marca lugar={marca} className={styles.marcada} /> : null}{c.icon}<span><b>{c.label}</b><small>{c.meta}</small></span>
          </button>
        ))}
      </div>
      {atual ? <div key={atual.value} role="tabpanel" id={`${id}-painel`} aria-labelledby={`${id}-${atual.value}`} className={`${styles.cartao} ${styles.canal}`}><h3>{atual.label}</h3>{atual.detail}</div> : null}
    </div>
  );
}

function Escritorios({ offices }: { offices: ContactOffice[] }) {
  // A hora só existe no navegador: no servidor ela já chegaria velha.
  const [agora, setAgora] = useState<Date>();
  useEffect(() => { let espera: ReturnType<typeof setTimeout>; const marcar = () => { setAgora(new Date()); espera = setTimeout(marcar, 60_050 - (Date.now() % 60_000)); }; marcar(); return () => clearTimeout(espera); }, []);
  const ler = ({ timeZone, hours: [abre, fecha] = [9, 18] }: ContactOffice) => {
    if (!agora) return;
    try {
      const partes = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit" }).formatToParts(agora).map(p => [p.type, p.value]));
      const hora = Number(partes.hour) + Number(partes.minute) / 60;
      return { texto: `${partes.hour}:${partes.minute}`, aberto: !/^(Sat|Sun)$/.test(partes.weekday!) && hora >= abre && hora < fecha };
    } catch { return; }
  };
  return (
    <ul className={styles.lugares}>
      {offices.map(o => {
        const h = ler(o);
        return (
          <li key={o.city} className={styles.cartao}>
            <h3>{o.city}{h ? <time><Clock {...traco} size={14} />{h.texto}</time> : null}</h3>
            {h ? <Badge tone={h.aberto ? "success" : "neutral"}>{h.aberto ? "Aberto agora" : "Fechado agora"}</Badge> : null}
            <address>{o.address.map(l => <span key={l}>{l}</span>)}</address>
            <div>{o.email ? <a href={`mailto:${o.email}`}>{o.email}</a> : null}<CopyButton size="sm" text={[o.city, ...o.address].join("\n")}>Copiar endereço</CopyButton></div>
          </li>
        );
      })}
    </ul>
  );
}

export const ContactSection = forwardRef<HTMLElement, ContactSectionProps>(function ContactSection({ variant = "form", title, description, topics = ["Vendas", "Suporte", "Parcerias", "Imprensa"], onSubmit, channels = contactExampleChannels, channel, defaultChannel, onChannelChange, offices = contactExampleOffices, className }, ref) {
  const id = useId(), [escolhido, mudar] = useValor(channel, defaultChannel ?? channels[0]?.value ?? "", onChannelChange), [titulo, texto] = titulos[variant];
  return (
    <section ref={ref} className={juntar(styles.raiz, className)} data-variant={variant} aria-labelledby={`${id}-titulo`}>
      <div className={styles.dentro}>
        <header>
          <h2 id={`${id}-titulo`}>{title ?? titulo}</h2>
          <p>{description ?? texto}</p>
          {variant === "form" ? <ul><li><Clock {...traco} size={16} />Resposta em até um dia útil</li><li><Mail {...traco} size={16} />ola@exemplo.com.br<CopyButton size="sm" text="ola@exemplo.com.br" aria-label="Copiar e-mail" /></li></ul> : null}
        </header>
        {variant === "form" ? <Formulario topics={topics} onSubmit={onSubmit} /> : variant === "channels" ? <Canais channels={channels} atual={channels.find(c => c.value === escolhido) ?? channels[0]} mudar={mudar} /> : <Escritorios offices={offices} />}
      </div>
    </section>
  );
});

export function ContactSectionBlock({ variant: initial = "form" }: { variant?: ContactSectionVariant }) {
  const [variant, setVariant] = useState(initial);
  return (
    <div className={styles.mostra}>
      <SegmentedControl label="Formato do contato" options={[{ value: "form", label: "Formulário" }, { value: "channels", label: "Canais" }, { value: "offices", label: "Escritórios" }]} value={variant} onValueChange={v => setVariant(v as ContactSectionVariant)} />
      <ContactSection key={variant} variant={variant} />
    </div>
  );
}

export default ContactSectionBlock;

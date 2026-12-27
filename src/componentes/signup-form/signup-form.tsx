"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PingaLink } from "../../lib/pinga-provider";
import { mensagemDaFalha } from "../../pecas/falha";
import { Campo } from "../../pecas/Campo";
import { Olho } from "../../pecas/Olho";
import { Ou, Provedores, type Provedor } from "../../pecas/Provedores";
import { Vao } from "../../pecas/Vao";
import { Button } from "../button/Button";
import { Checkbox } from "../checkbox/checkbox";
import { Input } from "../input/input";
import { estimateStrength } from "../password-strength/password-strength";
import styles from "./signup-form.module.css";

export interface SignupDetails { name: string; email: string; password: string; productUpdates: boolean }
type Provider = Provedor;
export interface SignupFormProps {
  /** Cria a conta. Se a promessa falhar, a mensagem do erro aparece no formulário. */
  onSubmit?: (details: SignupDetails) => void | Promise<void>;
  /** Um erro que já veio do servidor. */
  serverError?: string | null;
  /** Leva ao provedor. Quem confirma a conta é o seu sistema, na volta. */
  onProvider?: (provider: Provider) => void | Promise<void>;
  termsHref?: string;
  privacyHref?: string;
  signInHref?: string;
}

const vazio = { name: "", email: "", password: "" };
type Dado = keyof typeof vazio;
function conferir({ name, email, password }: typeof vazio) {
  const erros: Partial<Record<Dado, string>> = {};
  if (!name.trim()) erros.name = "Informe seu nome completo.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) erros.email = "Informe o endereço completo, como nome@exemplo.com.br.";
  if ([...password].length < 8) erros.password = "Use no mínimo 8 caracteres.";
  return erros;
}
const FALHA = "Não foi possível criar a conta. Tente de novo.";

export function SignupForm({ onSubmit, serverError, onProvider, termsHref, privacyHref, signInHref }: SignupFormProps) {
  const form = useRef<HTMLFormElement>(null), pronta = useRef<HTMLHeadingElement>(null), [dados, setDados] = useState(vazio), [novidades, setNovidades] = useState(false), [erros, setErros] = useState<ReturnType<typeof conferir>>({});
  const [falha, setFalha] = useState<string>(), [enviando, setEnviando] = useState(false), [provedor, setProvedor] = useState<Provider>(), [feita, setFeita] = useState<{ nome: string; email: string; por: string }>(), [aviso, setAviso] = useState("");
  // Sem nada ligado, o formulário é só uma demonstração.
  const demonstra = !onSubmit && !onProvider, erro = falha ?? serverError;
  useEffect(() => { if (feita) pronta.current?.focus(); }, [feita]);

  const escrever = (campo: Dado) => ({ name: campo, value: dados[campo], error: erros[campo], onChange: (event: { target: { value: string } }) => { setDados({ ...dados, [campo]: event.target.value }); setErros({ ...erros, [campo]: undefined }); setFalha(undefined); } });
  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    if (enviando || provedor) return;
    const achados = conferir(dados), primeiro = Object.keys(achados)[0];
    setErros(achados);
    if (primeiro) { form.current!.querySelector<HTMLInputElement>(`[name="${primeiro}"]`)?.focus(); return; }
    setFalha(undefined);
    setEnviando(true);
    try {
      await onSubmit?.({ name: dados.name.trim(), email: dados.email.trim(), password: dados.password, productUpdates: novidades });
      setFeita({ nome: dados.name.trim(), email: dados.email.trim(), por: "E-mail" });
    } catch (e) { setFalha(mensagemDaFalha(e, FALHA)); }
    setEnviando(false);
  };
  const irAo = async (qual: Provider) => {
    if (enviando || provedor) return;
    if (demonstra) { setFeita({ nome: "Ana Souza", email: "ana@exemplo.com.br", por: qual }); return; }
    if (!onProvider) return;
    setFalha(undefined);
    setProvedor(qual);
    try { await onProvider(qual); } catch (e) { setFalha(mensagemDaFalha(e, `Não foi possível continuar com ${qual}. Tente de novo.`)); }
    setProvedor(undefined);
  };
  const recomecar = () => { setDados(vazio); setNovidades(false); setErros({}); setFeita(undefined); setAviso(""); requestAnimationFrame(() => form.current?.querySelector("input")?.focus()); };
  const endereco = (texto: string, href: string | undefined, explica: string): ReactNode => href ? <PingaLink href={href} className={styles.link}>{texto}</PingaLink> : demonstra ? <button type="button" className={styles.link} onClick={() => setAviso(explica)}>{texto}</button> : texto;
  const forca = estimateStrength(dados.password);

  return (
    <section className={styles.raiz} aria-label="Criar conta">
      <div className={styles.dentro} key={feita ? "feita" : "form"}>
        {feita ? (
          <>
            <CircleCheck strokeWidth={1.25} size={48} aria-hidden="true" className={styles.selo} />
            <h2 ref={pronta} tabIndex={-1}>Boas-vindas, {feita.nome.split(/\s+/)[0]}</h2>
            <p>Sua conta está pronta. Enviamos uma confirmação para <strong>{feita.email}</strong>.</p>
            <dl><div><dt>Conta criada com</dt><dd>{feita.por}</dd></div><div><dt>Novidades</dt><dd>{novidades ? "Sim" : "Não"}</dd></div></dl>
            {demonstra ? <Button variant="secondary" onClick={recomecar}>Recomeçar</Button> : null}
          </>
        ) : (
          <>
            <h2>Crie sua conta</h2>
            {demonstra || onProvider ? <><Provedores grupo="Criar conta com" acao="Criar conta com" esperando={provedor} parado={enviando || Boolean(provedor)} aoEscolher={irAo} /><Ou /></> : null}
            <form ref={form} noValidate onSubmit={enviar}>
              <Input label="Nome completo" autoComplete="name" placeholder="Ana Souza" {...escrever("name")} />
              <Input label="E-mail de trabalho" type="email" autoComplete="email" placeholder="nome@exemplo.com.br" {...escrever("email")} />
              <div className={styles.senha}>
                <Senha {...escrever("password")} />
                <span className={styles.forca} data-forca={forca.level} data-erro={erros.password ? "" : undefined} aria-hidden="true"><i /><i /><i /><i /></span>
              </div>
              <div className={styles.novidades}><Checkbox label="Quero receber novidades por e-mail" checked={novidades} onCheckedChange={v => setNovidades(v === true)} /></div>
              <Vao open={Boolean(erro)}><p role="alert" className={styles.falha}>{erro}</p></Vao>
              <Button type="submit" loading={enviando} disabled={Boolean(provedor)}>Criar conta</Button>
            </form>
            <p className={styles.miudo}>Ao criar a conta, você aceita os {endereco("Termos", termsHref, "Os termos abrem no seu sistema")} e a {endereco("Política de privacidade", privacyHref, "A política abre no seu sistema")}.</p>
          </>
        )}
      </div>
      {demonstra || signInHref ? <footer className={styles.pe}><p role="status">{aviso}</p><span>Já tem conta? {endereco("Entrar", signInHref, "O login abre no seu sistema")}</span></footer> : null}
    </section>
  );
}

function Senha(props: { name: string; value: string; error?: string; onChange: (event: { target: { value: string } }) => void }) {
  const [visivel, setVisivel] = useState(false);
  return <Campo {...props} label="Senha" type={visivel ? "text" : "password"} autoComplete="new-password" autoCapitalize="off" spellCheck={false} help="Use 8 caracteres ou mais." grupo depois={<Olho visivel={visivel} aoMudar={setVisivel} rotulo={visivel ? "Ocultar senha" : "Mostrar senha"} />} />;
}

export default SignupForm;

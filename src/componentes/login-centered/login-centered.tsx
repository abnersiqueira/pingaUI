"use client";

import { CircleCheck, Fingerprint, Mail } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Ou, Provedores, type Provedor } from "../../pecas/Provedores";
import { Button } from "../button/Button";
import { Input } from "../input/input";
import { OtpInput } from "../otp-input/otp-input";
import styles from "./login-centered.module.css";

type Mode = "sign-in" | "sign-up";
type Provider = Provedor;
export type LoginMethod = "Chave de acesso" | "Código por e-mail" | Provider;
export interface LoginCenteredProps {
  /** O código que o e-mail de mentira traz. */
  demoCode?: string;
  /** Ocupa a tela inteira, sem moldura. */
  fullScreen?: boolean;
  /** A conta que a chave e os provedores de mentira encontram. */
  demoEmail?: string;
  termsHref?: string;
  privacyHref?: string;
  /** Depois da entrada, ou do cadastro, de mentira. */
  onSignIn?: (email: string, method: LoginMethod, mode: Mode) => void;
  className?: string;
}

const ESPERA = 900, REENVIO = 30;

export function LoginCentered({ demoCode = "482913", fullScreen = false, demoEmail = "ana@exemplo.com.br", termsHref = "#terms", privacyHref = "#privacy", onSignIn, className }: LoginCenteredProps) {
  const [mode, setMode] = useState<Mode>("sign-in"), [passo, setPasso] = useState<"inicio" | "email" | "codigo" | "dentro">("inicio"), [email, setEmail] = useState(""), [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState(""), [ocupado, setOcupado] = useState<LoginMethod | "envio">(), [aviso, setAviso] = useState(""), [falta, setFalta] = useState(0), espera = useRef<ReturnType<typeof setTimeout>>(undefined), corpo = useRef<HTMLDivElement>(null), abriu = useRef(false);
  const novo = mode === "sign-up";
  useEffect(() => () => clearTimeout(espera.current), []);
  // Cada passo leva o foco ao seu campo, ou ao título.
  useEffect(() => { if (abriu.current) corpo.current?.querySelector<HTMLElement>("input, h2")?.focus(); abriu.current = true; }, [passo, mode]);
  useEffect(() => { if (falta <= 0) return; const id = setTimeout(() => setFalta(falta - 1), 1000); return () => clearTimeout(id); }, [falta]);

  const esperar = (qual: LoginMethod | "envio", fim: () => void) => { setOcupado(qual); setErro(""); espera.current = setTimeout(() => { setOcupado(undefined); fim(); }, ESPERA); };
  const entrar = (conta: string, metodo: LoginMethod) => { setEmail(conta); setPasso("dentro"); setAviso(novo ? "Conta criada" : "Você entrou"); onSignIn?.(conta, metodo, mode); };
  const ir = (para: typeof passo, diz: string) => { setPasso(para); setErro(""); setCodigo(""); setAviso(diz); };
  const mandar = (event: FormEvent) => {
    event.preventDefault();
    if (ocupado) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErro(email.trim() ? "Este e-mail não parece completo." : "Escreva seu e-mail."); corpo.current?.querySelector("input")?.focus(); return; }
    esperar("envio", () => { ir("codigo", `Código enviado para ${email.trim()}`); setFalta(REENVIO); });
  };
  const confirmar = (valor: string) => {
    if (ocupado) return;
    if (valor.length < 6) { setErro("Digite os seis números."); return; }
    esperar("Código por e-mail", () => { if (valor === demoCode) entrar(email.trim(), "Código por e-mail"); else { setCodigo(""); setErro("Código errado. Confira e digite de novo."); } });
  };
  const trocar = () => { clearTimeout(espera.current); setOcupado(undefined); setMode(novo ? "sign-in" : "sign-up"); ir("inicio", ""); };

  return (
    <section className={juntar(styles.raiz, className)} data-tela={fullScreen || undefined} aria-label={novo ? "Criar conta" : "Entrar"}>
      <header className={styles.topo}>
        <strong><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 13.5a7 7 0 0 1 14 0" /><circle cx="10" cy="14" r=".6" fill="currentColor" /></svg>pingaUI</strong>
        {passo === "dentro" ? null : <p>{novo ? "Já tem conta?" : "Não tem conta?"} <Button size="sm" variant="ghost" onClick={trocar}>{novo ? "Entrar" : "Criar conta"}</Button></p>}
      </header>
      <div className={styles.meio}>
        <div ref={corpo} key={`${mode}${passo}`} className={styles.cartao}>
          {passo === "inicio" ? (
            <>
              <h2 tabIndex={-1}>{novo ? "Crie sua conta no pingaUI" : "Entrar no pingaUI"}</h2>
              <p>Use uma chave de acesso ou escolha outra forma.</p>
              <div className={styles.jeitos}>
                <Button loading={ocupado === "Chave de acesso"} disabled={Boolean(ocupado) && ocupado !== "Chave de acesso"} onClick={() => esperar("Chave de acesso", () => entrar(demoEmail, "Chave de acesso"))}><Fingerprint {...traco} size={16} />{novo ? "Criar chave de acesso" : "Entrar com chave de acesso"}</Button>
                <Button variant="secondary" disabled={Boolean(ocupado)} onClick={() => ir("email", "Vamos enviar um código por e-mail")}><Mail {...traco} size={16} />Usar e-mail</Button>
              </div>
              <Ou />
              <Provedores grupo="Outros serviços" acao="Continuar com" esperando={ocupado === "Google" || ocupado === "Apple" || ocupado === "GitHub" ? ocupado : undefined} parado={Boolean(ocupado)} aoEscolher={qual => esperar(qual, () => entrar(demoEmail, qual))} />
            </>
          ) : passo === "email" ? (
            <>
              <h2>{novo ? "Criar conta com e-mail" : "Entrar com e-mail"}</h2>
              <p>Você recebe um código de seis números.</p>
              <form noValidate onSubmit={mandar}>
                <Input label="E-mail" type="email" name="email" autoComplete="email" placeholder="nome@exemplo.com.br" value={email} error={erro} onChange={event => { setEmail(event.target.value); setErro(""); }} />
                <Button type="submit" loading={ocupado === "envio"}>Enviar código</Button>
              </form>
              <Button variant="ghost" size="sm" onClick={() => ir("inicio", "")}><Fingerprint {...traco} size={16} />Usar chave de acesso</Button>
            </>
          ) : passo === "codigo" ? (
            <>
              <h2>Confira seu e-mail</h2>
              <p>O código foi para <strong>{email.trim()}</strong>. <button type="button" className={styles.link} onClick={() => ir("email", "")}>Trocar</button></p>
              <form noValidate onSubmit={event => { event.preventDefault(); confirmar(codigo); }}>
                <OtpInput label="Código de verificação" value={codigo} error={erro} description={`Código de demonstração: ${demoCode}`} onChange={v => { setCodigo(v); setErro(""); if (v.length === 6) confirmar(v); }} />
                <Button type="submit" loading={ocupado === "Código por e-mail"}>Confirmar</Button>
              </form>
              <Button variant="ghost" size="sm" disabled={falta > 0} aria-label={falta ? "Reenviar código, disponível daqui a pouco" : undefined} onClick={() => { setFalta(REENVIO); setAviso("Código enviado de novo"); }}>{falta ? `Reenviar código em 0:${String(falta).padStart(2, "0")}` : "Reenviar código"}</Button>
            </>
          ) : (
            <>
              <CircleCheck strokeWidth={1.25} size={44} aria-hidden="true" className={styles.selo} />
              <h2 tabIndex={-1}>{novo ? "Conta criada" : "Você entrou"}</h2>
              <p>Como <strong>{email}</strong>.</p>
              <Button variant="secondary" onClick={() => { setEmail(""); setMode("sign-in"); ir("inicio", ""); }}>Sair</Button>
            </>
          )}
        </div>
      </div>
      <footer className={styles.pe}><p role="status">{aviso}</p><nav aria-label="Documentos legais"><PingaLink href={termsHref}>Termos</PingaLink><PingaLink href={privacyHref}>Privacidade</PingaLink></nav></footer>
    </section>
  );
}

export default LoginCentered;

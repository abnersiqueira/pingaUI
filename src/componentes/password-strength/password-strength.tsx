"use client";

import { Check } from "lucide-react";
import { forwardRef, useId, useState, type CSSProperties, type InputHTMLAttributes } from "react";
import { useValor } from "../../ganchos/useValor";
import { Casca, descrito } from "../../pecas/Campo";
import campo from "../../pecas/campo.module.css";
import { juntar } from "../../pecas/aparencia";
import { Olho } from "../../pecas/Olho";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./password-strength.module.css";

export interface PasswordRule {
  id: string;
  label: string;
  test: (password: string) => boolean;
  /** Quanto falta para cumprir, quando dá para contar. */
  remaining?: (password: string) => number;
}
export interface PasswordStrengthResult {
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  /** Os `id` das regras cumpridas. */
  met: string[];
  /** Menor que `shortLength`. */
  short?: boolean;
}
export interface PasswordStrengthLevels { tooShort: string; weak: string; fair: string; good: string; strong: string }
export interface PasswordStrengthMessages {
  levels: PasswordStrengthLevels;
  showPassword: string;
  hidePassword?: string;
  meterLabel: string;
  noPassword: string;
  rulesLabel: string;
  ruleMet: string;
  ruleNotMet: string;
  remainingPrefix: string;
  remainingSuffix: string;
  summary: (result: { label: string; met: number; total: number }) => string;
}
export const defaultPasswordStrengthMessages: PasswordStrengthMessages = {
  levels: { tooShort: "Curta demais", weak: "Fraca", fair: "Razoável", good: "Boa", strong: "Forte" },
  showPassword: "Mostrar senha", hidePassword: "Ocultar senha", meterLabel: "Força da senha", noPassword: "Ainda sem senha", rulesLabel: "Requisitos da senha",
  ruleMet: ", cumprido", ruleNotMet: ", não cumprido",
  // "mais 3": serve para um e para vários.
  remainingPrefix: "mais", remainingSuffix: "",
  summary: ({ label, met, total }) => `Força: ${label}. ${met} de ${total} ${total === 1 ? "requisito cumprido" : "requisitos cumpridos"}.`,
};
export type PasswordStrengthMessagesInput = Partial<Omit<PasswordStrengthMessages, "levels">> & { levels?: Partial<PasswordStrengthLevels> };
export interface PasswordStrengthProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "children"> {
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, strength: PasswordStrengthResult) => void;
  rules?: PasswordRule[];
  error?: string;
  /** Controla se a senha está à vista. */
  revealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  messages?: PasswordStrengthMessagesInput;
  shortLength?: number;
  countCharacters?: (password: string) => number;
}

/** Um emoji conta como um, e não como dois. */
export const countCodePoints = (password: string) => [...password].length;

export interface PasswordRuleLabels { length: (minLength: number) => string; case: string; number: string; symbol: string }
export interface PasswordRuleOptions {
  minLength?: number;
  labels?: Partial<PasswordRuleLabels>;
  countCharacters?: (password: string) => number;
}
const nomesDasRegras: PasswordRuleLabels = {
  length: n => `No mínimo ${n} ${n === 1 ? "caractere" : "caracteres"}`,
  case: "Letras maiúsculas e minúsculas", number: "Pelo menos um número", symbol: "Pelo menos um símbolo",
};

export function createPasswordRules({ minLength = 12, labels, countCharacters = countCodePoints }: PasswordRuleOptions = {}): PasswordRule[] {
  const nomes = { ...nomesDasRegras, ...labels };
  return [
    { id: "length", label: nomes.length(minLength), test: s => countCharacters(s) >= minLength, remaining: s => Math.max(0, minLength - countCharacters(s)) },
    { id: "case", label: nomes.case, test: s => /\p{Lu}/u.test(s) && /\p{Ll}/u.test(s) },
    { id: "number", label: nomes.number, test: s => /\p{N}/u.test(s) },
    // Letra acentuada não é símbolo, e espaço também não.
    { id: "symbol", label: nomes.symbol, test: s => /[^\p{L}\p{M}\p{N}\s]/u.test(s) },
  ];
}
export const defaultPasswordRules: PasswordRule[] = createPasswordRules();

export interface EstimateStrengthOptions { shortLength?: number; levels?: Partial<PasswordStrengthLevels>; countCharacters?: (password: string) => number }

/** A parte das regras cumpridas, de 1 a 4. Curta demais fica em 1, mesmo cumprindo as outras. */
export function estimateStrength(password: string, rules: PasswordRule[] = defaultPasswordRules, { shortLength = 8, levels, countCharacters = countCodePoints }: EstimateStrengthOptions = {}): PasswordStrengthResult {
  const nomes = { ...defaultPasswordStrengthMessages.levels, ...levels };
  if (!password) return { level: 0, label: "", met: [] };
  const met = rules.filter(r => r.test(password)).map(r => r.id);
  if (countCharacters(password) < shortLength) return { level: 1, label: nomes.tooShort, met, short: true };
  const level = Math.max(1, rules.length ? Math.floor(met.length / rules.length * 4) : 4) as 1 | 2 | 3 | 4;
  return { level, label: [nomes.weak, nomes.fair, nomes.good, nomes.strong][level - 1]!, met };
}

export const PasswordStrength = forwardRef<HTMLInputElement, PasswordStrengthProps>(function PasswordStrength({ label, value, defaultValue = "", onValueChange, rules = defaultPasswordRules, error, revealed, onRevealedChange, messages, shortLength, countCharacters, id, className, onChange, "aria-describedby": describedBy, ...props }, ref) {
  const auto = useId(), meu = id ?? auto, t = { ...defaultPasswordStrengthMessages, ...messages, levels: { ...defaultPasswordStrengthMessages.levels, ...messages?.levels } };
  const medir = (s: string) => estimateStrength(s, rules, { shortLength, levels: t.levels, countCharacters });
  const [senha, mudar] = useValor(value, defaultValue, (s: string) => onValueChange?.(s, medir(s))), [visivel, mostrar] = useValor(revealed, false, onRevealedChange);
  const [tocada, setTocada] = useState(false), forca = medir(senha);
  return (
    <Casca id={meu} label={label} error={error} required={props.required}>
      <div className={campo.grupo} data-disabled={props.disabled || undefined}>
        <input
          autoComplete="new-password" autoCapitalize="off" autoCorrect="off" spellCheck={false} {...props} ref={ref} id={meu} className={juntar(campo.input, className)} type={visivel ? "text" : "password"} value={senha}
          aria-invalid={error ? true : props["aria-invalid"]} aria-describedby={descrito(meu, { error }, juntar(describedBy, `${meu}-rules`))} onChange={event => { onChange?.(event); setTocada(true); mudar(event.target.value); }}
        />
        <Olho visivel={visivel} aoMudar={mostrar} rotulo={visivel ? t.hidePassword ?? defaultPasswordStrengthMessages.hidePassword! : t.showPassword} disabled={props.disabled} />
      </div>
      <div className={styles.medida} data-level={forca.level}>
        <div className={styles.barras} role="meter" aria-label={t.meterLabel} aria-valuemin={0} aria-valuemax={4} aria-valuenow={forca.level} aria-valuetext={forca.label || t.noPassword}>
          {[1, 2, 3, 4].map(n => <span key={n} className={styles.parte} data-cheia={n <= forca.level || undefined} style={{ "--_i": n - 1 } as CSSProperties} />)}
        </div>
        <span className={styles.palavra} aria-hidden="true">{forca.label}</span>
      </div>
      <ul id={`${meu}-rules`} className={styles.regras} aria-label={t.rulesLabel}>
        {rules.map(regra => {
          const cumprida = forca.met.includes(regra.id), falta = senha && !cumprida ? regra.remaining?.(senha) : 0;
          return (
            <li key={regra.id} className={styles.regra} data-met={cumprida || undefined}>
              <span className={styles.sinal} aria-hidden="true"><Check strokeWidth={3.5} /></span>
              <span className={styles.nome}>{regra.label}<span className={leitor.srOnly}>{cumprida ? t.ruleMet : t.ruleNotMet}</span></span>
              {falta ? <span className={styles.falta} aria-hidden="true">{[t.remainingPrefix, falta, t.remainingSuffix].filter(Boolean).join(" ")}</span> : null}
            </li>
          );
        })}
      </ul>
      {/* Só depois de digitar: ao abrir a página, ninguém perguntou. */}
      <span className={leitor.srOnly} role="status">{tocada && senha ? t.summary({ label: forca.label, met: forca.met.length, total: rules.length }) : ""}</span>
    </Casca>
  );
});

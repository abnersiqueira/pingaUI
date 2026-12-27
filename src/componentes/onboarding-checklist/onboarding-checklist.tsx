"use client";

import { Check, ChevronDown } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import { Vao } from "../../pecas/Vao";
import { ActionButton } from "../action-button/ActionButton";
import { Button } from "../button/Button";
import { Checkbox } from "../checkbox/checkbox";
import styles from "./onboarding-checklist.module.css";

export interface OnboardingStep {
  id: string;
  title: string;
  description?: string;
  actionLabel?: string;
  /** Terminou sem erro, a etapa fica pronta. */
  onAction?: () => void | Promise<void>;
}
export interface OnboardingChecklistProps {
  title: string;
  /** Toma o lugar do título quando tudo está pronto. */
  doneTitle?: string;
  steps: OnboardingStep[];
  defaultCompleted?: string[];
  onCompletedChange?: (completed: string[]) => void;
  /** Começa recolhida, só com o progresso. */
  defaultHidden?: boolean;
  onHiddenChange?: (hidden: boolean) => void;
  className?: string;
}

export function OnboardingChecklist({ title, doneTitle = "Tudo pronto", steps, defaultCompleted = [], onCompletedChange, defaultHidden = false, onHiddenChange, className }: OnboardingChecklistProps) {
  const id = useId(), lista = useRef<HTMLDivElement>(null), seguinte = useRef<HTMLElement>(null), feitasAgora = useRef(defaultCompleted);
  const [feitas, setFeitas] = useState(defaultCompleted), [oculta, setOculta] = useState(defaultHidden), [verFeitas, setVerFeitas] = useState(false), [fala, setFala] = useState("");
  // `undefined`: a primeira que falta. `null`: a pessoa fechou todas.
  const [escolhida, setEscolhida] = useState<string | null>();
  const pronta = (s: OnboardingStep) => feitas.includes(s.id), prontas = steps.filter(pronta).length, tudo = steps.length > 0 && prontas === steps.length;
  const atual = steps.find(s => s.id === escolhida && !pronta(s)) ?? (escolhida === null ? undefined : steps.find(s => !pronta(s)));
  // A etapa pronta sai da lista com o botão que estava em foco.
  useGuardarFoco(lista, seguinte);

  const marcar = (passo: OnboardingStep, sim: boolean) => {
    const novas = sim ? [...feitasAgora.current.filter(f => f !== passo.id), passo.id] : feitasAgora.current.filter(f => f !== passo.id), quantas = steps.filter(s => novas.includes(s.id)).length;
    feitasAgora.current = novas;
    setFeitas(novas);
    setEscolhida(undefined);
    setFala(sim ? (quantas === steps.length ? `Todas as ${steps.length} etapas concluídas.` : `${passo.title}: concluída. ${quantas} de ${steps.length} prontas.`) : `${passo.title}: a fazer.`);
    onCompletedChange?.(novas);
  };
  const caixa = (s: OnboardingStep) => <Checkbox aria-labelledby={`${id}-${s.id}`} checked={pronta(s)} onCheckedChange={sim => marcar(s, sim === true)} />;
  const seta = <ChevronDown {...traco} size={16} className={styles.seta} />;
  return (
    <section aria-labelledby={`${id}-titulo`} className={juntar(styles.raiz, className)}>
      <header className={styles.topo}>
        <span role="progressbar" aria-label="Progresso da configuração" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={prontas} aria-valuetext={`${prontas} de ${steps.length} etapas concluídas`} className={styles.anel} data-tudo={tudo || undefined}>
          <svg viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="17" /><circle cx="19" cy="19" r="17" pathLength={1} style={{ strokeDashoffset: 1 - (steps.length ? prontas / steps.length : 0) }} /></svg>
          <Check {...traco} size={18} strokeWidth={2.25} />
        </span>
        <div className={styles.titulo}><h3 id={`${id}-titulo`}><Troca chave={String(tudo)} seco>{tudo ? doneTitle : title}</Troca></h3><p>{prontas} de {steps.length} concluídas</p></div>
        <Button variant="ghost" size="sm" aria-expanded={!oculta} aria-controls={oculta ? undefined : `${id}-corpo`} onClick={() => { setOculta(!oculta); onHiddenChange?.(!oculta); }}>{oculta ? "Mostrar" : "Ocultar"}<span className={leitor.srOnly}> lista</span>{seta}</Button>
      </header>
      <Vao open={!oculta}>
        <div ref={lista} id={`${id}-corpo`} className={styles.corpo}>
          <ul aria-label="Etapas a fazer">
            {steps.map(s => {
              const aberta = s === atual, tem = !!(s.description || s.actionLabel), nome = <span id={`${id}-${s.id}`}>{s.title}</span>;
              return (
                <li key={s.id}>
                  <Vao open={!pronta(s)}>
                    <div className={styles.passo} data-atual={aberta || undefined}>
                      {caixa(s)}
                      <div className={styles.dentro}>
                        {tem ? <button ref={no => { if (aberta && no) seguinte.current = no; }} type="button" className={styles.nome} aria-expanded={aberta} aria-controls={aberta ? `${id}-${s.id}-detalhe` : undefined} onClick={() => setEscolhida(aberta ? null : s.id)}>{nome}</button> : <span className={styles.nome}>{nome}</span>}
                        {tem ? (
                          <Vao open={aberta}>
                            <div id={`${id}-${s.id}-detalhe`} role="region" aria-labelledby={`${id}-${s.id}`} className={styles.detalhe}>
                              {s.description ? <p>{s.description}</p> : null}
                              {s.actionLabel ? <ActionButton size="sm" failureMessage="Não funcionou. Tente de novo." onAction={async () => { await s.onAction?.(); marcar(s, true); }}>{s.actionLabel}</ActionButton> : null}
                            </div>
                          </Vao>
                        ) : null}
                      </div>
                    </div>
                  </Vao>
                </li>
              );
            })}
          </ul>
          <Vao open={prontas > 0}>
            <button ref={no => { if (tudo && no) seguinte.current = no; }} type="button" className={styles.grupo} aria-expanded={verFeitas} aria-controls={verFeitas ? `${id}-feitas` : undefined} onClick={() => setVerFeitas(!verFeitas)}>{prontas === 1 ? "1 concluída" : `${prontas} concluídas`}{seta}</button>
            <Vao open={verFeitas}>
              <ul id={`${id}-feitas`} aria-label="Etapas concluídas">{steps.filter(pronta).map(s => <li key={s.id} className={styles.passo} data-pronta="">{caixa(s)}<span className={styles.nome}><s id={`${id}-${s.id}`}>{s.title}</s></span></li>)}</ul>
            </Vao>
          </Vao>
        </div>
      </Vao>
      <span role="status" className={leitor.srOnly}>{fala}</span>
    </section>
  );
}

export default OnboardingChecklist;

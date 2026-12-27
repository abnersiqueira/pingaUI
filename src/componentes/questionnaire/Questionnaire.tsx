"use client";

import { forwardRef, useId, useRef, useState, type FormEvent, type FormHTMLAttributes, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Moldura } from "../../pecas/Moldura";
import { Button } from "../button/Button";
import { Checkbox } from "../checkbox/checkbox";
import { RadioGroup } from "../radio-group/radio-group";
import { Textarea } from "../textarea/textarea";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./questionnaire.module.css";

export type QuestionnaireAnswers = Record<string, string | string[]>;
export interface QuestionOption { value: string; label: string; description?: string }

interface Base<Resposta> {
  id: string;
  title: string;
  description?: ReactNode;
  /** `false` deixa seguir sem responder. */
  required?: boolean;
  /** Para onde ir: um id leva à pergunta, `null` termina, e sem retorno segue a ordem. Roda a cada resposta: só calcule. */
  next?: (answer: Resposta, answers: QuestionnaireAnswers) => string | null | undefined;
}
export type Question =
  | (Base<string> & { type: "single"; options: QuestionOption[] })
  | (Base<string[]> & { type: "multiple"; options: QuestionOption[] })
  | (Base<string> & { type: "text"; placeholder?: string });

export interface QuestionnaireLabels {
  /** `total` só existe quando nenhuma pergunta desvia o caminho. */
  progress: (current: number, total?: number) => string;
  back: string;
  next: string;
  submit: string;
  required: string;
  failed: string;
}
const textos: QuestionnaireLabels = {
  progress: (atual, total) => total ? `Pergunta ${atual} de ${total}` : `Pergunta ${atual}`,
  back: "Voltar", next: "Continuar", submit: "Enviar",
  required: "Responda para continuar.",
  failed: "Não foi possível enviar. Suas respostas continuam aqui: tente de novo.",
};

export interface QuestionnaireProps extends Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit" | "children"> {
  questions: Question[];
  /** Recebe só as respostas do caminho seguido. Se devolver uma promessa que falha, a pessoa pode tentar de novo. */
  onComplete: (answers: QuestionnaireAnswers) => void | Promise<void>;
  defaultAnswers?: QuestionnaireAnswers;
  /** No lugar das perguntas, depois do envio. */
  doneMessage?: ReactNode;
  labels?: Partial<QuestionnaireLabels>;
}

const vazia = (r: string | string[] | undefined) => typeof r === "string" ? !r.trim() : !r?.length;

export const Questionnaire = forwardRef<HTMLFormElement, QuestionnaireProps>(function Questionnaire(
  { questions, onComplete, defaultAnswers, doneMessage = "Respostas enviadas. Obrigado!", labels, className, ...props }, ref,
) {
  const t = { ...textos, ...labels }, id = useId();
  const [respostas, setRespostas] = useState<QuestionnaireAnswers>(defaultAnswers ?? {});
  const [caminho, setCaminho] = useState(() => questions.slice(0, 1).map(q => q.id));
  const [volta, setVolta] = useState(false);
  const [erro, setErro] = useState("");
  const [envio, setEnvio] = useState<"" | "enviando" | "enviado">("");
  // O estado só vale no próximo desenho; um segundo Enter pode chegar antes.
  const enviando = useRef(false);
  const corpo = useRef<HTMLDivElement>(null), titulo = useRef<HTMLHeadingElement>(null), fim = useRef<HTMLDivElement>(null);

  const atual = questions.find(q => q.id === caminho.at(-1));
  const chegou = useRef(atual?.id);
  useIsoLayoutEffect(() => {
    if (chegou.current === atual?.id) return;
    chegou.current = atual?.id;
    titulo.current?.focus();
  }, [atual?.id]);
  useIsoLayoutEffect(() => { if (envio === "enviado") fim.current?.focus(); }, [envio]);

  if (envio === "enviado") return <div ref={fim} tabIndex={-1} role="status" className={[styles.questionario, styles.fim, className].filter(Boolean).join(" ")}>{doneMessage}</div>;
  if (!atual) return null;

  const resposta = respostas[atual.id];
  const seguinte = (): string | null => {
    const desvio = atual.type === "multiple" ? atual.next?.((resposta as string[] | undefined) ?? [], respostas) : atual.next?.((resposta as string | undefined) ?? "", respostas);
    if (desvio !== undefined) return desvio;
    return questions[questions.indexOf(atual) + 1]?.id ?? null;
  };
  const proxima = seguinte();

  const responder = (nova: string | string[]) => {
    if (enviando.current) return;
    setRespostas(r => ({ ...r, [atual.id]: nova }));
    setErro("");
  };
  const enviar = async () => {
    enviando.current = true;
    setEnvio("enviando"); setErro("");
    try {
      await onComplete(Object.fromEntries(caminho.filter(q => !vazia(respostas[q])).map(q => [q, respostas[q]!])));
      setEnvio("enviado");
    } catch {
      setEnvio(""); setErro(t.failed);
    } finally { enviando.current = false; }
  };
  const avancar = (e: FormEvent) => {
    e.preventDefault();
    if (enviando.current) return;
    if (atual.required !== false && vazia(resposta)) {
      setErro(t.required);
      corpo.current?.querySelector<HTMLElement>("input, textarea, [role=checkbox]")?.focus();
      return;
    }
    if (proxima === null) { void enviar(); return; }
    if (!questions.some(q => q.id === proxima)) throw new Error(`Questionnaire: "${atual.id}" leva a "${proxima}", que não existe.`);
    setVolta(false); setErro("");
    // Já passou por ela: volta àquele ponto, em vez de repetir a pergunta no caminho.
    setCaminho(c => c.includes(proxima) ? c.slice(0, c.indexOf(proxima) + 1) : [...c, proxima]);
  };
  const voltar = () => { if (enviando.current) return; setVolta(true); setErro(""); setCaminho(c => c.slice(0, -1)); };

  const marcadas = Array.isArray(resposta) ? resposta : [], texto = typeof resposta === "string" ? resposta : "";
  return (
    <form ref={ref} noValidate className={[styles.questionario, className].filter(Boolean).join(" ")} aria-busy={envio === "enviando" || undefined} {...props} onSubmit={avancar}>
      <Moldura node={corpo} texto={atual.id} eixo="height">
        <div ref={corpo} className={styles.corpo}>
          <div key={atual.id} className={styles.pergunta} data-back={volta || undefined}>
            <p id={`${id}-progresso`} className={styles.progresso}>{t.progress(caminho.length, questions.some(q => q.next) ? undefined : questions.length)}</p>
            <h3 ref={titulo} tabIndex={-1} className={styles.titulo} aria-describedby={`${id}-progresso`}>{atual.title}</h3>
            {atual.description ? <div className={styles.descricao}>{atual.description}</div> : null}
            {atual.type === "single" ? (
              <div className={styles.unica}><RadioGroup label={atual.title} options={atual.options} value={texto} onValueChange={responder} name={`${id}-${atual.id}`} /></div>
            ) : atual.type === "multiple" ? (
              <fieldset className={styles.varias}>
                <legend className={leitor.srOnly}>{atual.title}</legend>
                {atual.options.map(o => (
                  <Checkbox key={o.value} label={o.label} description={o.description} checked={marcadas.includes(o.value)}
                    // Na ordem das opções, e não na ordem dos cliques.
                    onCheckedChange={marcar => responder(atual.options.map(x => x.value).filter(v => v === o.value ? marcar === true : marcadas.includes(v)))} />
                ))}
              </fieldset>
            ) : (
              <div className={styles.livre}><Textarea label={atual.title} placeholder={atual.placeholder} rows={3} value={texto} aria-invalid={erro === t.required || undefined} onChange={e => responder(e.target.value)} /></div>
            )}
          </div>
        </div>
      </Moldura>
      <div role="alert" className={styles.erro}>{erro}</div>
      <div className={styles.acoes}>
        {caminho.length > 1 ? <Button type="button" variant="ghost" onClick={voltar}>{t.back}</Button> : null}
        <Button type="submit" loading={envio === "enviando"}>{proxima === null ? t.submit : t.next}</Button>
      </div>
    </form>
  );
});

import { TaskActivity, useSidebar, type TaskActivityLabels, type TaskActivityStatus, type TaskActivityItem } from "pingaui";
import { useEffect } from "react";
import { esquecerEnvio, reabrir, sair, useServidor, type Envio } from "./servidor";
import s from "./tela.module.css";

const situacoes: Record<Envio["situacao"], TaskActivityStatus> = { espera: "queued", saindo: "running", falhou: "failed", feito: "done" };
const textos: Partial<TaskActivityLabels> = { title: "Ações aprovadas", queued: "Aprovada", running: "Saindo", done: "Feita", failed: "Não saiu", cancel: "Desfazer" };

/**
 * O que foi aprovado em uma conversa que não está mais à vista: ainda dá para desfazer, e uma falha não passa em branco.
 * Na conversa aberta, quem diz isso é o próprio pedido.
 */
export function Atividade({ conversa, decidindo }: { conversa: string | null; decidindo: boolean }) {
  const envios = useServidor(e => e.envios), { mobile } = useSidebar();
  const aVista = (e: Envio) => (decidindo ? mobile || e.situacao !== "falhou" : e.conversa === conversa);
  const tarefas = envios.filter(e => !aVista(e)).map((e): TaskActivityItem => ({ id: e.mensagem, title: e.titulo, detail: e.situacao === "falhou" ? "o outro sistema não respondeu" : e.empresa, status: situacoes[e.situacao], canCancel: e.situacao === "espera" }));
  useEffect(() => { for (const e of envios) if (e.situacao === "feito" && aVista(e)) esquecerEnvio(e.mensagem); });
  const de = (id: string) => envios.find(e => e.mensagem === id)!;
  return <TaskActivity className={s.atividade} placement="bottom-start" tasks={tarefas} labels={textos} onCancel={id => { void reabrir(de(id).conversa, id); }} onRetry={id => { void sair(de(id).conversa, id); }} onDismiss={esquecerEnvio} />;
}

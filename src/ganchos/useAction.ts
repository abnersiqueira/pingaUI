import { useCallback, useEffect, useRef, useState } from "react";
import { actionReducer, type ActionEvent, type ActionState, type ActionStatus } from "../estados/acao";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";

// Relógio que nunca volta: o do sistema pode ser acertado no meio de uma ação.
const agora = () => performance.now();
const SHOW_AFTER = 150;
const MIN_VISIBLE = 400;
/** Com o sucesso permanente (resetAfterMs 0), repetições dentro deste intervalo são ignoradas. */
const REPEAT_GUARD = 500;

export interface UseActionOptions {
  onAction: (context: { signal: AbortSignal }) => void | Promise<void>;
  /** Cancelamento vindo de fora. Um AbortController só serve para um cancelamento. */
  signal?: AbortSignal;
  /** 0 mantém o sucesso até a próxima ação. */
  resetAfterMs?: number;
  onError?: (error: unknown) => void;
}

export interface UseActionResult {
  status: ActionStatus;
  error: unknown;
  /** Indicador de carregamento visível. */
  busy: boolean;
  run(): void;
  cancel(): void;
  reset(): void;
}

export function useAction(options: UseActionOptions): UseActionResult {
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [busy, setBusy] = useState(false);
  // O estado vive também num ref para barrar um segundo run() antes do próximo render.
  const current = useRef(state);
  const latest = useRef(options);
  const controller = useRef<AbortController | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const shownAt = useRef<number | null>(null);
  // Falso ao desmontar e também quando um <Activity> oculta a tela, que depois volta com o mesmo estado.
  const mounted = useRef(true);
  // Resposta que já chegou e só espera o tempo mínimo do indicador.
  const finishing = useRef<(() => void) | null>(null);
  const succeededAt = useRef(-REPEAT_GUARD);
  useIsoLayoutEffect(() => { latest.current = options; });

  const send = useCallback((event: ActionEvent) => {
    current.current = actionReducer(current.current, event);
    setState(current.current);
  }, []);
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  }, []);
  const hideBusy = useCallback(() => { shownAt.current = null; setBusy(false); }, []);
  const showBusyLater = useCallback(() => later(() => { shownAt.current = agora(); setBusy(true); }, SHOW_AFTER), [later]);
  const resetLater = useCallback(() => {
    const after = latest.current.resetAfterMs ?? 2400;
    if (after > 0) later(() => send({ type: "reset" }), after);
  }, [later, send]);

  const cancel = useCallback(() => {
    if (current.current.status !== "pending") return;
    // A ação já terminou: mostrar "parado" convidaria a repetir o envio.
    if (finishing.current) { finishing.current(); return; }
    controller.current?.abort();
    controller.current = null;
    clearTimers();
    hideBusy();
    send({ type: "cancel" });
  }, [clearTimers, hideBusy, send]);

  const reset = useCallback(() => {
    if (current.current.status === "pending") return;
    clearTimers();
    send({ type: "reset" });
  }, [clearTimers, send]);

  const run = useCallback(() => {
    if (current.current.status === "pending" || latest.current.signal?.aborted) return;
    if (current.current.status === "success") {
      if (latest.current.resetAfterMs !== 0 || agora() - succeededAt.current < REPEAT_GUARD) return;
      send({ type: "reset" });
    }
    clearTimers();
    hideBusy();
    const own = new AbortController();
    controller.current = own;
    send({ type: "start" });
    showBusyLater();
    // Ligado ao envio, não ao componente: continua valendo se o botão sair da tela.
    const external = latest.current.signal;
    const abort = () => { if (controller.current === own) cancel(); else own.abort(); };
    external?.addEventListener("abort", abort);

    const settle = (event: ActionEvent) => {
      // Cancelado: só se descarta a atualização visual.
      if (controller.current !== own) return;
      const finish = () => {
        finishing.current = null;
        clearTimers();
        hideBusy();
        send(event);
        if (event.type !== "resolve") return;
        succeededAt.current = agora();
        if (mounted.current) resetLater();
      };
      clearTimers();
      const remaining = shownAt.current === null ? 0 : shownAt.current + MIN_VISIBLE - agora();
      if (remaining > 0 && mounted.current) { finishing.current = finish; later(finish, remaining); } else finish();
    };

    void (async () => {
      try {
        await latest.current.onAction({ signal: own.signal });
        settle({ type: "resolve" });
      } catch (error) {
        if (own.signal.aborted) return;
        settle({ type: "reject", error });
        latest.current.onError?.(error);
      } finally {
        external?.removeEventListener("abort", abort);
      }
    })();
  }, [cancel, clearTimers, hideBusy, later, resetLater, send, showBusyLater]);

  const { signal } = options;
  useEffect(() => {
    if (signal?.aborted) cancel();
    signal?.addEventListener("abort", cancel);
    return () => signal?.removeEventListener("abort", cancel);
  }, [signal, cancel]);

  useEffect(() => {
    mounted.current = true;
    // De volta de um <Activity> oculto: religa os temporizadores que a limpeza apagou.
    if (current.current.status === "success") resetLater();
    if (current.current.status === "pending" && shownAt.current === null) showBusyLater();
    return () => { mounted.current = false; clearTimers(); finishing.current?.(); };
  }, [clearTimers, resetLater, showBusyLater]);

  return { status: state.status, error: state.error, busy, run, cancel, reset };
}

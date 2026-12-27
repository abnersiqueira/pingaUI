import type { Page } from "@playwright/test";

const LENTIDAO = 10_000;
const ritmo = { "instant": 80, "exit": 120, "fast": 140, "enter": 180, "spring": 240, "spring-slow": 360 };

/** Tudo 10.000 vezes mais lento: o teste escolhe o instante, e o relógio da máquina quase não anda, mesmo carregada. */
export const lento = (page: Page, menos: (keyof typeof ritmo)[] = []) => page.addStyleTag({
  content: `:root{${Object.entries(ritmo).filter(([nome]) => !menos.includes(nome as keyof typeof ritmo)).map(([nome, ms]) => `--g-${nome}:${ms * LENTIDAO}ms!important`).join(";")}}`,
});

/** Leva todas as animações ao instante dado, em ms do ritmo normal.
 * Pelo startTime: no Firefox, mexer no currentTime de uma transição e depois invertê-la dá um salto que não existe. */
export const instante = (page: Page, ms: number) => page.evaluate(([ms, vezes]) => {
  for (const a of document.getAnimations()) if (a.effect!.getComputedTiming().iterations !== Infinity) a.startTime = Number(document.timeline.currentTime) - ms! * vezes!;
}, [ms, LENTIDAO]);

export const terminar = (page: Page) => page.evaluate(async () => {
  const finitas = document.getAnimations().filter(a => a.effect!.getComputedTiming().iterations !== Infinity);
  // O WebKit perde o fim de uma animação encerrada antes de começar.
  await Promise.all(finitas.map(a => a.ready.catch(() => {})));
  for (const a of finitas) if (a.playState !== "idle") a.finish();
});

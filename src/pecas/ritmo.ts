const curvas = { "--g-fast": "--g-ease-standard", "--g-exit": "--g-ease-standard", "--g-enter": "--g-ease", "--g-spring": "--g-ease-spring", "--g-spring-slow": "--g-ease-spring" } as const;

/** Duração em ms e curva de uma variável do tema, para as animações feitas em JS. Sem o CSS, a duração é NaN. */
export function ritmo(node: Element, variavel: keyof typeof curvas) {
  const estilo = getComputedStyle(node), valor = estilo.getPropertyValue(variavel).trim();
  return { duration: parseFloat(valor) * (valor.endsWith("ms") ? 1 : 1000), easing: estilo.getPropertyValue(curvas[variavel]) };
}

/** Chama `fim` quando as animações do próprio elemento terminam; sem nenhuma, na hora. Devolve como desistir. */
export function aoParar(node: Element | null, fim: () => void) {
  const animacoes = node?.getAnimations?.() ?? [];
  if (!animacoes.length) { fim(); return; }
  let vale = true;
  void Promise.allSettled(animacoes.map(a => a.finished)).then(() => { if (vale) fim(); });
  return () => { vale = false; };
}

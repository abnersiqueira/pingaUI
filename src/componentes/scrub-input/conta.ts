/** Lê e resolve o que foi escrito no campo: "320", "12,5 px", "(2+3)*2". `null` se não é uma conta. */
export function evaluateScrubExpression(text: string, units: readonly string[]): { value: number; unit?: string } | null {
  let conta = text.trim().toLowerCase();
  const unit = [...units].sort((a, b) => b.length - a.length).find(u => u && conta.endsWith(u.toLowerCase()));
  if (unit) conta = conta.slice(0, -unit.length);
  const pedacos = conta.replace(/,/g, ".").match(/\d+\.?\d*|\.\d+|[^\s]/g);
  if (!pedacos) return null;
  let i = 0;
  // Uma função por nível: soma, multiplicação, número. Qualquer coisa fora do lugar vira NaN, que passa adiante.
  const numero = (): number => {
    const p = pedacos[i++];
    if (p === "-") return -numero();
    if (p === "+") return numero();
    if (p === "(") { const v = soma(); return pedacos[i++] === ")" ? v : NaN; }
    return p !== undefined && /^[\d.]+$/.test(p) ? Number(p) : NaN;
  };
  const produto = (): number => { let v = numero(); while (/^[*/×÷]$/.test(pedacos[i] ?? "")) { const divide = /[/÷]/.test(pedacos[i++]!), outro = numero(); v = divide ? v / outro : v * outro; } return v; };
  const soma = (): number => { let v = produto(); while (/^[+-]$/.test(pedacos[i] ?? "")) { const menos = pedacos[i++] === "-", outro = produto(); v = menos ? v - outro : v + outro; } return v; };
  const value = soma();
  return i === pedacos.length && Number.isFinite(value) ? { value, ...(unit && { unit }) } : null;
}

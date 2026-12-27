import { ritmo } from "../../pecas/ritmo";

export type ToastTone = "info" | "success" | "warning" | "danger" | "loading";
export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  action?: { label: string; onAction: () => void };
  durationMs?: number;
}
/** `vez` muda a cada update: diz que o aviso trocou e qual é o mais antigo. */
export interface ToastItem extends ToastOptions { id: string; open: boolean; vez: number }

// Lista fora do React: toast() funciona de qualquer lugar, mesmo antes do Toaster montar.
const COMUNS = 3;
const PASSO = 100;
const vazia: ToastItem[] = [];
let items: ToastItem[] = vazia;
let count = 0;
const listeners = new Set<() => void>();
const emit = (next: ToastItem[]) => { items = next; listeners.forEach(listener => listener()); };

// No servidor não há quem veja o aviso, e a lista passaria de um pedido para outro.
const semTela = () => typeof document === "undefined";
const temMouse = () => window.matchMedia?.("(hover: hover)").matches ?? true;

/** Relógio dos avisos que somem: anda só com um Toaster na tela, e para enquanto a pessoa lê, usa os avisos ou está em outra janela. */
const restam = new Map<string, number>();
let relogio: ReturnType<typeof setInterval> | undefined;
/** Fechar com o mouse deixa o foco na lista, sem anel; isso não conta como uso. Nem o mouse no vão entre os avisos. */
export const emUso = (node: Element) => (temMouse() && node.matches("li:hover, :has(li:hover)")) || node.matches(":focus-visible, :has(:focus-visible)");
function andar() {
  // Dentro de um iframe, o foco pode estar na página de fora com o aviso à vista.
  const fora = window === window.parent ? !document.hasFocus() : document.hidden;
  if (fora || [...document.querySelectorAll("[data-toast-list]")].some(emUso)) return;
  for (const [id, resta] of restam) if (resta > PASSO) restam.set(id, resta - PASSO); else dismiss(id);
}
function acertarRelogio() {
  if (restam.size && listeners.size) relogio ??= setInterval(andar, PASSO);
  else { clearInterval(relogio); relogio = undefined; }
}

export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    acertarRelogio();
    return () => { listeners.delete(listener); acertarRelogio(); };
  },
  get: () => items,
  getServer: () => vazia,
};

/** Fechados durante a espera: o progresso não os traz de volta, só o resultado. */
const dispensados = new Set<string>();
function dismiss(id?: string) {
  const saindo: ToastItem[] = [];
  const next = items.map(item => {
    if (!item.open || (id !== undefined && item.id !== id)) return item;
    const fechado = { ...item, open: false };
    saindo.push(fechado);
    restam.delete(item.id);
    if (item.tone === "loading") dispensados.add(item.id);
    return fechado;
  });
  acertarRelogio();
  if (!saindo.length) return;
  emit(next);
  // Mais que a saída mais longa. Pelo próprio objeto: um update no meio cria outro, que fica.
  setTimeout(() => emit(items.filter(item => !saindo.includes(item))), 2.5 * ritmo(document.documentElement, "--g-exit").duration || 300);
}

const fica = (o: ToastOptions) => o.tone === "danger" || o.tone === "loading" || o.durationMs === 0;
const usado = (id: string) => [...document.querySelectorAll(`[data-toast-id="${id}"]`)].some(node => emUso(node) || node.matches(":focus-within"));

let agindo: string | undefined;
/** Roda a ação de um aviso. Ele vai fechar em seguida e, enquanto isso, não conta entre os 3: um aviso criado pela ação tiraria um vizinho. */
export function agir({ id, action }: ToastItem) { agindo = id; try { action!.onAction(); } finally { agindo = undefined; } }

/** Põe ou troca um aviso. Se passar de 3 comuns, o mais antigo sem ação dá lugar; sem nenhum assim, o mais antigo. Nunca o novo nem o que está em uso. */
function mostrar(next: ToastItem[], novo: ToastItem) {
  if (fica(novo) || (novo.action && novo.durationMs === undefined)) restam.delete(novo.id);
  else restam.set(novo.id, novo.durationMs ?? 5000);
  acertarRelogio();
  emit(next);
  const comuns = next.filter(item => item.open && !fica(item) && (item === novo || item.id !== agindo)).sort((a, b) => a.vez - b.vez);
  const livres = comuns.length > COMUNS ? comuns.filter(item => item !== novo && !usado(item.id)) : [];
  [...livres.filter(item => !item.action), ...livres.filter(item => item.action)].slice(0, Math.max(0, comuns.length - COMUNS)).forEach(item => dismiss(item.id));
}

export const toast = Object.assign(
  (options: ToastOptions): string => {
    const id = `toast-${++count}`;
    if (semTela()) return id;
    const novo = { ...options, id, open: true, vez: count };
    mostrar([...items, novo], novo);
    return id;
  },
  {
    dismiss,
    /** Troca todas as opções do aviso, no lugar, e recomeça o tempo. Se ele já fechou, aparece de novo, a não ser que ainda seja `loading`. */
    update(id: string, options: ToastOptions) {
      if (semTela() || (options.tone === "loading" && dispensados.has(id))) return;
      dispensados.delete(id);
      const antes = items.find(item => item.id === id);
      const novo = { ...options, id, open: true, vez: ++count };
      mostrar(antes ? items.map(item => (item === antes ? novo : item)) : [...items, novo], novo);
    },
  },
);

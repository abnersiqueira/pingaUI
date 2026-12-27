import { Hash, LayoutGrid, Package, Palette, Waves, type LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import { base } from "./base";
import { adiantarDemos, componentes, porGrupo, type Categoria } from "./catalogo";
import { NaoEncontrada } from "./paginas";

export interface Pagina { titulo: string; Corpo: ComponentType }
interface Rota { titulo: string; carregar: () => Promise<ComponentType> }

export const guias: (Rota & { path: string; Icone: LucideIcon })[] = [
  { path: `${base}/`, titulo: "Componentes", Icone: LayoutGrid, carregar: lerInicio },
  { path: `${base}/instalacao`, titulo: "Instalação", Icone: Package, carregar: async () => (await import("./PaginaInstalacao")).carregarInstalacao() },
  { path: `${base}/tema`, titulo: "Tema", Icone: Palette, carregar: async () => (await import("./PaginaTema")).PaginaTema },
  { path: `${base}/movimento`, titulo: "Movimento", Icone: Waves, carregar: async () => (await import("./PaginaMovimento")).PaginaMovimento },
  { path: `${base}/formatos`, titulo: "Formatos", Icone: Hash, carregar: async () => (await import("./PaginaFormatos")).PaginaFormatos },
];

/** Início e categorias vêm no mesmo arquivo: com um lido, os outros abrem na hora. */
let deCategoria: ((categoria: Categoria) => ComponentType) | undefined;
async function lerInicio() {
  const { Inicio, PaginaCategoria } = await import("./PaginaInicio");
  deCategoria = categoria => () => PaginaCategoria({ categoria });
  return Inicio;
}
const daCategoria = (path: string) => porGrupo(componentes).find(c => c.href === path);

function achar(path: string): Rota {
  const guia = guias.find(g => g.path === path), componente = componentes.find(c => c.href === path), categoria = daCategoria(path);
  if (guia) return guia;
  if (componente) return { titulo: componente.titulo, carregar: async () => (await import("./PaginaComponente")).carregarComponente(componente) };
  if (categoria) return { titulo: categoria.grupo, carregar: async () => { adiantarDemos(categoria.itens.flatMap(c => c.exemplos)); await lerInicio(); return deCategoria!(categoria); } };
  return { titulo: "Página não encontrada", carregar: async () => NaoEncontrada };
}

const prontas = new Map<string, Pagina>(), pedidas = new Map<string, Promise<Pagina>>();
/** A página, se já foi lida: a troca acontece no mesmo quadro, e o Voltar devolve a posição. */
export function pronta(path: string) {
  const categoria = deCategoria && !prontas.has(path) && daCategoria(path);
  if (categoria) { prontas.set(path, { titulo: categoria.grupo, Corpo: deCategoria!(categoria) }); adiantarDemos(categoria.itens.flatMap(c => c.exemplos)); }
  return prontas.get(path);
}
export function carregar(path: string) {
  let pedido = pedidas.get(path);
  if (!pedido) {
    const { titulo, carregar } = achar(path);
    pedido = carregar().then(Corpo => { const p = { titulo, Corpo }; if (!prontas.has(path)) prontas.set(path, p); return prontas.get(path)!; });
    // Uma falha não fica guardada: a próxima tentativa pede de novo.
    pedido.catch(() => pedidas.delete(path));
    pedidas.set(path, pedido);
  }
  return pedido;
}

import { name, repository } from "../../package.json";

/** A pasta em que o site foi publicado, sem a barra do fim: vazia na raiz do domínio. Todo endereço interno começa por ela. */
export const base = import.meta.env.BASE_URL.replace(/\/$/, "");
export const pacote = { nome: name, codigo: repository.url.replace(/^git\+|\.git$/g, "") };

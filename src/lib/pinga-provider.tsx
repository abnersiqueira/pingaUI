"use client";

import { createContext, forwardRef, useContext, useMemo, version, type AnchorHTMLAttributes, type ComponentType, type ImgHTMLAttributes, type ReactNode, type Ref } from "react";

/** O que o pingaUI passa a um link: o endereço e os atributos comuns de `<a>`. */
export interface PingaLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  ref?: Ref<HTMLAnchorElement>;
}
/** O que o pingaUI passa a uma imagem. Tudo aqui existe no `next/image`, que por isso serve sem adaptação. */
export interface PingaImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "width" | "height" | "loading" | "srcSet"> {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** Cobre a caixa em volta, que precisa de `position`. Dispensa largura e altura. */
  fill?: boolean;
  /** Para a imagem que já aparece ao abrir a página: baixa antes das outras. */
  priority?: boolean;
  loading?: "eager" | "lazy";
  /** O arquivo como está, sem passar pelo otimizador do framework. */
  unoptimized?: boolean;
  ref?: Ref<HTMLImageElement>;
}
export type PingaLinkComponent = ComponentType<PingaLinkProps>;
export type PingaImageComponent = ComponentType<PingaImageProps>;

/** O link de quando ninguém escolheu outro: um `<a>`. */
export const PingaAnchor = forwardRef<HTMLAnchorElement, Omit<PingaLinkProps, "ref">>((props, ref) => <a {...props} ref={ref} />);
PingaAnchor.displayName = "PingaAnchor";

// O React 18 só conhece o atributo em minúsculas, e avisa no console do outro.
const prioridade = Number.parseInt(version) >= 19 ? { fetchPriority: "high" as const } : { fetchpriority: "high" };
/** A imagem de quando ninguém escolheu outra: um `<img>` que entende `fill` e `priority`. */
export const PingaImg = forwardRef<HTMLImageElement, Omit<PingaImageProps, "ref">>(({ alt, fill, priority, loading = priority ? "eager" : "lazy", unoptimized: _, style, ...props }, ref) => (
  <img decoding="async" {...(priority ? prioridade : {})} {...props} ref={ref} alt={alt} loading={loading} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style} />
));
PingaImg.displayName = "PingaImg";

interface Escolhas { link: PingaLinkComponent; image: PingaImageComponent }
const Contexto = createContext<Escolhas>({ link: PingaAnchor as PingaLinkComponent, image: PingaImg as PingaImageComponent });

export interface PingaProviderProps {
  /** O link do framework, como o `next/link`. */
  link?: PingaLinkComponent;
  /** A imagem do framework, como o `next/image`. */
  image?: PingaImageComponent;
  children: ReactNode;
}
/** Diz com que link e com que imagem os componentes trabalham daqui para dentro. O que não for dito vem do provider de fora. */
export function PingaProvider({ link, image, children }: PingaProviderProps) {
  const fora = useContext(Contexto), escolhas = useMemo(() => ({ link: link ?? fora.link, image: image ?? fora.image }), [link, image, fora]);
  return <Contexto.Provider value={escolhas}>{children}</Contexto.Provider>;
}
export const usePingaLink = (): PingaLinkComponent => useContext(Contexto).link;
export const usePingaImage = (): PingaImageComponent => useContext(Contexto).image;

export const PingaLink = forwardRef<HTMLAnchorElement, Omit<PingaLinkProps, "ref">>((props, ref) => { const Link = usePingaLink(); return <Link {...props} ref={ref} />; });
PingaLink.displayName = "PingaLink";
export const PingaImage = forwardRef<HTMLImageElement, Omit<PingaImageProps, "ref">>((props, ref) => { const Image = usePingaImage(); return <Image {...props as PingaImageProps} ref={ref} />; });
PingaImage.displayName = "PingaImage";

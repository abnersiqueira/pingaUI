export type FileFamily = "document" | "sheet" | "slides" | "image" | "audio" | "video" | "archive" | "code" | "other";

const extensoes: Record<Exclude<FileFamily, "other">, string> = {
  document: "pdf doc docx odt rtf txt md pages epub",
  sheet: "xls xlsx xlsm ods csv tsv numbers ofx",
  slides: "ppt pptx pps ppsx odp key",
  image: "jpg jpeg png gif webp avif heic heif svg bmp tif tiff ico psd ai",
  audio: "mp3 wav ogg oga opus m4a aac flac amr wma",
  video: "mp4 mov avi mkv webm m4v 3gp wmv mpeg mpg",
  archive: "zip rar 7z tar gz tgz bz2 xz",
  code: "js jsx ts tsx json html css xml yml yaml sql py go java php rb sh c cpp cs swift kt",
};
const familias = new Map(Object.entries(extensoes).flatMap(([familia, lista]) => lista.split(" ").map(e => [e, familia as FileFamily])));

/** A extensão em minúsculas, sem ponto. Vazia quando o nome não tem uma: `.env`, "Contrato v1. final" e "Relatório 12.2026" não têm. */
export function fileExtension(name: string): string {
  const caminho = /^[a-z][a-z\d+.-]*:\/\//i.test(name) ? name.replace(/[?#].*$/s, "") : name;
  const arquivo = caminho.split(/[\\/]/).at(-1)!, ponto = arquivo.lastIndexOf(".");
  const extensao = ponto > 0 ? arquivo.slice(ponto + 1).toLowerCase() : "";
  return /^(?=.*[a-z])[a-z\d]{1,10}$/.test(extensao) ? extensao : "";
}

export const fileFamily = (name: string): FileFamily => familias.get(fileExtension(name)) ?? "other";

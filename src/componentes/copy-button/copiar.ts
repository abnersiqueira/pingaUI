/** Copia o texto; lança se não conseguir. */
export async function copiar(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    // Sem HTTPS, comum em rede interna, o navegador não oferece navigator.clipboard.
    if (!copiarSelecao(text)) throw error;
  }
}

/** Pelo evento de cópia, sem mudar o foco: uma janela aberta puxaria o foco de volta. */
function copiarSelecao(text: string) {
  if (!document.execCommand) return false;
  let copiou = false;
  const escrever = (event: ClipboardEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.clipboardData?.setData("text/plain", text);
    copiou = Boolean(event.clipboardData);
  };
  // O Safari só dispara o evento com algo selecionado.
  const selecao = getSelection(), antes = selecao?.rangeCount ? selecao.getRangeAt(0) : null;
  const apoio = document.body.appendChild(document.createElement("span"));
  apoio.textContent = "\u00a0";
  apoio.setAttribute("aria-hidden", "true");
  apoio.style.cssText = "position:fixed;top:0;opacity:0;user-select:text;-webkit-user-select:text";
  selecao?.selectAllChildren(apoio);
  window.addEventListener("copy", escrever, true);
  try {
    document.execCommand("copy");
  } finally {
    window.removeEventListener("copy", escrever, true);
    apoio.remove();
    selecao?.removeAllRanges();
    if (antes) selecao?.addRange(antes);
  }
  return copiou;
}

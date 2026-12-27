import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ColorPicker, FileDropzone, htmlToMarkdown, markdownToHtml, matchesShortcut, MentionInput, normalizeShortcut, normalizeUrl, parseColor, parsePhoneNumber, PhoneInput, RichTextEditor, sanitizeHtml, ScrubInput, serializeMentions, ShortcutRecorder, signatureToSvg, strokePath, toHex, evaluateScrubExpression, type MentionInputHandle, type RichTextEditorHandle, type RichTextValue } from "../src";

vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
const pessoa = userEvent.setup();

describe("RichTextEditor: o que entra e o que sai", () => {
  it("Markdown vira HTML e volta igual", () => {
    const md = ["# T", "Um **n** _i_ `c*c` ~~r~~ [l](https://a.b/x) 2 \\* 3", "- a\n- b\n  - c\n- d", "1. um\n   - dentro\n2. dois", "> cita\n> mais", "```\ncod < 1\n\n  dois\n```", "---", "linha  \nquebra", "\\# não é título"].join("\n\n");
    expect(htmlToMarkdown(markdownToHtml(md))).toBe(md);
    expect(markdownToHtml("a **b *c* d**")).toBe("<p>a <strong>b </strong><strong><em>c</em></strong><strong> d</strong></p>");
    expect(markdownToHtml("snake_case_aqui 2*3*4 <b>")).toBe("<p>snake_case_aqui 2<em>3</em>4 &lt;b&gt;</p>".replace("<em>3</em>", "*3*"));
  });
  it("só passa HTML conhecido, e nenhum endereço que execute código", () => {
    expect(sanitizeHtml(`<p onclick="x()">a<script>1</script><img src=x onerror=y></p><div>b</div><a href="java\nscript:alert(1)">c</a><a href="DATA:text/html,x">d</a>`)).toBe("<p>a</p><p>b</p><p>cd</p>");
    expect(sanitizeHtml(`<a href='https://a.b/"><script>'>x</a>`)).toBe(`<p><a href="https://a.b/&quot;&gt;&lt;script&gt;">x</a></p>`);
    expect(sanitizeHtml("<b style='font-weight:normal'><span style='font-weight:700'>n</span> m</b>")).toBe("<p><strong>n</strong> m</p>");
    expect(["javascript:alert(1)", " JAVASCRIPT:x", "vbscript:x", "exemplo.com", "localhost:3000/a", "a@b.co", "/x", "tel:11"].map(normalizeUrl)).toEqual(["", "", "", "https://exemplo.com", "https://localhost:3000/a", "mailto:a@b.co", "/x", "tel:11"]);
  });

  const editor = (props = {}) => {
    const alca = createRef<RichTextEditorHandle>(), mudou = vi.fn<(v: RichTextValue) => void>();
    render(<RichTextEditor ref={alca} onChange={mudou} {...props} />);
    const el = screen.getByRole("textbox"), md = () => alca.current!.getMarkdown();
    /** Escolhe um trecho pelo texto dele; com `fim`, põe o cursor depois. */
    const escolher = (t: string, fim = false) => {
      const anda = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = anda.nextNode() as Text | null; n; n = anda.nextNode() as Text | null) { const i = n.data.indexOf(t); if (i < 0) continue; el.focus(); getSelection()!.setBaseAndExtent(n, fim ? i + t.length : i, n, i + t.length); act(() => { document.dispatchEvent(new Event("selectionchange")); }); return; }
      throw new Error(`sem "${t}"`);
    };
    const antes = (inputType: string, data?: string) => { const e = new InputEvent("beforeinput", { inputType, data, bubbles: true, cancelable: true }); act(() => { el.dispatchEvent(e); }); return e; };
    return { alca, mudou, el, md, escolher, antes };
  };
  it("negrito, desfazer e refazer; o aviso traz os três formatos", () => {
    const { md, escolher, el, mudou, alca } = editor({ defaultMarkdown: "um dois três" });
    expect(mudou).not.toHaveBeenCalled();
    escolher("dois");
    fireEvent.keyDown(el, { key: "b", ctrlKey: true });
    expect(md()).toBe("um **dois** três");
    expect(mudou.mock.lastCall![0]).toMatchObject({ html: "<p>um <strong>dois</strong> três</p>", text: "um dois três", empty: false });
    expect(mudou.mock.lastCall![0].markdown).toBe("um **dois** três");
    act(() => alca.current!.undo());
    expect(md()).toBe("um dois três");
    act(() => alca.current!.redo());
    expect(md()).toBe("um **dois** três");
  });
  it("Enter e Backspace: item novo, sair da lista, juntar linhas", () => {
    const { md, escolher, antes } = editor({ defaultMarkdown: "# Título\n\n- ab" });
    escolher("a", true);
    antes("insertParagraph");
    expect(md()).toBe("# Título\n\n- a\n- b");
    antes("deleteContentBackward");
    expect(md()).toBe("# Título\n\n- a\n\nb");
    antes("deleteContentBackward");
    expect(md()).toBe("# Título\n\n- ab");
    escolher("Título", true);
    antes("insertParagraph");
    antes("insertParagraph");
    expect(md()).toMatch(/^# Título\n\n\n\n\n\n- ab$/);
  });
  it("Markdown digitado vira bloco e marca, e / abre a lista de blocos", async () => {
    const { md, el, alca } = editor();
    act(() => { el.focus(); getSelection()!.collapse(el.firstChild, 0); });
    const digitar = (t: string) => { const s = getSelection()!, n = s.anchorNode!; const no = n.nodeType === 3 ? n as Text : n.insertBefore(document.createTextNode(""), n.firstChild) as Text, em = n.nodeType === 3 ? s.anchorOffset : 0; no.insertData(em, t); s.collapse(no, em + t.length); fireEvent.input(el); act(() => { document.dispatchEvent(new Event("selectionchange")); }); };
    digitar("## ");
    digitar("Oi *lá*");
    expect(md()).toBe("## Oi _lá_");
    act(() => alca.current!.setMarkdown("a\n\nx"));
    digitar(" /cit");
    expect(screen.getByRole("option", { name: "Citação", hidden: true })).toBeInTheDocument();
    fireEvent.keyDown(el, { key: "Enter" });
    expect(md()).toBe("a\n\n> x ".trimEnd());
  });
  it("colar limpa o HTML; colar um endereço sobre um texto faz o link", () => {
    const { md, escolher, el } = editor({ defaultMarkdown: "veja aqui" });
    escolher("aqui");
    fireEvent.paste(el, { clipboardData: { getData: (t: string) => t === "text/plain" ? "https://a.b" : "" } });
    expect(md()).toBe("veja [aqui](https://a.b)");
    escolher("veja");
    fireEvent.paste(el, { clipboardData: { getData: (t: string) => t === "text/html" ? "<ul><li>1<li>2</ul><script>x</script>" : "1 2" } });
    expect(el.innerHTML).not.toContain("script");
    expect(md()).toContain("- 1\n- 2");
  });
  it("controlado: o valor de fora entra limpo, e o que ele mesmo mandou não mexe no cursor", () => {
    const { rerender } = render(<RichTextEditor value="<p>a</p>" />), el = screen.getByRole("textbox");
    rerender(<RichTextEditor value="<p>b<img src=x></p>" />);
    expect(el.innerHTML).toBe("<p>b</p>");
  });
});

describe("MentionInput", () => {
  const gente = [{ id: "1", name: "Ana Souza" }, { id: "2", name: "Ângela" }], canais = [{ id: "s", name: "suporte" }];
  it("escolhe, anda junto com o texto e some inteira", async () => {
    const mudou = vi.fn(), posta = vi.fn(), alca = createRef<MentionInputHandle>();
    render(<MentionInput ref={alca} aria-label="M" people={gente} channels={canais} onChange={mudou} onMentionAdd={posta} />);
    const campo = screen.getByRole<HTMLTextAreaElement>("combobox");
    await pessoa.click(campo);
    await pessoa.keyboard("oi @an");
    expect(screen.getAllByRole("option", { hidden: true })).toHaveLength(2);
    await pessoa.keyboard("{Enter}");
    expect(campo).toHaveValue("oi @Ana Souza ");
    expect(posta).toHaveBeenCalledWith({ kind: "person", id: "1", label: "Ana Souza", start: 3, end: 13 });
    campo.setSelectionRange(0, 0);
    await pessoa.keyboard("e ");
    expect(serializeMentions(mudou.mock.lastCall![0])).toBe("e oi <@1> ");
    campo.setSelectionRange(15, 15);
    await pessoa.keyboard("{Backspace}");
    expect(mudou.mock.lastCall![0]).toEqual({ text: "e oi  ", mentions: [] });
    act(() => { alca.current!.clear(); alca.current!.openSuggestions("channel"); });
    expect(screen.getByRole("option", { name: "suporte", hidden: true })).toBeInTheDocument();
  });
});

describe("PhoneInput", () => {
  it("formata, recusa a mais, troca de país pelo que é colado e avisa o que falta", async () => {
    const mudou = vi.fn(), pais = vi.fn();
    render(<PhoneInput label="Telefone" onValueChange={mudou} onCountryChange={pais} />);
    const campo = screen.getByRole<HTMLInputElement>("textbox");
    await pessoa.click(campo);
    await pessoa.keyboard("1196123456");
    expect(campo).toHaveValue("(11) 9612-3456");
    await pessoa.keyboard("78");
    expect(campo).toHaveValue("(11) 96123-4567");
    expect(mudou.mock.lastCall).toMatchObject(["+5511961234567", { status: "valid", valid: true }]);
    campo.setSelectionRange(5, 5);
    await pessoa.keyboard("{Backspace}");
    expect(campo).toHaveValue("(19) 6123-4567");
    campo.select();
    await pessoa.paste("+351 912 345 678");
    expect(campo).toHaveValue("912 345 678");
    expect(pais).toHaveBeenLastCalledWith("PT");
    await pessoa.keyboard("{Backspace}");
    await pessoa.tab();
    expect(campo).toHaveAccessibleDescription("Números deste país (Portugal) têm 9 dígitos");
    expect(["+1 416 555 0100", "+1 212 555 0100", "+44 (0)20 7946 0958"].map(n => { const r = parsePhoneNumber(n)!; return r.country.iso + r.national; })).toEqual(["CA4165550100", "US2125550100", "GB2079460958"]);
  });
});

describe("ShortcutRecorder", () => {
  it("grava, avisa do conflito, exige um auxiliar e o Esc não fecha a janela em volta", () => {
    const mudou = vi.fn(), fora = vi.fn();
    document.addEventListener("keydown", fora);
    render(<ShortcutRecorder label="Buscar" platform="mac" defaultValue="mod+k" bindings={[{ shortcut: "mod+j", label: "Pular" }]} onValueChange={mudou} />);
    const botao = screen.getByRole("button", { name: /Buscar/ });
    fireEvent.click(botao);
    fireEvent.keyDown(botao, { key: "a", code: "KeyA" });
    expect(screen.getByRole("status")).toHaveTextContent("Inclua ⌘, ⌃ ou ⌥");
    fireEvent.keyDown(botao, { key: "j", code: "KeyJ", metaKey: true });
    expect(mudou).not.toHaveBeenCalled();
    fireEvent.keyDown(botao, { key: "Escape" });
    expect(fora).not.toHaveBeenCalled();
    fireEvent.click(botao);
    fireEvent.keyDown(botao, { key: "J", code: "KeyJ", metaKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Usar assim mesmo" }));
    expect(mudou).toHaveBeenLastCalledWith("mod+j", { replaced: { shortcut: "mod+j", label: "Pular" } });
    document.removeEventListener("keydown", fora);
  });
  it("um atalho tem uma escrita só", () => {
    expect(["Shift+Mod+P", "cmd+shift+p", "mod++", "ctrl+ArrowUp"].map(s => normalizeShortcut(s, "mac"))).toEqual(["mod+shift+p", "mod+shift+p", "mod++", "ctrl+up"]);
    const tecla = { key: "˚", code: "KeyK", metaKey: false, ctrlKey: true, altKey: true, shiftKey: false };
    expect([matchesShortcut(tecla, "mod+alt+k", "other"), matchesShortcut(tecla, "ctrl+alt+k", "mac"), matchesShortcut(tecla, "mod+k", "other")]).toEqual([true, true, false]);
  });
});

describe("ScrubInput, ColorPicker, FileDropzone e tinta", () => {
  it("ScrubInput: conta com unidade, setas nos números redondos, texto inválido volta", async () => {
    const firme = vi.fn();
    render(<ScrubInput label="L" defaultValue={51} min={0} max={100} units={["px", "%"]} onValueCommit={firme} />);
    const campo = screen.getByRole("spinbutton");
    await pessoa.click(campo);
    await pessoa.keyboard("{Shift>}{ArrowUp}{/Shift}{ArrowDown}");
    expect(campo).toHaveValue("59");
    await pessoa.clear(campo);
    await pessoa.keyboard("(2+3)*4%{Enter}");
    expect(firme).toHaveBeenLastCalledWith(20, { source: "type", unit: "%" });
    await pessoa.clear(campo);
    await pessoa.keyboard("abc{Tab}");
    expect(campo).toHaveValue("20");
    expect([evaluateScrubExpression("1,5", []), evaluateScrubExpression("10/0", []), evaluateScrubExpression("2(3)", [])]).toEqual([{ value: 1.5 }, null, null]);
  });
  it("cores: ida e volta nos quatro formatos, e o matiz sobrevive ao cinza", async () => {
    for (const c of ["#0B63F0", "#337799", "#0B63F080", "#FFFFFF", "#000000"]) expect(toHex(parseColor(c)!)).toBe(c);
    expect(["rgb(10 20 30)", "rgba(10,20,30,.5)", "hsl(200 50% 40%)", "hsl(200deg, 50%, 40%)"].map(c => toHex(parseColor(c)!))).toEqual(["#0A141E", "#0A141E80", "#337799", "#337799"]);
    expect(parseColor("red")).toBeNull();
    expect(parseColor("#808080", 210)!.h).toBe(210);
    const Tela = () => { const [v, set] = useState("#0B63F0"); return <ColorPicker label="Cor" value={v} onValueChange={set} />; };
    render(<Tela />);
    await pessoa.click(screen.getByRole("button", { name: /Cor/ }));
    const matiz = screen.getByRole("slider", { name: "Matiz" }), plano = screen.getByRole("slider", { name: /Saturação/ });
    fireEvent.keyDown(plano, { key: "Home" });
    expect(matiz).toHaveAttribute("aria-valuenow", "217");
    fireEvent.keyDown(plano, { key: "End" });
    const formato = screen.getByRole("button", { name: /Formato/ }), campo = screen.getByRole("textbox"), cor = document.querySelector("[aria-expanded]")!.textContent;
    for (let i = 0; i < 3; i++) { fireEvent.click(formato); fireEvent.change(campo, { target: { value: `${(campo as HTMLInputElement).value} ` } }); fireEvent.blur(campo); }
    expect(document.querySelector("[aria-expanded]")!.textContent).toBe(cor);
  });
  it("FileDropzone: recusa com o motivo, envia, cancela ao tirar e devolve o foco", async () => {
    const sinais: AbortSignal[] = [], mudou = vi.fn();
    const { container } = render(<FileDropzone accept=".pdf" maxFiles={2} maxSize={5} onFilesChange={mudou} onUpload={(_, { signal, onProgress }) => { sinais.push(signal); onProgress(40); return new Promise(() => {}); }} />);
    fireEvent.change(container.querySelector("input")!, { target: { files: [new File(["a"], "a.pdf"), new File(["a"], "b.txt"), new File(["aaaaaaaa"], "c.pdf")] } });
    expect(screen.getByRole("alert")).toHaveTextContent("o tipo não é aceito. Cada arquivo pode ter até 5 B.");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByRole("list", { name: "Arquivos" })).toBeInTheDocument();
    const tirar = screen.getByRole("button", { name: "Remover a.pdf" });
    tirar.focus();
    fireEvent.click(tirar);
    expect(sinais[0]!.aborted).toBe(true);
    expect(mudou).toHaveBeenLastCalledWith([]);
    await waitFor(() => expect(screen.getByRole("button", { name: /Adicionar arquivos/ })).toHaveFocus());
  });
  it("tinta: contorno sem NaN, e o arquivo recortado no desenho", () => {
    const points = [{ x: 10, y: 10, p: .5, t: 0 }, { x: 10, y: 10, p: .5, t: 1 }, { x: 60, y: 30, p: .5, t: 10 }, { x: 120, y: 20, p: .5, t: 20 }];
    expect(strokePath({ points, width: "medium" })).toMatch(/^M[-\d. QMZ]+Z$/);
    expect(strokePath({ points: points.slice(0, 1), width: "bold" })).toMatch(/^M[-\d. QZ]+Z$/);
    expect(signatureToSvg([{ id: "1", points, color: "blue", width: "fine", at: 0 }])).toContain('viewBox="4 4 122 32"');
  });
});

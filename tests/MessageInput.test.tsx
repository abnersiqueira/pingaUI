import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MessageInput, type MessageDraft, type MessageInputHandle, type MessageInputProps } from "../src";
import { acharGatilho, acompanhar, aparar, restante } from "../src/componentes/message-input/rascunho";
import { VozContexto } from "../src/ia/voz";
import { provarContrato } from "./apoio-contrato";

const pessoas = [{ id: "1", label: "João Lima", description: "Suporte" }, { id: "2", label: "Joana Reis" }, { id: "3", label: "Bruno Melo" }];
const campo = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Mensagem" });
const digitar = (texto: string, em = campo()) => { act(() => em.focus()); fireEvent.change(em, { target: { value: texto } }); };
const tecla = (key: string, extra = {}) => fireEvent.keyDown(campo(), { key, ...extra });
const botao = (name: string | RegExp) => screen.getByRole("button", { name });
const fala = () => screen.getByRole("status").textContent!.trim();
const esperar = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const arquivo = (nome: string, tipo = "application/pdf", bytes = 10) => new File(["x".repeat(bytes)], nome, { type: tipo });
const escolher = (...files: File[]) => fireEvent.change(document.querySelector("input[type=file]")!, { target: { files } });
const vazio: MessageDraft = { text: "", mentions: [], attachments: [] };

/** Um envio de anexo que só anda quando o teste manda. */
function doca() {
  const cargas: { file: File; signal: AbortSignal; onProgress: (n: number) => void; certo: (ref: string) => void; errado: () => void }[] = [];
  const onUpload = vi.fn((file: File, o: { signal: AbortSignal; onProgress: (n: number) => void }) =>
    new Promise<string>((certo, errado) => { cargas.push({ file, ...o, certo, errado: () => errado(new Error("caiu")) }); }));
  return { cargas, onUpload };
}

// O jsdom não tem endereço de arquivo local.
URL.createObjectURL = () => "blob:x";
URL.revokeObjectURL = () => {};
afterEach(() => vi.unstubAllGlobals());

provarContrato("MessageInput", extras => (
  <MessageInput {...extras} onSend={() => {}} responding onStop={() => {}} onUpload={async () => 1} onModeChange={() => {}} actions={<i />} actionsEnd={<i />} maxLength={3} defaultValue={{ ...vazio, text: "abcd", attachments: [{ id: "a", name: "a.pdf", ref: 1 }] }} />
), ["modes", "attachments", "attachment", "field", "input", "bar", "actions", "actionsEnd", "attach", "counter", "stop", "send"]);

describe("rascunho", () => {
  const ana = { id: "1", label: "Ana", start: 3, end: 7 };
  it("a menção anda com o texto de antes, fica com o de depois e some se for editada", () => {
    expect(acompanhar([ana], "Oi @Ana ok", "Olá, oi @Ana ok", 7)).toEqual([{ ...ana, start: 8, end: 12 }]);
    expect(acompanhar([ana], "Oi @Ana ok", "Oii @Ana ok", 3)).toEqual([{ ...ana, start: 4, end: 8 }]);
    expect(acompanhar([ana], "Oi @Ana ok", "Oi @Ana oks", 11)).toEqual([ana]);
    expect(acompanhar([ana], "Oi @Ana ok", "Oi @An ok", 6)).toEqual([]);
  });
  it("letra repetida não confunde: vale o cursor", () => {
    const duas = [{ id: "1", label: "a", start: 0, end: 2 }, { id: "2", label: "a", start: 3, end: 5 }];
    expect(acompanhar(duas, "@a @a", "@a", 0)).toEqual([{ ...duas[1], start: 0, end: 2 }]);
    expect(acompanhar(duas, "@a @a", "@a ", 3)).toEqual([duas[0]]);
  });
  it("acha o gatilho só no começo de uma palavra", () => {
    const achar = (t: string, chars = "@/#") => acharGatilho(t, t.length, chars, []);
    expect(achar("oi @jo")).toEqual({ char: "@", start: 3, query: "jo" });
    expect(achar("(@jo")).toEqual({ char: "@", start: 1, query: "jo" });
    expect(achar("/bol")).toEqual({ char: "/", start: 0, query: "bol" });
    for (const t of ["ana@x.com", "https://x", "12/05", "e/ou", "/a b", "@jo\noi", "@a b c"]) expect(achar(t), t).toBeNull();
    expect(achar("oi @jo", "/")).toBeNull();
    expect(acharGatilho("oi @Ana", 7, "@", [ana])).toBeNull();
  });
  it("apara as pontas sem perder o lugar da menção", () => {
    expect(aparar({ text: "  \n@Ana \n", mentions: [{ ...ana, start: 3, end: 7 }] })).toEqual({ text: "@Ana", mentions: [{ ...ana, start: 0, end: 4 }] });
  });
  it("depois do envio fica só o que foi escrito a mais; se o texto mudou no meio, fica tudo", () => {
    expect(restante({ text: "oi", mentions: [] }, "oi")).toEqual({ text: "", mentions: [] });
    expect(restante({ text: "oi e @Ana", mentions: [{ ...ana, start: 5, end: 9 }] }, "oi")).toEqual({ text: "e @Ana", mentions: [{ ...ana, start: 2, end: 6 }] });
    expect(restante({ text: "oii", mentions: [] }, "oi").text).toBe("i");
    expect(restante({ text: "ei", mentions: [] }, "oi").text).toBe("ei");
  });
});

describe("enviar", () => {
  it("Enter envia o texto aparado e limpa; Shift+Enter não", async () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} />);
    digitar("  Bom dia ");
    tecla("Enter", { shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    tecla("Enter");
    await esperar();
    expect(onSend).toHaveBeenCalledExactlyOnceWith({ text: "Bom dia", mentions: [], attachments: [] });
    expect(campo()).toHaveValue("");
    expect(fala()).toBe("Mensagem enviada");
  });
  it("vazio não envia, e só espaço também não", () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} />);
    tecla("Enter");
    digitar("  \n ");
    tecla("Enter");
    fireEvent.click(botao("Enviar mensagem"));
    expect(onSend).not.toHaveBeenCalled();
    expect(botao("Enviar mensagem")).toHaveAttribute("aria-disabled", "true");
  });
  it("envio recusado mantém texto, menções e anexos, diz o que houve e tenta de novo", async () => {
    const onSend = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<MessageInput onSend={onSend} defaultValue={{ text: "Oi @Ana", mentions: [{ id: "1", label: "Ana", start: 3, end: 7 }], attachments: [{ id: "a", name: "boleto.pdf", ref: 9 }] }} />);
    tecla("Enter");
    await esperar();
    expect(screen.getByRole("alert")).toHaveTextContent("A mensagem não foi enviada. O texto e os anexos continuam aqui.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("Failed to fetch");
    expect(campo()).toHaveValue("Oi @Ana");
    expect(screen.getByText("boleto.pdf")).toBeInTheDocument();
    act(() => botao("Tentar de novo").focus());
    fireEvent.click(botao("Tentar de novo"));
    await esperar();
    expect(onSend.mock.calls[1]).toEqual(onSend.mock.calls[0]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(campo()).toHaveValue("");
    expect(screen.queryByText("boleto.pdf")).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });
  it("a tela pode dizer por que o servidor recusou", async () => {
    render(<MessageInput onSend={() => { throw new Error("Janela de 24 horas encerrada"); }} labels={{ sendError: e => (e as Error).message }} />);
    digitar("oi");
    tecla("Enter");
    await esperar();
    expect(screen.getByRole("alert")).toHaveTextContent("Janela de 24 horas encerrada");
  });
  it("o que foi digitado durante o envio continua, e um segundo Enter não repete", async () => {
    let certo = () => {};
    const onSend = vi.fn(() => new Promise<void>(r => { certo = r; }));
    render(<MessageInput onSend={onSend} />);
    digitar("Bom dia");
    tecla("Enter");
    tecla("Enter");
    expect(botao("Enviando…")).toHaveAttribute("aria-disabled", "true");
    expect(campo()).toHaveValue("Bom dia");
    digitar("Bom dia, tudo bem?");
    await act(async () => certo());
    expect(onSend).toHaveBeenCalledOnce();
    expect(campo()).toHaveValue(", tudo bem?");
  });
  it("não mexe no texto no meio de uma composição: limpa quando ela termina", async () => {
    let certo = () => {};
    render(<MessageInput onSend={() => new Promise<void>(r => { certo = r; })} />);
    digitar("oi");
    tecla("Enter");
    fireEvent.compositionStart(campo());
    digitar("oi é");
    await act(async () => certo());
    expect(campo()).toHaveValue("oi é");
    fireEvent.compositionEnd(campo());
    expect(campo()).toHaveValue("é");
  });
  it("Enter que confirma a composição não envia, nem no Safari antigo, que manda 229", () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} />);
    digitar("こんにちは");
    tecla("Enter", { isComposing: true });
    tecla("Enter", { keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();
  });
  it("submitOn=mod-enter: só Ctrl ou Cmd com Enter", () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} submitOn="mod-enter" />);
    digitar("oi");
    tecla("Enter");
    expect(onSend).not.toHaveBeenCalled();
    tecla("Enter", { metaKey: true });
    expect(onSend).toHaveBeenCalledOnce();
  });
  it("no toque, Enter quebra linha", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === "(pointer: coarse)", addEventListener() {}, removeEventListener() {} }));
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} />);
    digitar("oi");
    expect(tecla("Enter")).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.click(botao("Enviar mensagem"));
    expect(onSend).toHaveBeenCalledOnce();
  });
  it("maxLength avisa e bloqueia, mas não corta", async () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} maxLength={10} />);
    digitar("123456789012");
    expect(campo()).toHaveValue("123456789012");
    expect(screen.getByText("2 a mais")).toBeInTheDocument();
    expect(campo()).toHaveAttribute("aria-invalid", "true");
    tecla("Enter");
    expect(onSend).not.toHaveBeenCalled();
    expect(fala()).toBe("Tire 2 caracteres para enviar.");
    digitar("123");
    tecla("Enter");
    expect(onSend).toHaveBeenCalledOnce();
    await esperar();
  });
  it("dentro de uma conversa que já anuncia, não repete a voz", async () => {
    render(<VozContexto.Provider value><MessageInput onSend={() => {}} /></VozContexto.Provider>);
    digitar("oi");
    tecla("Enter");
    await esperar();
    expect(fala()).toBe("");
  });
});

describe("resposta em curso", () => {
  it("Enter não envia, explica, e Parar chama onStop", () => {
    const onSend = vi.fn(), onStop = vi.fn();
    render(<MessageInput onSend={onSend} onStop={onStop} responding />);
    digitar("e o boleto?");
    expect(tecla("Enter")).toBe(false);
    expect(onSend).not.toHaveBeenCalled();
    expect(fala()).toBe("Pare a resposta ou espere terminar para enviar.");
    expect(campo()).toHaveValue("e o boleto?");
    fireEvent.click(botao("Parar resposta"));
    expect(onStop).toHaveBeenCalledOnce();
  });
  it("com sendWhileResponding, envia", () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} onStop={() => {}} responding sendWhileResponding />);
    digitar("mais uma");
    tecla("Enter");
    expect(onSend).toHaveBeenCalledOnce();
  });
  it("Parar que some com o foco devolve o foco ao texto", () => {
    const { rerender } = render(<MessageInput onSend={() => {}} onStop={() => {}} responding />);
    act(() => botao("Parar resposta").focus());
    rerender(<MessageInput onSend={() => {}} onStop={() => {}} />);
    expect(campo()).toHaveFocus();
  });
});

describe("anexos", () => {
  it("mostra o progresso, bloqueia o envio dizendo por quê, e depois envia a referência", async () => {
    const { cargas, onUpload } = doca(), onSend = vi.fn(), onDraftChange = vi.fn();
    render(<MessageInput onSend={onSend} onUpload={onUpload} onDraftChange={onDraftChange} />);
    digitar("segue");
    onDraftChange.mockClear();
    escolher(arquivo("boleto.pdf"));
    act(() => cargas[0]!.onProgress(0.42));
    expect(screen.getByRole("progressbar", { name: "boleto.pdf" })).toHaveAttribute("aria-valuenow", "42");
    expect(onDraftChange).not.toHaveBeenCalled();
    tecla("Enter");
    expect(onSend).not.toHaveBeenCalled();
    expect(fala()).toBe("Subindo 1 anexo. O envio libera quando terminar.");
    await act(async () => cargas[0]!.certo("s3://1"));
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(onDraftChange).toHaveBeenLastCalledWith(expect.objectContaining({ text: "segue", attachments: [expect.objectContaining({ name: "boleto.pdf", ref: "s3://1" })] }));
    tecla("Enter");
    await esperar();
    expect(onSend.mock.calls[0]![0].attachments).toEqual([expect.objectContaining({ name: "boleto.pdf", ref: "s3://1" })]);
    expect(screen.queryByText("boleto.pdf")).toBeNull();
  });
  it("só com anexo, sem texto, também envia", () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} defaultValue={{ ...vazio, attachments: [{ id: "a", name: "a.pdf", ref: 1 }] }} />);
    tecla("Enter");
    expect(onSend).toHaveBeenCalledOnce();
  });
  it("falha fica à vista, bloqueia o envio, e tentar de novo recomeça com o mesmo arquivo", async () => {
    const { cargas, onUpload } = doca(), onSend = vi.fn();
    render(<MessageInput onSend={onSend} onUpload={onUpload} />);
    escolher(arquivo("boleto.pdf"));
    await act(async () => cargas[0]!.errado());
    expect(fala()).toBe("boleto.pdf: Falhou");
    digitar("segue");
    tecla("Enter");
    expect(onSend).not.toHaveBeenCalled();
    expect(fala()).toBe("1 anexo falhou. Tente de novo ou remova para enviar.");
    const denovo = botao("Tentar de novo: boleto.pdf");
    act(() => denovo.focus());
    fireEvent.click(denovo);
    expect(document.activeElement).not.toBe(document.body);
    expect(cargas[1]!.file).toBe(cargas[0]!.file);
    await act(async () => cargas[1]!.certo("ok"));
    tecla("Enter");
    expect(onSend).toHaveBeenCalledOnce();
    await esperar();
  });
  it("remover no meio cancela o envio do arquivo e guarda o foco", () => {
    const { cargas, onUpload } = doca();
    render(<MessageInput onSend={() => {}} onUpload={onUpload} />);
    escolher(arquivo("boleto.pdf"));
    const x = botao("Remover boleto.pdf");
    act(() => x.focus());
    fireEvent.click(x);
    expect(cargas[0]!.signal.aborted).toBe(true);
    expect(screen.queryByText("boleto.pdf")).toBeNull();
    expect(campo()).toHaveFocus();
  });
  it("cada recusado aparece com o motivo, e os bons entram", () => {
    const { cargas, onUpload } = doca(), onReject = vi.fn();
    render(<MessageInput onSend={() => {}} onUpload={onUpload} accept=".pdf,image/*" maxSize={1024} maxFiles={2} onReject={onReject} />);
    escolher(arquivo("a.pdf"), arquivo("virus.exe", "application/x"), arquivo("grande.pdf", "application/pdf", 2000), arquivo("b.PNG", "image/png"), arquivo("c.pdf"));
    expect(cargas.map(c => c.file.name)).toEqual(["a.pdf", "b.PNG"]);
    const aviso = screen.getByRole("alert");
    expect(aviso).toHaveTextContent("Tipo de arquivo não aceito: virus.exe");
    expect(aviso).toHaveTextContent("Maior que 1 KB: grande.pdf");
    expect(aviso).toHaveTextContent("O limite é de 2 anexos: c.pdf");
    expect(onReject.mock.calls[0]![0].map((r: { reason: string }) => r.reason)).toEqual(["type", "size", "count"]);
    fireEvent.click(botao("Fechar aviso"));
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("trocar de conversa cancela o que está subindo, e nada aparece na outra", async () => {
    const { cargas, onUpload } = doca(), rascunhos: [string, MessageDraft][] = [];
    const tela = (id: string) => <MessageInput key={id} onSend={() => {}} onUpload={onUpload} onDraftChange={d => rascunhos.push([id, d])} />;
    const { rerender } = render(tela("ana"));
    digitar("para a Ana");
    escolher(arquivo("contrato-da-ana.pdf"));
    rerender(tela("bruno"));
    expect(cargas[0]!.signal.aborted).toBe(true);
    await act(async () => { cargas[0]!.onProgress(0.9); cargas[0]!.certo("ref"); });
    expect(campo()).toHaveValue("");
    expect(screen.queryByText("contrato-da-ana.pdf")).toBeNull();
    expect(rascunhos.map(([id, d]) => [id, d.text, d.attachments.length])).toEqual([["ana", "para a Ana", 0]]);
  });
  it("mensagem que termina de ser enviada depois da troca esvazia o rascunho da conversa certa", async () => {
    let certo = () => {};
    const rascunhos: [string, string][] = [];
    const tela = (id: string) => <MessageInput key={id} onSend={() => new Promise<void>(r => { certo = r; })} onDraftChange={d => rascunhos.push([id, d.text])} />;
    const { rerender } = render(tela("ana"));
    digitar("oi, Ana");
    tecla("Enter");
    rerender(tela("bruno"));
    digitar("oi, Bruno");
    await act(async () => certo());
    expect(rascunhos.at(-1)).toEqual(["ana", ""]);
    expect(campo()).toHaveValue("oi, Bruno");
  });
  it("em StrictMode, o anexo sobe uma vez e termina", async () => {
    const { cargas, onUpload } = doca();
    render(<StrictMode><MessageInput onSend={() => {}} onUpload={onUpload} /></StrictMode>);
    escolher(arquivo("a.pdf"));
    expect(onUpload).toHaveBeenCalledOnce();
    await act(async () => cargas[0]!.certo("ok"));
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
  it("a conversa inteira pode ser alvo: actionRef.attach passa pelos mesmos filtros", () => {
    const { cargas, onUpload } = doca(), ref = createRef<MessageInputHandle>();
    render(<MessageInput actionRef={ref} onSend={() => {}} onUpload={onUpload} accept=".pdf" />);
    act(() => ref.current!.attach([arquivo("a.pdf"), arquivo("b.txt", "text/plain")]));
    expect(cargas).toHaveLength(1);
    expect(ref.current!.uploading).toBe(1);
    expect(screen.getByRole("alert")).toHaveTextContent("b.txt");
  });
});

describe("colar e soltar", () => {
  const colar = (files: File[], texto: string) => fireEvent.paste(campo(), { clipboardData: { files, getData: () => texto } });
  it("texto e imagem juntos, como o Excel faz: fica o texto", () => {
    const { onUpload } = doca();
    render(<MessageInput onSend={() => {}} onUpload={onUpload} />);
    expect(colar([arquivo("image.png", "image/png")], "Ana\t10\nBia\t20")).toBe(true);
    expect(onUpload).not.toHaveBeenCalled();
  });
  it("só imagem, ou o arquivo com o próprio nome, como o Finder faz: anexa", () => {
    const { onUpload } = doca();
    render(<MessageInput onSend={() => {}} onUpload={onUpload} />);
    expect(colar([arquivo("image.png", "image/png")], "")).toBe(false);
    expect(colar([arquivo("foto.png", "image/png")], "foto.png")).toBe(false);
    expect(onUpload).toHaveBeenCalledTimes(2);
  });
  it("arquivo solto anexa; sem onUpload, o navegador não sai da página", () => {
    const { onUpload } = doca(), dados = { files: [arquivo("a.pdf")], types: ["Files"] };
    const { rerender } = render(<MessageInput onSend={() => {}} onUpload={onUpload} />);
    fireEvent.dragOver(campo(), { dataTransfer: dados });
    expect(screen.getByText("Solte para anexar")).toBeInTheDocument();
    fireEvent.drop(campo(), { dataTransfer: dados });
    expect(onUpload).toHaveBeenCalledOnce();
    expect(screen.queryByText("Solte para anexar")).toBeNull();
    rerender(<MessageInput onSend={() => {}} />);
    expect(fireEvent.drop(campo(), { dataTransfer: dados })).toBe(false);
  });
});

describe("menções e comandos", () => {
  const gatilhos: MessageInputProps["triggers"] = [{ char: "@", label: "Pessoas", items: pessoas }];
  const opcoes = () => screen.queryAllByRole("option").map(o => o.textContent);

  it("@joao acha João; Enter escolhe, não envia, e a menção vai no envio", async () => {
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} triggers={gatilhos} />);
    digitar("Oi @joao");
    expect(opcoes()).toEqual(["João LimaSuporte"]);
    tecla("Enter");
    expect(onSend).not.toHaveBeenCalled();
    expect(campo()).toHaveValue("Oi @João Lima ");
    expect(screen.queryByRole("listbox")).toBeNull();
    tecla("Enter");
    await esperar();
    expect(onSend).toHaveBeenCalledWith({ text: "Oi @João Lima", mentions: [{ id: "1", label: "João Lima", start: 3, end: 13 }], attachments: [] });
  });
  it("com a busca ainda chegando, Enter e Tab esperam: não põem quem estava na lista antiga", async () => {
    const chegadas: ((v: typeof pessoas) => void)[] = [];
    const items = () => new Promise<typeof pessoas>(ok => chegadas.push(ok));
    const onSend = vi.fn();
    render(<MessageInput onSend={onSend} triggers={[{ char: "@", label: "Pessoas", items }]} />);
    digitar("@jo");
    await act(async () => { await new Promise(r => setTimeout(r, 400)); chegadas.at(-1)!(pessoas.slice(0, 2)); });
    expect(screen.getAllByRole("option").length).toBeGreaterThan(1);
    digitar("@joana");
    tecla("Enter");
    tecla("Tab");
    expect(campo()).toHaveValue("@joana");
    expect(onSend).not.toHaveBeenCalled();
    await act(async () => { await new Promise(r => setTimeout(r, 400)); chegadas.at(-1)!(pessoas.filter(p => p.label === "Joana Reis")); });
    tecla("Enter");
    expect(campo()).toHaveValue("@Joana Reis ");
  });
  it("sem papel de combobox; opção ativa e contagem chegam ao leitor de tela", () => {
    render(<MessageInput onSend={() => {}} triggers={gatilhos} />);
    digitar("@jo");
    const lista = screen.getByRole("listbox", { name: "Pessoas" }), area = campo();
    expect(area).not.toHaveAttribute("role");
    expect(area).not.toHaveAttribute("aria-expanded");
    expect(area).toHaveAttribute("aria-controls", lista.id);
    expect(fala()).toBe("2 opções em Pessoas");
    const ativa = () => document.getElementById(area.getAttribute("aria-activedescendant")!);
    expect(ativa()).toHaveTextContent("João Lima");
    tecla("ArrowDown");
    expect(ativa()).toHaveTextContent("Joana Reis");
    expect(ativa()).toHaveAttribute("aria-selected", "true");
    tecla("ArrowDown");
    expect(ativa()).toHaveTextContent("João Lima");
  });
  it("Enter durante a composição não escolhe", () => {
    render(<MessageInput onSend={() => {}} triggers={gatilhos} />);
    digitar("@jo");
    tecla("Enter", { isComposing: true });
    tecla("ArrowDown", { keyCode: 229 });
    expect(campo()).toHaveValue("@jo");
    expect(within(screen.getByRole("listbox")).getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
  });
  it("Esc fecha só a lista, e ela não volta para a mesma palavra", () => {
    const fora = vi.fn();
    render(<div onKeyDown={fora}><MessageInput onSend={() => {}} triggers={gatilhos} /></div>);
    digitar("@jo");
    tecla("Escape");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(fora).not.toHaveBeenCalled();
    digitar("@joa");
    expect(screen.queryByRole("listbox")).toBeNull();
    digitar("@joa e @b");
    expect(opcoes()).toEqual(["Bruno Melo"]);
  });
  it("comando apaga o que foi digitado e avisa", () => {
    const onSelect = vi.fn();
    render(<MessageInput onSend={() => {}} triggers={[{ char: "/", label: "Comandos", items: [{ id: "boleto", label: "boleto" }], onSelect }]} />);
    digitar("veja /bol");
    fireEvent.click(screen.getByRole("option"));
    expect(campo()).toHaveValue("veja ");
    expect(onSelect).toHaveBeenCalledWith({ id: "boleto", label: "boleto" });
  });
  it("Backspace apaga a menção inteira; a que voltar com desfazer volta a ser menção", async () => {
    const onDraftChange = vi.fn();
    render(<MessageInput onSend={() => {}} onDraftChange={onDraftChange} defaultValue={{ ...vazio, text: "Oi @Ana", mentions: [{ id: "1", label: "Ana", start: 3, end: 7 }] }} />);
    act(() => campo().focus());
    campo().setSelectionRange(7, 7);
    tecla("Backspace");
    expect([campo().selectionStart, campo().selectionEnd]).toEqual([3, 7]);
    digitar("Oi ");
    expect(onDraftChange.mock.lastCall![0].mentions).toEqual([]);
    digitar("Oi @Ana");
    expect(onDraftChange.mock.lastCall![0].mentions).toEqual([{ id: "1", label: "Ana", start: 3, end: 7 }]);
  });
  it("a mesma pessoa citada duas vezes: apagar uma e desfazer traz de volta só ela", () => {
    const onDraftChange = vi.fn(), ana = { id: "1", label: "Ana" };
    render(<MessageInput onSend={() => {}} onDraftChange={onDraftChange} defaultValue={{ ...vazio, text: "@Ana e @Ana", mentions: [{ ...ana, start: 0, end: 4 }, { ...ana, start: 7, end: 11 }] }} />);
    digitar("@Ana e ");
    digitar("@Ana e @Ana");
    expect(onDraftChange.mock.lastCall![0].mentions).toEqual([{ ...ana, start: 0, end: 4 }, { ...ana, start: 7, end: 11 }]);
  });
  it("busca no servidor: espera, cancela a anterior, mostra vazio e erro", async () => {
    vi.useFakeTimers();
    try {
      const pedidos: { q: string; signal: AbortSignal; certo: (i: typeof pessoas) => void; errado: () => void }[] = [];
      const items = (q: string, signal: AbortSignal) => new Promise<typeof pessoas>((certo, errado) => { pedidos.push({ q, signal, certo, errado: () => errado(new Error()) }); });
      const onSend = vi.fn();
      // Em linha, a função muda a cada render: a busca não pode recomeçar por isso.
      const Tela = () => <MessageInput onSend={onSend} triggers={[{ char: "@", label: "Pessoas", items: (q, s) => items(q, s) }]} />;
      const { rerender } = render(<Tela />);
      const passar = () => act(() => vi.advanceTimersByTimeAsync(200));
      digitar("@j");
      await passar();
      expect(screen.getByText("Buscando…")).toBeInTheDocument();
      tecla("Enter");
      expect(onSend).not.toHaveBeenCalled();
      rerender(<Tela />);
      await passar();
      expect(pedidos).toHaveLength(1);
      digitar("@jo");
      await passar();
      expect(pedidos[0]!.signal.aborted).toBe(true);
      await act(async () => { pedidos[1]!.certo([pessoas[1]!]); pedidos[0]!.certo(pessoas); });
      expect(opcoes()).toEqual(["Joana Reis"]);
      digitar("@jox");
      await passar();
      expect(opcoes()).toEqual(["Joana Reis"]);
      await act(async () => pedidos[2]!.certo([]));
      expect(screen.getByRole("listbox")).toBeInTheDocument();
      expect(fala()).toBe("Nada encontrado");
      digitar("@joxy");
      await passar();
      await act(async () => pedidos[3]!.errado());
      expect(fala()).toBe("Não foi possível buscar. Continue digitando para tentar de novo.");
    } finally { vi.useRealTimers(); }
  });
  it("a opção pode ser desenhada pela tela", () => {
    render(<MessageInput onSend={() => {}} triggers={gatilhos} renderOption={(i, { active }) => <b>{active ? "› " : ""}{i.label}</b>} />);
    digitar("@jo");
    expect(opcoes()).toEqual(["› João Lima", "Joana Reis"]);
  });
});

describe("nota interna e conversa encerrada", () => {
  function Tela({ aoAgir = () => {} }: { aoAgir?: () => void }) {
    const [mode, setMode] = useState<"reply" | "note">("reply");
    return <MessageInput onSend={() => {}} mode={mode} onModeChange={setMode} closed={{ reason: "A janela de 24 horas do WhatsApp acabou.", actionLabel: "Usar modelo", onAction: aoAgir }} />;
  }
  it("encerrada: motivo e ação no lugar do texto; a nota continua, e o texto dela não se perde", () => {
    const aoAgir = vi.fn();
    render(<Tela aoAgir={aoAgir} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("A janela de 24 horas do WhatsApp acabou.")).toBeInTheDocument();
    fireEvent.click(botao("Usar modelo"));
    expect(aoAgir).toHaveBeenCalledOnce();
    fireEvent.click(botao("Nota interna"));
    expect(botao("Nota interna")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Só a equipe vê")).toBeInTheDocument();
    digitar("ligar amanhã", screen.getByRole("textbox", { name: "Nota interna" }));
    expect(botao("Salvar nota")).toBeInTheDocument();
    fireEvent.click(botao("Resposta"));
    fireEvent.click(botao("Nota interna"));
    expect(screen.getByRole("textbox")).toHaveValue("ligar amanhã");
  });
  it("encerrar enquanto a pessoa digita não joga o foco no body", () => {
    const { rerender } = render(<MessageInput onSend={() => {}} />);
    digitar("oi");
    rerender(<MessageInput onSend={() => {}} closed={{ reason: "Encerrada" }} />);
    expect(document.activeElement).not.toBe(document.body);
    rerender(<MessageInput onSend={() => {}} />);
    expect(campo()).toHaveValue("oi");
  });
});

describe("de fora", () => {
  it("insertText troca tudo ou põe no fim, e avisa o rascunho", () => {
    const ref = createRef<MessageInputHandle>(), onDraftChange = vi.fn();
    render(<MessageInput actionRef={ref} onSend={() => {}} onDraftChange={onDraftChange} />);
    act(() => ref.current!.insertText("Olá", "append"));
    expect(campo()).toHaveValue("Olá");
    act(() => ref.current!.insertText("Segue o boleto", "append"));
    expect(campo()).toHaveValue("Olá\nSegue o boleto");
    act(() => ref.current!.insertText("Outra", "replace"));
    expect(campo()).toHaveValue("Outra");
    expect(onDraftChange).toHaveBeenLastCalledWith({ text: "Outra", mentions: [], attachments: [] });
    expect(campo()).toHaveFocus();
  });
  it("não avisa o rascunho ao montar, e não grava nada no navegador", () => {
    const gravar = vi.spyOn(Storage.prototype, "setItem"), onDraftChange = vi.fn();
    render(<StrictMode><MessageInput onSend={() => {}} onDraftChange={onDraftChange} defaultValue={{ ...vazio, text: "oi" }} /></StrictMode>);
    expect(onDraftChange).not.toHaveBeenCalled();
    digitar("oi!");
    expect(onDraftChange).toHaveBeenCalledOnce();
    expect(gravar).not.toHaveBeenCalled();
  });
  it("o vizinho que muda sem parar não redesenha a entrada, e digitar não redesenha o vizinho", () => {
    let entrada = 0, vizinho = 0, mudar = (_: number) => {};
    const Vizinho = () => { const [n, setN] = useState(0); mudar = setN; vizinho++; return <p>{n}</p>; };
    const enviar = () => {}, classes = { get send() { entrada++; return "x"; } };
    function Tela() {
      const [n, setN] = useState(0);
      return <><button onClick={() => setN(n + 1)}>pai {n}</button><Vizinho /><MessageInput onSend={enviar} classNames={classes} /></>;
    }
    render(<Tela />);
    entrada = 0;
    for (let i = 1; i <= 100; i++) act(() => mudar(i));
    fireEvent.click(botao(/^pai/));
    expect(entrada).toBe(0);
    vizinho = 0;
    digitar("a");
    digitar("ab");
    expect(vizinho).toBe(0);
    expect(entrada).toBeLessThanOrEqual(4);
  });
  it("textos, ícone, ações e atributos do campo se trocam", () => {
    render(<MessageInput onSend={() => {}} onVoice={() => {}} labels={{ send: "Mandar", voice: "Ditar" }} sendIcon={<svg data-testid="icone" />} actions={<button>Fonte</button>} actionsEnd={<button>Modelo</button>} placeholder="Escreva" inputProps={{ id: "msg", spellCheck: false }} appearance="flat" data-testid="raiz" />);
    expect(botao("Mandar")).toContainElement(screen.getByTestId("icone"));
    expect(botao("Ditar")).toBeInTheDocument();
    expect(screen.getAllByRole("button").map(b => b.textContent || b.getAttribute("aria-label"))).toEqual(["Fonte", "Modelo", "Ditar", "Mandar"]);
    expect(campo()).toHaveAttribute("placeholder", "Escreva");
    expect(campo().id).toBe("msg");
    expect(screen.getByTestId("raiz").dataset.appearance).toBe("flat");
  });
  it("o anexo pode ser desenhado pela tela", () => {
    render(<MessageInput onSend={() => {}} defaultValue={{ ...vazio, attachments: [{ id: "a", name: "a.pdf", ref: 1 }] }} renderAttachment={(a, { remove }) => <button onClick={remove}>tirar {a.name}</button>} />);
    fireEvent.click(botao("tirar a.pdf"));
    expect(screen.queryByText("tirar a.pdf")).toBeNull();
  });
  it("o rascunho do servidor já sai no HTML", () => {
    expect(renderToString(<MessageInput onSend={() => {}} defaultValue={{ ...vazio, text: "linha 1\nlinha 2" }} />)).toContain("linha 1\nlinha 2</textarea>");
  });
});

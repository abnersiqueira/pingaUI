import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ControlChoice, ControlPanel, ControlRange, ControlSection, ControlToggle, type ControlPanelProps } from "../src/componentes/control-panel/ControlPanel";
import { provarContrato } from "./apoio-contrato";

/** Uma resposta do servidor que o teste decide quando e como chega. */
function servidor() {
  const pedidos: { valor: unknown; ok: () => Promise<void>; falha: (motivo?: string) => Promise<void> }[] = [];
  const enviar = vi.fn((valor: unknown) => new Promise<void>((resolve, reject) => {
    pedidos.push({ valor, ok: () => act(async () => { resolve(); }), falha: motivo => act(async () => { reject(motivo ? new Error(motivo) : new TypeError("Failed to fetch")); }) });
  }));
  return { enviar, pedidos };
}
const densidades = [{ value: "confortavel", label: "Confortável" }, { value: "compacta", label: "Compacta" }];
const contas = [{ value: "suporte", label: "Suporte", description: "(11) 4000-0001" }, { value: "vendas", label: "Vendas", description: "(11) 4000-0002" }];

function Ajustes({ som = () => {}, volume = () => {}, conta = () => {}, ...props }: Partial<ControlPanelProps> & { som?: (v: boolean) => unknown; volume?: (v: number) => unknown; conta?: (v: string) => unknown }) {
  const [ligado, setLigado] = useState(true), [nivel, setNivel] = useState(60), [densidade, setDensidade] = useState("confortavel"), [de, setDe] = useState("suporte"), [noite, setNoite] = useState(false);
  return (
    <>
      <button>antes</button>
      <ControlPanel label="Ajustes rápidos" {...props}>
        <ControlToggle label="Som" checked={ligado} onCheckedChange={v => { const r = som(v); if (r instanceof Promise) return r.then(() => setLigado(v)); setLigado(v); }} />
        <ControlRange label="Volume" value={nivel} format={v => `${v}%`} onValueCommit={v => { const r = volume(v); if (r instanceof Promise) return r.then(() => setNivel(v)); setNivel(v); }} />
        <ControlChoice label="Densidade" options={densidades} value={densidade} onValueChange={setDensidade} />
        <ControlSection value="noite" label="Modo noturno" valueText="22:00 às 7:00" checked={noite} onCheckedChange={setNoite}>
          <ControlToggle label="Silenciar avisos" checked onCheckedChange={() => {}} />
        </ControlSection>
        <ControlSection value="conta" label="Conta de envio" valueText={contas.find(c => c.value === de)!.label}>
          <ControlChoice list label="Conta de envio" options={contas} value={de} onValueChange={v => { const r = conta(v); if (r instanceof Promise) return r.then(() => setDe(v)); setDe(v); }} />
        </ControlSection>
      </ControlPanel>
      <button>depois</button>
    </>
  );
}
const chave = (name: string) => screen.getByRole("switch", { name });
const abre = (name: RegExp) => screen.getByRole("button", { name });
/** Sem ponto na tela: para o jsdom, todos os cliques de ponteiro caem no mesmo lugar, e o painel ignora o segundo. */
const clicar = async (el: HTMLElement) => { fireEvent.click(el); };
const painel = () => screen.getByRole("group", { name: "Ajustes rápidos" });

describe("ControlPanel", () => {
  provarContrato("ControlPanel", extras => (
    <ControlPanel label="Ajustes" {...extras} defaultSection="a"><ControlSection value="a" label="Conta">texto</ControlSection></ControlPanel>
  ), []);
  provarContrato("ControlToggle", extras => <ControlPanel label="Ajustes"><ControlToggle label="Som" icon={<svg />} checked onCheckedChange={() => {}} {...extras} /></ControlPanel>, ["icon", "label", "value", "control"]);
  provarContrato("ControlRange", extras => <ControlPanel label="Ajustes"><ControlRange label="Volume" value={3} {...extras} /></ControlPanel>, ["label", "value", "control"]);
  provarContrato("ControlChoice", extras => <ControlPanel label="Ajustes"><ControlChoice label="Tema" value="a" valueText="hoje" options={[{ value: "a", label: "A" }]} onValueChange={() => {}} {...extras} /></ControlPanel>, ["label", "value", "control"]);
  provarContrato("ControlSection", extras => <ControlPanel label="Ajustes"><ControlSection value="a" label="Conta" valueText="x" {...extras}>texto</ControlSection></ControlPanel>, ["label", "value"]);

  it("a seção aberta aceita classe por parte", async () => {
    render(<ControlPanel label="Ajustes" defaultSection="a" classNames={{ section: "s", back: "v", title: "t" }}><ControlSection value="a" label="Conta">texto</ControlSection></ControlPanel>);
    expect(await screen.findByRole("group", { name: "Conta" })).toHaveClass("s");
    expect(abre(/Voltar/)).toHaveClass("v");
    expect(document.querySelector(".t")).toHaveTextContent("Conta");
  });

  it("rótulo e valor escritos em cada linha", () => {
    render(<Ajustes />);
    expect(painel()).toHaveTextContent("SomLigado");
    expect(painel()).toHaveTextContent("Volume60%");
    expect(abre(/Conta de envio/)).toHaveTextContent("Suporte");
  });

  it("tocar no nome também alterna", async () => {
    const pessoa = userEvent.setup();
    render(<Ajustes />);
    await pessoa.click(screen.getByText("Som"));
    expect(chave("Som")).not.toBeChecked();
    expect(painel()).toHaveTextContent("SomDesligado");
  });

  it("alternar e abrir são dois alvos", async () => {
    const pessoa = userEvent.setup();
    render(<Ajustes />);
    await clicar(chave("Modo noturno"));
    expect(chave("Modo noturno")).toBeChecked();
    expect(screen.queryByRole("button", { name: "Voltar" })).toBeNull();
    await clicar(abre(/^Modo noturno/));
    expect(abre(/Voltar/)).toBeInTheDocument();
    expect(chave("Silenciar avisos")).toBeChecked();
  });

  it("Tab anda entre os blocos; as setas só valem na faixa e na escolha", async () => {
    const pessoa = userEvent.setup();
    render(<Ajustes />);
    screen.getByText("antes").focus();
    const passos: string[] = [];
    for (let i = 0; i < 8; i++) { await pessoa.tab(); const foco = document.activeElement!; passos.push(foco.getAttribute("role") ?? foco.textContent!); }
    expect(passos).toEqual(["switch", "slider", "Confortável", expect.stringMatching(/^Modo noturno/), "switch", expect.stringMatching(/^Conta de envio/), "depois", expect.anything()]);
    chave("Som").focus();
    await pessoa.keyboard("{ArrowDown}{ArrowRight}{End}");
    expect(chave("Som")).toHaveFocus();
    screen.getByRole("slider").focus();
    await pessoa.keyboard("{ArrowRight}{ArrowUp}");
    expect(screen.getByRole("slider")).toHaveFocus();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "62");
    await pessoa.tab();
    await pessoa.keyboard("{ArrowRight}");
    expect(abre(/Compacta/)).toHaveFocus();
    expect(abre(/Compacta/)).toHaveAttribute("aria-pressed", "true");
    // Volta ao começo dentro da própria escolha, sem passar ao bloco vizinho.
    await pessoa.keyboard("{ArrowRight}");
    expect(abre(/Confortável/)).toHaveFocus();
  });

  describe("seção", () => {
    it("troca o conteúdo no lugar, foca a opção escolhida e volta para quem abriu", async () => {
      const pessoa = userEvent.setup();
      render(<Ajustes />);
      abre(/Conta de envio/).focus();
      await pessoa.keyboard("{Enter}");
      expect(screen.getByRole("group", { name: "Conta de envio" })).toBeInTheDocument();
      expect(screen.queryByRole("switch", { name: "Som" })).toBeNull();
      expect(screen.getByRole("radio", { name: /Suporte/ })).toHaveFocus();
      await clicar(abre(/Voltar/));
      expect(abre(/Conta de envio/)).toHaveFocus();
      expect(chave("Som")).toBeInTheDocument();
    });
    it("Esc volta uma vez e, parado na página, não faz mais nada", async () => {
      const pessoa = userEvent.setup(), mudou = vi.fn();
      render(<Ajustes onSectionChange={mudou} />);
      await clicar(abre(/Conta de envio/));
      await pessoa.keyboard("{Escape}");
      expect(abre(/Conta de envio/)).toHaveFocus();
      await pessoa.keyboard("{Escape}");
      expect(mudou.mock.calls).toEqual([["conta"], [null]]);
    });
    it("se a seção aberta some, o painel volta sozinho e o foco não cai na página", async () => {
      const pessoa = userEvent.setup();
      const Tela = ({ tem }: { tem: boolean }) => <ControlPanel label="Ajustes"><ControlToggle label="Som" checked onCheckedChange={() => {}} />{tem ? <ControlSection value="a" label="Conta"><button>dentro</button></ControlSection> : null}</ControlPanel>;
      const { rerender } = render(<Tela tem />);
      await clicar(abre(/Conta/));
      expect(screen.getByText("dentro")).toHaveFocus();
      rerender(<Tela tem={false} />);
      expect(chave("Som")).toBeInTheDocument();
      expect(document.body).not.toHaveFocus();
    });
    it("aberta de fora, sem o foco no painel, não puxa o foco", () => {
      const { rerender } = render(<Ajustes section={null} />);
      screen.getByText("antes").focus();
      rerender(<Ajustes section="conta" />);
      expect(screen.getByRole("radiogroup")).toBeInTheDocument();
      expect(screen.getByText("antes")).toHaveFocus();
    });
  });

  describe("mudança que depende do servidor", () => {
    it("mostra o valor novo na hora, diz que está aplicando e confirma", async () => {
      const { enviar, pedidos } = servidor();
      render(<Ajustes som={enviar} />);
      fireEvent.click(chave("Som"));
      expect(chave("Som")).not.toBeChecked();
      expect(await screen.findByText("Aplicando…")).toBeInTheDocument();
      expect(chave("Som")).toHaveAttribute("aria-busy", "true");
      await pedidos[0]!.ok();
      await waitFor(() => expect(painel()).toHaveTextContent("SomDesligado"));
      expect(chave("Som")).not.toHaveAttribute("aria-busy");
      expect(chave("Som")).not.toBeChecked();
    });
    it("se falha, volta ao valor com o motivo, avisa quem ouve e some na próxima mudança", async () => {
      const { enviar, pedidos } = servidor();
      render(<Ajustes som={enviar} />);
      fireEvent.click(chave("Som"));
      await pedidos[0]!.falha("O servidor de voz está fora do ar.");
      expect(chave("Som")).toBeChecked();
      expect(chave("Som")).toHaveAccessibleDescription("Não mudou. O servidor de voz está fora do ar.");
      expect(screen.getByRole("status")).toHaveTextContent("Som: Não mudou. O servidor de voz está fora do ar.");
      fireEvent.click(chave("Som"));
      expect(painel()).not.toHaveTextContent("Não mudou");
      await pedidos[1]!.ok();
      expect(chave("Som")).not.toBeChecked();
    });
    it("mensagem técnica do navegador não aparece", async () => {
      const { enviar, pedidos } = servidor();
      render(<Ajustes som={enviar} />);
      fireEvent.click(chave("Som"));
      await pedidos[0]!.falha();
      expect(painel()).not.toHaveTextContent("fetch");
      expect(painel()).toHaveTextContent("Não mudou. Tente de novo.");
    });
    it("volta mesmo quando quem usa já tinha trocado o valor antes da resposta", async () => {
      const { enviar, pedidos } = servidor();
      const Apressado = () => { const [v, setV] = useState(true); return <ControlPanel label="Ajustes rápidos"><ControlToggle label="Som" checked={v} onCheckedChange={n => { setV(n); return enviar(n); }} /></ControlPanel>; };
      render(<Apressado />);
      fireEvent.click(chave("Som"));
      await pedidos[0]!.falha("Sem conexão.");
      expect(chave("Som")).toBeChecked();
      fireEvent.click(chave("Som"));
      await pedidos[1]!.ok();
      expect(chave("Som")).not.toBeChecked();
    });
    it("três mudanças seguidas: espera a primeira e manda só a última", async () => {
      const { enviar, pedidos } = servidor();
      render(<Ajustes som={enviar} />);
      for (let i = 0; i < 4; i++) fireEvent.click(chave("Som"));
      expect(chave("Som")).toBeChecked();
      fireEvent.click(chave("Som"));
      expect(enviar.mock.calls).toEqual([[false]]);
      fireEvent.click(chave("Som"));
      await pedidos[0]!.ok();
      await waitFor(() => expect(enviar.mock.calls).toEqual([[false], [true]]));
      await pedidos[1]!.ok();
      expect(chave("Som")).toBeChecked();
    });
    it("a faixa só manda ao confirmar, volta na falha e devolve o valor a quem ouve", async () => {
      const { enviar, pedidos } = servidor(), ouvir = vi.fn();
      const pessoa = userEvent.setup();
      render(<ControlPanel label="Ajustes rápidos"><ControlRange label="Volume" value={60} onValueChange={ouvir} onValueCommit={enviar} /></ControlPanel>);
      screen.getByRole("slider").focus();
      await pessoa.keyboard("{ArrowRight}");
      expect(enviar.mock.calls).toEqual([[61]]);
      expect(painel()).toHaveTextContent("Volume61");
      await pedidos[0]!.falha("Sem conexão.");
      expect(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "60");
      expect(ouvir.mock.calls).toEqual([[61], [60]]);
    });
    it("fechar o painel ou trocar de seção não perde a resposta", async () => {
      const { enviar, pedidos } = servidor(), pessoa = userEvent.setup();
      render(<StrictMode><Ajustes trigger={<button>Ajustar</button>} conta={enviar} /></StrictMode>);
      await clicar(screen.getByText("Ajustar"));
      await clicar(abre(/Conta de envio/));
      await clicar(screen.getByRole("radio", { name: /Vendas/ }));
      await pessoa.keyboard("{Escape}{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await pedidos[0]!.falha("A conta Vendas está desconectada.");
      expect(screen.getByRole("status")).toHaveTextContent("A conta Vendas está desconectada.");
      await clicar(screen.getByText("Ajustar"));
      await clicar(abre(/Conta de envio/));
      expect(screen.getByRole("radio", { name: /Suporte/ })).toBeChecked();
      expect(screen.getByRole("dialog")).toHaveTextContent("A conta Vendas está desconectada.");
      // Já vista: na próxima vez, não aparece mais.
      await pessoa.keyboard("{Escape}{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await clicar(screen.getByText("Ajustar"));
      await clicar(abre(/Conta de envio/));
      expect(screen.getByRole("dialog")).not.toHaveTextContent("desconectada");
    });
  });

  it("bloqueado por política: motivo escrito, continua no Tab e não muda", async () => {
    const mudar = vi.fn(), pessoa = userEvent.setup();
    render(
      <ControlPanel label="Ajustes rápidos">
        <ControlToggle label="Gravar chamadas" checked lockedReason="Definido pela empresa" onCheckedChange={mudar} />
        <ControlRange label="Volume" value={40} lockedReason="Definido pela central" onValueCommit={mudar} />
        <ControlChoice label="Tema" options={densidades} value="compacta" lockedReason="Definido pela marca" onValueChange={mudar} />
      </ControlPanel>,
    );
    await pessoa.tab();
    expect(chave("Gravar chamadas")).toHaveFocus();
    expect(chave("Gravar chamadas")).toHaveAttribute("aria-disabled", "true");
    expect(chave("Gravar chamadas")).toHaveAccessibleDescription("Definido pela empresa");
    await pessoa.keyboard(" ");
    await pessoa.click(screen.getByText("Gravar chamadas"));
    expect(screen.getByRole("slider")).toHaveAttribute("aria-disabled", "true");
    // Sem controle: o valor em texto, com o motivo.
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Compacta")).toBeInTheDocument();
    expect(mudar).not.toHaveBeenCalled();
  });

  it("misto: escrito, sem opção marcada, e o primeiro toque liga tudo", () => {
    const ligar = vi.fn();
    render(
      <ControlPanel label="Ajustes rápidos">
        <ControlToggle label="Avisos" checked={false} mixed valueText="Misto: 2 de 5 filas" onCheckedChange={ligar} />
        <ControlRange label="Volume" value={40} mixed />
        <ControlChoice label="Densidade" options={densidades} value="compacta" mixed onValueChange={() => {}} />
      </ControlPanel>,
    );
    expect(chave("Avisos")).toHaveAccessibleDescription("Misto: 2 de 5 filas");
    expect(screen.getAllByText("Misto")).toHaveLength(2);
    expect(within(screen.getByRole("group", { name: "Densidade" })).queryByRole("button", { pressed: true })).toBeNull();
    fireEvent.click(chave("Avisos"));
    expect(ligar).toHaveBeenCalledWith(true);
  });

  it("aberto de um botão: Esc volta da seção antes de fechar, e reabre no começo", async () => {
    const pessoa = userEvent.setup();
    render(<Ajustes trigger={<button>Ajustar</button>} />);
    await clicar(screen.getByText("Ajustar"));
    expect(screen.getByRole("dialog", { name: "Ajustes rápidos" })).toBeInTheDocument();
    await clicar(abre(/Conta de envio/));
    await pessoa.keyboard("{Escape}");
    expect(abre(/Conta de envio/)).toHaveFocus();
    await clicar(abre(/Conta de envio/));
    await pessoa.click(screen.getByText("depois"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await clicar(screen.getByText("Ajustar"));
    expect(chave("Som")).toBeInTheDocument();
    await pessoa.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByText("Ajustar")).toHaveFocus());
  });

  it("todos os textos podem mudar", async () => {
    const { enviar, pedidos } = servidor();
    render(<Ajustes som={enviar} labels={{ on: "On", off: "Off", applying: "Saving…", failed: "Not saved.", retry: "Try again.", back: "Back" }} section="conta" />);
    expect(abre(/Back/)).toBeInTheDocument();
    fireEvent.click(document.querySelector<HTMLElement>("[role=switch]")!);
    await pedidos[0]!.falha();
    expect(screen.getByRole("status")).toHaveTextContent("Som: Not saved. Try again.");
  });

  it("resposta imediata: depois dela, a linha segue o que muda por fora", async () => {
    let mudar!: (v: boolean) => void;
    const Tela = () => { const [ligado, setLigado] = useState(false); mudar = setLigado; return <ControlPanel label="Ajustes"><ControlToggle label="Som" checked={ligado} onCheckedChange={async v => { await Promise.resolve(); setLigado(v); }} /></ControlPanel>; };
    render(<Tela />);
    await act(async () => { fireEvent.click(chave("Som")); });
    expect(chave("Som")).toBeChecked();
    act(() => mudar(false));
    expect(chave("Som")).not.toBeChecked();
    act(() => mudar(true));
    act(() => mudar(false));
    expect(chave("Som")).not.toBeChecked();
  });
  it("o servidor grava outro valor: vale o dele, agora e depois", async () => {
    let mudar!: (v: string) => void;
    const Tela = () => { const [d, setD] = useState("confortavel"); mudar = setD; return <ControlPanel label="Ajustes"><ControlChoice label="Densidade" options={[...densidades, { value: "media", label: "Média" }]} value={d} onValueChange={async () => { await Promise.resolve(); setD("media"); }} /></ControlPanel>; };
    render(<Tela />);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Compacta" })); });
    expect(screen.getByRole("button", { name: "Média" })).toHaveAttribute("aria-pressed", "true");
    act(() => mudar("confortavel"));
    expect(screen.getByRole("button", { name: "Confortável" })).toHaveAttribute("aria-pressed", "true");
  });
  it("Esc no meio do arraste solta a faixa, que volta a seguir o valor", () => {
    const { rerender } = render(<ControlPanel label="Ajustes"><ControlRange label="Brilho" value={50} /></ControlPanel>);
    const faixa = screen.getByRole("slider"), trilho = faixa.closest<HTMLElement>("[data-slider]")!;
    Object.assign(HTMLElement.prototype, { setPointerCapture() {} });
    fireEvent.pointerDown(trilho, { pointerId: 1, button: 0, isPrimary: true, clientX: 0.8 });
    expect(faixa).toHaveAttribute("aria-valuenow", "80");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(faixa).toHaveAttribute("aria-valuenow", "50");
    rerender(<ControlPanel label="Ajustes"><ControlRange label="Brilho" value={30} /></ControlPanel>);
    expect(faixa).toHaveAttribute("aria-valuenow", "30");
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { createPortal } from "react-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionButton, Dialog, Toaster, toast } from "../src";

describe("Dialog", () => {
  it("leva o foco para dentro, fecha no Escape e devolve o foco", async () => {
    render(<Dialog trigger={<button>Abrir</button>} title="Excluir" description="Sem volta"><button>Ok</button></Dialog>);
    const trigger = screen.getByText("Abrir");
    await userEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Excluir" });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(dialog).toHaveAccessibleDescription("Sem volta");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("fechar durante um envio deixa a ação terminar, sem erro no console", async () => {
    const error = vi.spyOn(console, "error");
    const done = vi.fn();
    let finish!: () => void;
    render(
      <Dialog defaultOpen title="Salvar">
        <ActionButton onAction={async () => { await new Promise<void>(r => { finish = r; }); done(); }}>Gravar</ActionButton>
        <Dialog.Close asChild><button>Sair</button></Dialog.Close>
      </Dialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Gravar" }));
    await userEvent.click(screen.getByText("Sair"));
    expect(screen.queryByRole("dialog")).toBeNull();
    await act(async () => finish());
    expect(done).toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it.each([false, true])("controlada de fora e sem gatilho (autoFocus: %s): avisa ao fechar e devolve o foco a quem abriu", async autoFocus => {
    const onOpenChange = vi.fn();
    function Tela() {
      const [open, setOpen] = useState(false);
      return <><button onClick={() => setOpen(true)}>Abrir</button><Dialog open={open} onOpenChange={o => { onOpenChange(o); setOpen(o); }} title="Editar"><input autoFocus={autoFocus} /></Dialog></>;
    }
    render(<Tela />);
    await userEvent.click(screen.getByText("Abrir"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Abrir")).toHaveFocus();
  });

  it("se quem abriu saiu da página, o foco vai para o contêiner mais próximo", async () => {
    function Tela() {
      const [linhas, setLinhas] = useState(["Ana"]), [open, setOpen] = useState(false);
      return (
        <div tabIndex={-1} data-testid="lista">
          {linhas.map(nome => <p key={nome}><button onClick={() => setOpen(true)}>Excluir</button></p>)}
          <Dialog open={open} onOpenChange={setOpen} title="Excluir?"><button onClick={() => { setLinhas([]); setOpen(false); }}>Confirmar</button></Dialog>
        </div>
      );
    }
    render(<Tela />);
    await userEvent.click(screen.getByText("Excluir"));
    await userEvent.click(screen.getByText("Confirmar"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("lista")).toHaveFocus();
  });

  it("aberta de dentro de outra janela, volta a quem abriu, e não ao gatilho que está atrás dela", async () => {
    function Tela() {
      const [b, setB] = useState(false);
      return (
        <main>
          <Dialog title="A" defaultOpen><button onClick={() => setB(true)}>Detalhes</button></Dialog>
          <Dialog title="B" open={b} onOpenChange={setB} trigger={<button>Gatilho de B</button>} />
        </main>
      );
    }
    const { container } = render(<Tela />);
    await userEvent.click(screen.getByText("Detalhes"));
    expect(screen.getByRole("dialog", { name: "B" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "B" })).toBeNull();
    expect(screen.getByText("Detalhes")).toHaveFocus();
    expect(container).toHaveAttribute("aria-hidden", "true");
  });

  it("se nada mais recebe o foco, ele vai para a janela que continua aberta", async () => {
    function Tela() {
      const [confirma, setConfirma] = useState(false);
      return (
        <>
          <Dialog title="Editar" open onOpenChange={() => setConfirma(true)}><input aria-label="nome" /></Dialog>
          <Dialog title="Descartar?" open={confirma} onOpenChange={setConfirma} />
        </>
      );
    }
    render(<Tela />);
    act(() => (document.activeElement as HTMLElement).blur());
    await userEvent.click(document.querySelector<HTMLElement>("[data-state=open]")!); // o fundo
    expect(screen.getByRole("dialog", { name: "Descartar?" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Editar" })).toContainElement(document.activeElement as HTMLElement);
  });

  describe("com avisos", () => {
    afterEach(() => { act(() => toast.dismiss()); });
    it("Esc fecha a janela em que a pessoa está, e não o erro que chegou depois", async () => {
      render(<><Toaster /><Dialog title="Editar" defaultOpen><input aria-label="nome" autoFocus /></Dialog></>);
      act(() => { toast({ title: "Falhou", tone: "danger" }); });
      await userEvent.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.querySelector("li[data-state=open]")).toHaveTextContent("Falhou");
      await userEvent.keyboard("{Escape}");
      expect(document.querySelector("li[data-state=open]")).toHaveTextContent("Falhou");
    });
    it("Esc num menu que a janela abriu em outro ponto da página não fecha a janela", async () => {
      render(<><Toaster /><Dialog title="Editar" defaultOpen>{createPortal(<button data-testid="opcao">Opção</button>, document.body)}</Dialog></>);
      act(() => { toast({ title: "Falhou", tone: "danger" }); });
      fireEvent.keyDown(screen.getByTestId("opcao"), { key: "Escape" });
      expect(document.querySelector("[role=dialog]")).toHaveAttribute("data-state", "open");
    });
    it("aberta por um aviso, não devolve o foco à lista vazia, que pararia o tempo dos próximos", async () => {
      function Tela() {
        const [open, setOpen] = useState(false);
        return <><Toaster /><button onClick={() => toast({ title: "Nova", action: { label: "Ver", onAction: () => setOpen(true) } })}>Avisar</button><Dialog title="Detalhes" open={open} onOpenChange={setOpen} /></>;
      }
      render(<Tela />);
      await userEvent.click(screen.getByText("Avisar"));
      await userEvent.click(screen.getByRole("button", { name: "Ver" }));
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      expect(document.querySelector("[data-toast-list]")).not.toHaveFocus();
    });
  });

  it("aberta sem clique e sem nada em foco, devolve o foco ao gatilho, e não ao <body>", async () => {
    render(<Dialog trigger={<button>Abrir</button>} title="Novidades" defaultOpen />);
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("Abrir")).toHaveFocus();
  });

  it("Esc que só desiste de compor um caractere (229, no Safari) não fecha", async () => {
    render(<Dialog title="Editar" defaultOpen><input aria-label="nome" /></Dialog>);
    fireEvent.keyDown(screen.getByLabelText("nome"), { key: "Escape", keyCode: 229 });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("controlada: continua aberta se quem usa não mudar open", async () => {
    render(<Dialog open onOpenChange={() => {}} title="Editar" />);
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("Dialog com spotlight", () => {
  it.each([true, "p", { current: null }])("%o: sem a origem inteira à vista, o véu é o comum", async spotlight => {
    render(<p><Dialog trigger={<button>Excluir</button>} title="Excluir?" spotlight={spotlight}><button>Ok</button></Dialog></p>);
    screen.getByText("Excluir").focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // No jsdom nada tem tamanho: a origem não está à vista.
    expect(document.querySelector("[data-lit]")).toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("Excluir")).toHaveFocus();
  });
});

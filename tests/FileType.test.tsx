import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FileType, fileExtension, fileFamily } from "../src";

it.each([
  ["foto.JPEG", "jpeg"], ["backup.tar.gz", "gz"], ["áudio de 12.12.ogg", "ogg"], ["https://a.com/b/nota.pdf?v=1#fim", "pdf"], ["C:\\docs\\nota.pdf", "pdf"],
  ["arquivo", ""], [".env", ""], ["fim.", ""], ["", ""], ["C:\\pasta.x\\nota", ""], ["Contrato v1. versão final", ""], ["Relatório 12.2026", ""],
])("a extensão de %j é %j", (nome, extensao) => { expect(fileExtension(nome)).toBe(extensao); });

it.each([
  ["a.pdf", "document"], ["a.xlsx", "sheet"], ["a.pptx", "slides"], ["a.heic", "image"], ["a.ogg", "audio"], ["a.mp4", "video"], ["a.rar", "archive"], ["a.tsx", "code"], ["a.xyz", "other"], ["a", "other"], ["a.constructor", "other"],
])("a família de %s é %s", (nome, familia) => { expect(fileFamily(nome)).toBe(familia); });

describe("FileType", () => {
  it("diz o tipo pelo nome do arquivo ou pela extensão", () => {
    const { rerender } = render(<FileType name="nota.pdf" />);
    expect(screen.getByRole("img", { name: "Arquivo PDF" })).toHaveTextContent("PDF");
    rerender(<FileType extension=".XLSX" />);
    expect(screen.getByRole("img", { name: "Arquivo XLSX" })).toHaveAttribute("data-family", "sheet");
    rerender(<FileType name="LEIAME" />);
    expect(screen.getByRole("img", { name: "Arquivo" })).toHaveTextContent("");
  });

  it("extensão comprida é cortada só na tela, e label vazio vira decoração", () => {
    const { rerender, container } = render(<FileType name="a.sketchup" />);
    expect(screen.getByRole("img", { name: "Arquivo SKETCHUP" })).toHaveTextContent("SKET");
    rerender(<FileType name="nota.pdf" label="" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

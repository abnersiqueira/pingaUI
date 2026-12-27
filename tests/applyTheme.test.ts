import { afterEach, describe, expect, it } from "vitest";
import { applyTheme } from "../src";

const html = document.documentElement;
afterEach(() => { for (const { name } of [...html.attributes]) html.removeAttribute(name); });

describe("applyTheme", () => {
  it("escreve só o que recebeu", () => {
    html.dataset.theme = "light";
    applyTheme({ accent: "coral" });
    expect({ ...html.dataset }).toEqual({ theme: "light", accent: "coral" });
  });
  it("escreve tema, destaque e densidade, sem deixar a marca da troca", () => {
    applyTheme({ theme: "light", accent: "violet", density: "compact" });
    expect({ ...html.dataset }).toEqual({ theme: "light", accent: "violet", density: "compact" });
  });
});

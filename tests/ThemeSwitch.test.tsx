import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeSwitch } from "../src";

describe("ThemeSwitch", () => {
  it("pede o outro tema, e o nome diz qual virá", () => {
    const onThemeChange = vi.fn();
    const { rerender } = render(<ThemeSwitch theme="dark" onThemeChange={onThemeChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Usar tema claro" }));
    expect(onThemeChange).toHaveBeenLastCalledWith("light");
    rerender(<ThemeSwitch theme="light" onThemeChange={onThemeChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Usar tema escuro" }));
    expect(onThemeChange).toHaveBeenLastCalledWith("dark");
  });
  it("aceita outro nome", () => {
    render(<ThemeSwitch theme="dark" onThemeChange={() => {}} label="Mudar aparência" />);
    expect(screen.getByRole("button", { name: "Mudar aparência" })).toBeInTheDocument();
  });
});

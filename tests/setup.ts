import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());

// jsdom não calcula layout nem tem ResizeObserver.
class Observer { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver ??= Observer as unknown as typeof ResizeObserver;
// O virtualizador lê clientHeight para saber quantas linhas cabem; no jsdom é sempre 0.
Object.defineProperties(HTMLElement.prototype, {
  clientHeight: { configurable: true, get: () => 480 },
  clientWidth: { configurable: true, get: () => 800 },
});

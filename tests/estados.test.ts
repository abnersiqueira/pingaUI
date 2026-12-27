import { describe, expect, it } from "vitest";
import { actionReducer, type ActionState } from "../src/estados/acao";
import { dataState } from "../src/estados/dados";

const s = (status: ActionState["status"]): ActionState => ({ status });

describe("estado de ação", () => {
  it.each([
    ["idle", { type: "start" }, "pending"],
    ["pending", { type: "resolve" }, "success"],
    ["pending", { type: "reject", error: 1 }, "error"],
    ["pending", { type: "cancel" }, "idle"],
    ["success", { type: "reset" }, "idle"],
    ["success", { type: "start" }, "success"],
    ["error", { type: "start" }, "pending"],
    ["error", { type: "reset" }, "idle"],
  ] as const)("%s + %o → %s", (from, event, to) => {
    expect(actionReducer(s(from), event).status).toBe(to);
  });

  it("guarda o erro", () => {
    expect(actionReducer(s("pending"), { type: "reject", error: "x" }).error).toBe("x");
  });

  it("ignora eventos fora de hora, devolvendo o mesmo objeto", () => {
    for (const [state, event] of [
      [s("pending"), { type: "start" }], [s("pending"), { type: "reset" }],
      [s("idle"), { type: "resolve" }], [s("idle"), { type: "cancel" }], [s("error"), { type: "resolve" }],
    ] as const) expect(actionReducer(state, event)).toBe(state);
  });
});

describe("estado de dados", () => {
  it.each([
    [{ rows: undefined, loading: true }, "loading"],
    [{ rows: undefined, loading: false }, "empty"],
    [{ rows: [], loading: false }, "empty"],
    [{ rows: [], loading: true }, "loading"],
    [{ rows: undefined, loading: false, error: "x" }, "error"],
    [{ rows: [1], loading: false }, "ready"],
    [{ rows: [1], loading: true }, "refreshing"],
  ] as const)("%o → %s", (input, status) => {
    expect(dataState({ ...input, rows: input.rows as unknown[] | undefined }).status).toBe(status);
  });

  it("falha de atualização mantém os dados", () => {
    expect(dataState({ rows: [1], loading: false, error: "x" })).toEqual({ status: "ready", refreshError: "x" });
  });
});

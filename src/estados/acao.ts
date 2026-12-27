export type ActionStatus = "idle" | "pending" | "success" | "error";
export interface ActionState { status: ActionStatus; error?: unknown }
export type ActionEvent =
  | { type: "start" }
  | { type: "resolve" }
  | { type: "reject"; error: unknown }
  | { type: "cancel" }
  | { type: "reset" };

/** Transições da spec. Evento fora de hora devolve o mesmo objeto. */
export function actionReducer(state: ActionState, event: ActionEvent): ActionState {
  const pending = state.status === "pending";
  switch (event.type) {
    // Do sucesso só se volta a parado: um segundo clique logo após a resposta não repete o envio.
    case "start": return pending || state.status === "success" ? state : { status: "pending" };
    case "resolve": return pending ? { status: "success" } : state;
    case "reject": return pending ? { status: "error", error: event.error } : state;
    case "cancel": return pending ? { status: "idle" } : state;
    case "reset": return pending || state.status === "idle" ? state : { status: "idle" };
  }
}

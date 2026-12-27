export type DataStatus = "loading" | "empty" | "error" | "ready" | "refreshing";
export interface DataState { status: DataStatus; refreshError?: unknown }

export function dataState({ rows, loading, error }: { rows: unknown[] | undefined; loading: boolean; error?: unknown }): DataState {
  if (rows?.length) {
    if (loading) return { status: "refreshing" };
    return error ? { status: "ready", refreshError: error } : { status: "ready" };
  }
  if (loading) return { status: "loading" };
  return { status: error ? "error" : "empty" };
}

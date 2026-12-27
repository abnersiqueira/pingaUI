import { useEffect, useLayoutEffect } from "react";

/** No servidor, o React 18 avisa a cada useLayoutEffect. */
export const useIsoLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

import type { Ref } from "react";

/** Uma ref só, para um nó que a peça e quem a usa querem alcançar. */
export const juntarRefs = <T,>(...refs: (Ref<T> | undefined)[]) => (no: T | null) => {
  for (const ref of refs) if (typeof ref === "function") ref(no); else if (ref) ref.current = no;
};

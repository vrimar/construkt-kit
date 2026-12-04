import type { ReactNode } from "react";

import { FieldContext, FieldsetContext } from "./FieldContext";

export function OutsideField({ children }: { children?: ReactNode }) {
  return (
    <FieldsetContext value={null}>
      <FieldContext value={null}>{children}</FieldContext>
    </FieldsetContext>
  );
}

import { useFieldFocusControl } from "./FieldContext";
import {
  type FieldControlState,
  type FieldControlStateOptions,
  useFieldControlState,
} from "./useFieldControlState";

export interface UseFieldControlOptions extends FieldControlStateOptions {
  /** Focuses the control. The field's label calls it, since a label's `htmlFor` reaches only native controls. */
  focus?: (() => void) | undefined;
}

/**
 * Joins a control built outside the kit, such as a code editor, to the enclosing `Field`: its id,
 * label, messages and states, the control's own options winning. Render `id`, `aria-labelledby`
 * from `labelId`, `aria-describedby` from `describedBy` and `aria-invalid` from `invalid`.
 */
export function useFieldControl({ focus, ...options }: UseFieldControlOptions): FieldControlState {
  useFieldFocusControl(focus);
  return useFieldControlState(options);
}

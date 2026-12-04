import type { ComponentProps } from "react";

import { createSlotRecipeContext } from "#styled-system/jsx";
import { significanceLetters } from "#styled-system/recipes";

import { useLocale } from "../../primitives/locale";
import { renderable } from "../../primitives/render";

const { withProvider, withContext } = createSlotRecipeContext(significanceLetters);

const StyledRoot = withProvider(renderable.span, "root");
const Letters = withContext(renderable.span, "letters");
const Description = withContext(renderable.span, "description");

export interface SignificanceLettersTranslations {
  /** What a screen reader hears instead of the letters. @default "significantly different from A and B" */
  description?: ((list: string, letters: readonly string[]) => string) | undefined;
}

export interface SignificanceLettersProps extends Omit<
  ComponentProps<typeof StyledRoot>,
  "children"
> {
  /** The columns this value differs from significantly, one letter each: `"AB"` or `["A", "B"]`. */
  letters: string | readonly string[];
  translations?: SignificanceLettersTranslations | undefined;
}

/**
 * The letters of the columns a value differs from significantly, set small after it. The slot
 * keeps `--significance-w` (2ch) even when empty, so values line up down a column.
 */
export function SignificanceLetters({ letters, translations, ...props }: SignificanceLettersProps) {
  const { locale } = useLocale();
  const list =
    typeof letters === "string"
      ? Array.from(new Intl.Segmenter(locale).segment(letters), ({ segment }) => segment)
      : letters;
  const joined = new Intl.ListFormat(locale, { type: "conjunction" }).format(list);
  const describe =
    translations?.description ?? ((names: string) => `significantly different from ${names}`);
  return (
    <StyledRoot {...props}>
      {list.length > 0 && (
        <>
          <Letters aria-hidden>{list.join("")}</Letters>
          <Description> {describe(joined, list)}</Description>
        </>
      )}
    </StyledRoot>
  );
}

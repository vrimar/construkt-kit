import { type PaletteKey, type Theme, solveContrast } from "./generate";
import { contrast, deltaE, hexToOklch } from "./oklch";
import { PALETTES, type PaletteName } from "./palettes";

/** Series hues in the order charts assign them, chosen for the widest gap between neighbours under colour-blind vision. */
export const CATEGORICAL: readonly PaletteName[] = [
  "blue",
  "orange",
  "teal",
  "purple",
  "red",
  "cyan",
  "yellow",
  "pink",
];

export const SCALE_STEPS = 7;
const MIDPOINT = (SCALE_STEPS + 1) / 2;

const MARK_RATIO: Record<Theme, number> = { light: 3.2, dark: 5.2 };
const SEQUENTIAL_RATIOS = [1.12, 1.45, 2.05, 2.75, 4.6, 7.5, 11];
const DIVERGING_ARM_RATIOS = [1.45, 2.6, 5.5];
const MIDPOINT_RATIO = 1.1;
const SCALE_CHROMA: Record<Theme, [nearSurface: number, farthest: number]> = {
  light: [0.9, 0.9],
  dark: [0.4, 0.9],
};

const SEQUENTIAL_HUE: PaletteName = "blue";
const DIVERGING_HUES = { low: "red", high: "blue" } as const satisfies Record<string, PaletteName>;

interface ChartInputs {
  theme: Theme;
  bg: string;
  neutral: PaletteKey;
  brand: PaletteKey;
  ink: string;
}

export function chartColors({
  theme,
  bg,
  neutral,
  brand,
  ink,
}: ChartInputs): Record<string, string> {
  const solve = (key: PaletteKey, ratio: number, weight = 1) =>
    solveContrast(key, bg, theme, ratio, weight);
  const label = (fill: string) => (contrast(ink, fill) >= contrast(bg, fill) ? ink : bg);
  const out: Record<string, string> = {};
  CATEGORICAL.forEach((hue, i) => {
    out[`chart.categorical.${i + 1}`] = solve(PALETTES[hue], MARK_RATIO[theme]);
  });
  out["chart.emphasis"] = solve(brand, MARK_RATIO[theme]);
  out["chart.muted"] = solve(neutral, MARK_RATIO[theme]);

  const scale = (name: string, fills: string[]) =>
    fills.forEach((fill, i) => {
      out[`chart.${name}.${i + 1}`] = fill;
      out[`chart.${name}.${i + 1}.fg`] = label(fill);
    });
  const [near, far] = SCALE_CHROMA[theme];
  const ramp = (hue: PaletteName, ratios: readonly number[]) =>
    ratios.map((ratio, i) =>
      solve(PALETTES[hue], ratio, near + ((far - near) * i) / (ratios.length - 1)),
    );
  scale("sequential", ramp(SEQUENTIAL_HUE, SEQUENTIAL_RATIOS));
  scale("diverging", [
    ...ramp(DIVERGING_HUES.low, DIVERGING_ARM_RATIOS).reverse(),
    solve(neutral, MIDPOINT_RATIO, 0.5),
    ...ramp(DIVERGING_HUES.high, DIVERGING_ARM_RATIOS),
  ]);
  return out;
}

const BAND: Record<Theme, [number, number]> = { light: [0.43, 0.78], dark: [0.48, 0.7] };
const CHROMA_FLOOR = 0.1;
const CVD_MIN = 8;
const TYPICAL_MIN = 15;
const ALL_PAIRS_SLOTS = 3;
const STEP_MIN_DL = 0.06;

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Checks the series and scale colours against the data-viz rules that contrast alone doesn't cover. */
export function chartFailures(colors: Record<Theme, Record<string, string>>): string[] {
  const failures: string[] = [];
  for (const theme of Object.keys(colors) as Theme[]) {
    const c = colors[theme];
    const series = range(CATEGORICAL.length).map((n) => `chart.categorical.${n}`);
    for (const name of series) {
      const [l, chroma] = hexToOklch(c[name]);
      const [lo, hi] = BAND[theme];
      if (l < lo || l > hi)
        failures.push(`${theme}: ${name} lightness ${l.toFixed(2)} is outside ${lo}–${hi}`);
      if (chroma < CHROMA_FLOOR)
        failures.push(`${theme}: ${name} chroma ${chroma.toFixed(3)} reads as grey`);
    }
    const pairs = series.flatMap((a, i) =>
      series
        .slice(i + 1)
        .filter((_, k) => k === 0 || i + 1 + k < ALL_PAIRS_SLOTS)
        .map((b) => [a, b]),
    );
    for (const [a, b] of pairs) {
      const typical = deltaE(c[a], c[b]);
      const cvd = Math.min(deltaE(c[a], c[b], "protan"), deltaE(c[a], c[b], "deutan"));
      if (typical < TYPICAL_MIN)
        failures.push(
          `${theme}: ${a} and ${b} are ΔE ${typical.toFixed(1)} apart, needs ${TYPICAL_MIN}`,
        );
      if (cvd < CVD_MIN)
        failures.push(
          `${theme}: ${a} and ${b} are ΔE ${cvd.toFixed(1)} apart to a dichromat, needs ${CVD_MIN}`,
        );
    }
    const ramps = [
      range(SCALE_STEPS).map((n) => `chart.sequential.${n}`),
      range(MIDPOINT).map((n) => `chart.diverging.${MIDPOINT + 1 - n}`),
      range(MIDPOINT).map((n) => `chart.diverging.${MIDPOINT - 1 + n}`),
    ];
    const recede = theme === "light" ? 1 : -1;
    for (const ramp of ramps) {
      const lightness = ramp.map((name) => hexToOklch(c[name])[0]);
      for (let i = 1; i < ramp.length; i++) {
        const step = (lightness[i - 1] - lightness[i]) * recede;
        if (step < STEP_MIN_DL)
          failures.push(
            `${theme}: ${ramp[i]} is ΔL ${step.toFixed(3)} from ${ramp[i - 1]}, needs ${STEP_MIN_DL} away from the surface`,
          );
      }
    }
  }
  return failures;
}

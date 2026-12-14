// Letter-spacing for canvas text that also works where the canvas has no
// `letterSpacing` (Safari before 18.4, i.e. iPhones on iOS 18.3 or older).
// The editor shows text with CSS letter-spacing, which every browser supports,
// but the print file is drawn on a canvas in the customer's own browser.
// Without a fallback, a spaced title came out tight in the print file from an
// older iPhone, unlike the preview the customer approved.

type SpacingContext = Pick<CanvasRenderingContext2D, "measureText" | "fillText">;

export type CanvasSpacing = {
  /** Width of the text with the spacing, as canvas/CSS count it (after every character). */
  width: (text: string) => number;
  /** Draw the text from x (textAlign "left"), with the spacing. */
  fill: (text: string, x: number, y: number) => void;
};

/** Apply `letterPx` of letter-spacing to `ctx`, natively when the canvas
 *  supports it and otherwise by drawing one character at a time. */
export function canvasSpacing(ctx: SpacingContext, letterPx: number): CanvasSpacing {
  const native = "letterSpacing" in ctx;
  if (native && letterPx !== 0) {
    (ctx as SpacingContext & { letterSpacing: string }).letterSpacing = `${letterPx.toFixed(2)}px`;
  }
  if (native || letterPx === 0) {
    return {
      width: (text) => ctx.measureText(text).width,
      fill: (text, x, y) => ctx.fillText(text, x, y),
    };
  }
  return {
    width: (text) => ctx.measureText(text).width + letterPx * [...text].length,
    fill: (text, x, y) => {
      let cx = x;
      for (const ch of text) {
        ctx.fillText(ch, cx, y);
        cx += ctx.measureText(ch).width + letterPx;
      }
    },
  };
}

// Gives the browser Inter before the first paint. Loaded from CSS, even from inside the stylesheet,
// a font is ready a moment later, and on a refresh the text is drawn in another font and then moves.
// This has to be a plain script in the head, so the page waits for it.
document.fonts.add(new FontFace("Inter", Uint8Array.from(atob("FONT_DATA"), (c) => c.charCodeAt(0)), {
  weight: "100 900",
  unicodeRange: "FONT_RANGE",
}));

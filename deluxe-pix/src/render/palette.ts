// "#B8CC66" → { r: 184, g: 204, b: 102 }
function hexToRGB(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16); // "B8" → 184
  const g = parseInt(hex.slice(3, 5), 16); // "CC" → 204
  const b = parseInt(hex.slice(5, 7), 16); // "66" → 102
  return { r, g, b };
}

export function buildPaletteLUT(palette: string[]): Uint8Array {
  // 256 colours × 4 values each (R, G, B, A)
  const lut = new Uint8Array(256 * 4);

  palette.forEach((hex, index) => {
    const { r, g, b } = hexToRGB(hex);
    const start = index * 4; // colour 0 starts at 0, colour 1 at 4, colour 2 at 8…

    lut[start]     = r;
    lut[start + 1] = g;
    lut[start + 2] = b;
    lut[start + 3] = 255; // fully opaque
  });

  return lut;
}
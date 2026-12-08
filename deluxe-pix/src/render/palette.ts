export function buildPaletteLUT(palette: string[]): Uint8Array
{
  // 256 colours × 4 values each (red, green, blue, alpha)
  const lut = new Uint8Array(256 * 4);

  for (let index = 0; index < palette.length; index++)
  {
    const hex = palette[index]; // for example "#B8CC66"

    // Read each two-character pair as a base-16 number: "B8" → 184
    const red = parseInt(hex.slice(1, 3), 16);
    const green = parseInt(hex.slice(3, 5), 16);
    const blue = parseInt(hex.slice(5, 7), 16);

    // Colour 0 starts at position 0, colour 1 at 4, colour 2 at 8…
    const start = index * 4;

    lut[start] = red;
    lut[start + 1] = green;
    lut[start + 2] = blue;
    lut[start + 3] = 255; // fully opaque
  }

  return lut;
}
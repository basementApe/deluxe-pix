import { hslToRgb, toHexPair } from './color';

// The FreeColor chart: 16 columns × 16 rows, the same grid size as the palette.
// Column 0 holds greys from black to white; columns 1–15 hold hues 24° apart (red, orange, … magenta).
// Each row is one lightness step: dark at the top, light at the bottom.
const columnCount = 16;
const rowCount = 16;

function buildFreeColorChart(): string[]
{
  const chart: string[] = [];

  for (let row = 0; row < rowCount; row++)
  {
    for (let column = 0; column < columnCount; column++)
    {
      let rgb: number[];

      if (column === 0 && row === 0)
      {
        // Position 0 stands for transparency, like palette slot 0. Its colour is never shown.
        rgb = [0, 0, 0];
      }
      else if (column === 0)
      {
        // Greys: black in row 1, white in the last row (row 0 is the transparent cell)
        const lightness = (row - 1) / (rowCount - 2) * 100;
        rgb = hslToRgb(0, 0, lightness);
      }
      else
      {
        // Colours: the column decides the hue. Lightness stays between black and white,
        // because the grey column already has those, and full black or white would repeat in every column.
        const hue = (column - 1) * 24;
        const lightness = (row + 1) / (rowCount + 1) * 100;
        rgb = hslToRgb(hue, 50, lightness);
      }

      chart.push('#' + toHexPair(rgb[0]) + toHexPair(rgb[1]) + toHexPair(rgb[2]));
    }
  }

  return chart;
}

// Built once when the app starts; it never changes
export const freeColorChart = buildFreeColorChart();
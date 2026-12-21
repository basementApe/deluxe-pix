import { rgbToLab } from './color';
import type { LabColor } from './color';
import { buildPaletteLUT } from './render/palette';

// How much a difference in colour counts compared with a difference in lightness.
// 0.5 = equally much. This becomes the slider you planned.
const colorWeight = 0.5;

// The whole palette in OKLab. Entry 5 is the colour in slot 5.
export function buildLabPalette(palette: string[]): LabColor[]
{
  const paletteLookup = buildPaletteLUT(palette);
  const labPalette: LabColor[] = [];

  for (let slot = 0; slot < palette.length; slot++)
  {
    const start = slot * 4;
    labPalette.push(rgbToLab(paletteLookup[start], paletteLookup[start + 1], paletteLookup[start + 2]));
  }

  return labPalette;
}

// How different two colours look: 0 = the same, larger = further apart
function getColorDistance(first: LabColor, second: LabColor): number
{
  const lightnessDifference = first.lightness - second.lightness;
  const greenRedDifference = first.greenRed - second.greenRed;
  const blueYellowDifference = first.blueYellow - second.blueYellow;

  // Squared, so negative differences count too, and big ones count extra
  const lightnessPart = lightnessDifference * lightnessDifference;
  const colorPart = greenRedDifference * greenRedDifference + blueYellowDifference * blueYellowDifference;

  return (1 - colorWeight) * lightnessPart + colorWeight * colorPart;
}

export function findNearestSlot(target: LabColor, labPalette: LabColor[]): number
{
    let bestDistance = Infinity;
    let bestSlot = 1;

    for (let color = 1; color < labPalette.length; color++)
    {
        const currentColorDistance = getColorDistance(labPalette[color], target);

        if (currentColorDistance < bestDistance)
        {
            bestDistance = currentColorDistance;
            bestSlot = color;
        }
    }
    return bestSlot;
}
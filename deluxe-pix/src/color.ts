export interface HslColor
{
  hue: number;         // 0–359: position on the colour wheel, in degrees
  saturation: number;  // 0–100: from grey to full colour
  lightness: number;   // 0–100: from black, through the pure colour (at 50), to white
}

export interface HsvColor
{
  hue: number;         // 0–359: position on the colour wheel, in degrees
  saturation: number;  // 0–100: from white/grey to full colour
  value: number;       // 0–100: from black to the brightest version of the colour
}


// ---------- Shared by HSL and HSV ----------

// Hue is worked out the same way in HSL and HSV.
// Takes channels as 0–1 and returns whole degrees from 0 to 359. Greys get 0.
function calculateHue(redFraction: number, greenFraction: number, blueFraction: number): number
{
  const largest = Math.max(redFraction, greenFraction, blueFraction);
  const smallest = Math.min(redFraction, greenFraction, blueFraction);
  const chroma = largest - smallest;

  // Greys have no hue
  if (chroma === 0)
  {
    return 0;
  }

  // The strongest channel decides which part of the wheel we're in
  // (red around 0°, green around 120°, blue around 240°).
  // The other two channels decide how far from that centre.
  let hue = 0;

  if (largest === redFraction)
  {
    hue = 60 * ((greenFraction - blueFraction) / chroma);
  }
  else if (largest === greenFraction)
  {
    hue = 60 * ((blueFraction - redFraction) / chroma + 2);
  }
  else
  {
    hue = 60 * ((redFraction - greenFraction) / chroma + 4);
  }

  // Reds with more blue than green come out just below 0°: wrap them round to 300–359°
  if (hue < 0)
  {
    hue = hue + 360;
  }

  // 359.6 would round to 360, which is the same as 0
  let roundedHue = Math.round(hue);

  if (roundedHue === 360)
  {
    roundedHue = 0;
  }

  return roundedHue;
}

// Builds 0–255 RGB from:
//   hue:    0–359
//   chroma: the gap between the strongest and weakest channel, 0–1
//   lift:   how far the weakest channel sits above 0, 0–1
function buildRgb(hue: number, chroma: number, lift: number): number[]
{
  // Which sixth of the colour wheel the hue is in, from 0 up to (not including) 6
  const sector = hue / 60;

  // The strength of the in-between channel
  const middle = chroma * (1 - Math.abs((sector % 2) - 1));

  let red = 0;
  let green = 0;
  let blue = 0;

  if (sector < 1)          // red → yellow
  {
    red = chroma;
    green = middle;
  }
  else if (sector < 2)     // yellow → green
  {
    red = middle;
    green = chroma;
  }
  else if (sector < 3)     // green → cyan
  {
    green = chroma;
    blue = middle;
  }
  else if (sector < 4)     // cyan → blue
  {
    green = middle;
    blue = chroma;
  }
  else if (sector < 5)     // blue → magenta
  {
    red = middle;
    blue = chroma;
  }
  else                     // magenta → red
  {
    red = chroma;
    blue = middle;
  }

  const rgb =
  [
    Math.round((red + lift) * 255),
    Math.round((green + lift) * 255),
    Math.round((blue + lift) * 255),
  ];

  return rgb;
}


// ---------- HSL ----------

// Converts 0–255 RGB to HSL, rounded to whole slider steps
export function rgbToHsl(red: number, green: number, blue: number): HslColor
{
  // The formulas work with 0–1 instead of 0–255
  const redFraction = red / 255;
  const greenFraction = green / 255;
  const blueFraction = blue / 255;

  const largest = Math.max(redFraction, greenFraction, blueFraction);
  const smallest = Math.min(redFraction, greenFraction, blueFraction);
  const chroma = largest - smallest;

  // Lightness is halfway between the strongest and the weakest channel
  const lightness = (largest + smallest) / 2;

  // Greys have no saturation
  let saturation = 0;

  if (chroma > 0)
  {
    saturation = chroma / (1 - Math.abs(2 * lightness - 1));
  }

  const result: HslColor =
  {
    hue: calculateHue(redFraction, greenFraction, blueFraction),
    saturation: Math.round(saturation * 100),
    lightness: Math.round(lightness * 100),
  };

  return result;
}

// Converts HSL back to 0–255 RGB, as [red, green, blue]
export function hslToRgb(hue: number, saturation: number, lightness: number): number[]
{
  const saturationFraction = saturation / 100;
  const lightnessFraction = lightness / 100;

  const chroma = (1 - Math.abs(2 * lightnessFraction - 1)) * saturationFraction;

  // Centre the channels around the lightness
  const lift = lightnessFraction - chroma / 2;

  return buildRgb(hue, chroma, lift);
}


// ---------- HSV ----------

// Converts 0–255 RGB to HSV, rounded to whole slider steps
export function rgbToHsv(red: number, green: number, blue: number): HsvColor
{
  const redFraction = red / 255;
  const greenFraction = green / 255;
  const blueFraction = blue / 255;

  const largest = Math.max(redFraction, greenFraction, blueFraction);
  const smallest = Math.min(redFraction, greenFraction, blueFraction);
  const chroma = largest - smallest;

  // Value is simply the strongest channel
  const value = largest;

  // Saturation: how far below the strongest channel the weakest one is, as a share of it.
  // Black has no saturation (and dividing by 0 would fail).
  let saturation = 0;

  if (largest > 0)
  {
    saturation = chroma / largest;
  }

  const result: HsvColor =
  {
    hue: calculateHue(redFraction, greenFraction, blueFraction),
    saturation: Math.round(saturation * 100),
    value: Math.round(value * 100),
  };

  return result;
}

// Converts HSV back to 0–255 RGB, as [red, green, blue]
export function hsvToRgb(hue: number, saturation: number, value: number): number[]
{
  const saturationFraction = saturation / 100;
  const valueFraction = value / 100;

  const chroma = valueFraction * saturationFraction;

  // The strongest channel must end up at exactly the value
  const lift = valueFraction - chroma;

  return buildRgb(hue, chroma, lift);
}

// Turns 0–255 into two hex digits: 5 → "05", 184 → "B8"
export function toHexPair(value: number): string
{
  return value.toString(16).padStart(2, '0').toUpperCase();
}


// ---------- OKLab ----------

// A colour where distance matches how different two colours look
export interface LabColor
{
  lightness: number;   // 0 (black) to 1 (white)
  greenRed: number;    // negative = greenish, positive = reddish
  blueYellow: number;  // negative = bluish, positive = yellowish
}

// Screens store brightness on a curve. This turns 0–255 into an actual amount of light, 0–1.
function channelToLight(channel: number): number
{
  const fraction = channel / 255;

  if (fraction <= 0.04045)
  {
    return fraction / 12.92;
  }

  return Math.pow((fraction + 0.055) / 1.055, 2.4);
}

// Converts 0–255 RGB to OKLab. The numbers are fixed parts of the OKLab standard.
export function rgbToLab(red: number, green: number, blue: number): LabColor
{
  const redLight = channelToLight(red);
  const greenLight = channelToLight(green);
  const blueLight = channelToLight(blue);

  // How strongly the eye's three kinds of colour receptors react (cbrt = cube root)
  const long = Math.cbrt(0.4122214708 * redLight + 0.5363325363 * greenLight + 0.0514459929 * blueLight);
  const medium = Math.cbrt(0.2119034982 * redLight + 0.6806995451 * greenLight + 0.1073969566 * blueLight);
  const short = Math.cbrt(0.0883024619 * redLight + 0.2817188376 * greenLight + 0.6299787005 * blueLight);

  const result: LabColor =
  {
    lightness: 0.2104542553 * long + 0.7936177850 * medium - 0.0040720468 * short,
    greenRed: 1.9779984951 * long - 2.4285922050 * medium + 0.4505937099 * short,
    blueYellow: 0.0259040371 * long + 0.7827717662 * medium - 0.8086757660 * short,
  };

  return result;
}

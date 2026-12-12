import type { Project } from './model';

export function createTestProject(): Project
{
  const width = 64;
  const height = 64;

  // Every pixel set to palette colour 1
  const background = new Uint8Array(width * height);

  // Every pixel 0, which means transparent
  const foreground = new Uint8Array(width * height);

  const project: Project =
  {
    width: width,
    height: height,
    transparentIndex: 0,
    palette:
    [
      '#000000', // 0: transparent slot (never drawn)
      '#000000',
      '#333355',
      '#444477',
      '#336699',
      '#5588BB',
      '#66AACC',
      '#FFFFFF',
      '#FFCC77',
      '#EE7755',
      '#BB3355',
      '#885544',
      '#553355',
      '#338877',
      '#33BB66',
      '#AAff77',
    ],
    frames:
    [
      {
        id: 'f1',
        delay: 100,
        layers:
        [
          {
            id: 'l1',
            name: 'Background',
            visible: true,
            opacity: 1,
            pixels: background,
            truecolor: null,
          },
          {
            id: 'l2',
            name: 'Layer 1',
            visible: true,
            opacity: 1,
            pixels: foreground,
            truecolor: null,
          },
        ],
      },
    ],
  };

  while (project.palette.length < 256)
  {
    project.palette.push('#000000');
  }

  return project;
}
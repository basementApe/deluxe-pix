import type { Project } from './model';

export function createTestProject(): Project
{
  const width = 64;
  const height = 64;

  // Every pixel set to palette colour 1
  const background = new Uint8Array(width * height);
  background.fill(1);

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
      '#AA9A90', // 1: background grey
      '#B8CC66', // 2: green
      '#1A1C2C',
      '#5D275D',
      '#B13E53',
      '#EF7D57',
      '#FFCD75',
      '#A7F070',
      '#38B764',
      '#257179',
      '#29366F',
      '#3B5DC9',
      '#41A6F6',
      '#73EFF7',
      '#F4F4F4',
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
            truecolor: new Uint8ClampedArray(width * height * 4),
          },
          {
            id: 'l2',
            name: 'Layer 1',
            visible: true,
            opacity: 1,
            pixels: foreground,
            truecolor: new Uint8ClampedArray(width * height * 4),
          },
        ],
      },
    ],
  };

  return project;
}
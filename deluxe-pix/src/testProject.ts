import type { Project } from './model';

export function createTestProject(): Project
{
  const width = 32;
  const height = 32;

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
      '#000000',
      '#AA9A90',
      '#B8CC66',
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
            pixels: background,
          },
          {
            id: 'l2',
            name: 'Layer 1',
            visible: true,
            pixels: foreground,
          },
        ],
      },
    ],
  };

  return project;
}
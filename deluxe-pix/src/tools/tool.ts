// Every tool has these three methods. The canvas calls them without needing
// to know which tool is active. x and y are image pixels, not screen pixels.
export interface Tool
{
  onPointerDown(x: number, y: number, button: 'primary' | 'secondary' ): void;
  onPointerMove(x: number, y: number): void;
  onPointerUp(): void;
}
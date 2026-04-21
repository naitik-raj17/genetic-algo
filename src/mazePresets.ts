export type MazePreset = "Simple" | "Room" | "Spiral" | "Dense";

const SIZE = 20;

const emptyGrid = (): number[][] => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));

const addBorder = (grid: number[][]): void => {
  for (let i = 0; i < SIZE; i += 1) {
    grid[0][i] = 1;
    grid[SIZE - 1][i] = 1;
    grid[i][0] = 1;
    grid[i][SIZE - 1] = 1;
  }
};

const simple = (): number[][] => {
  const g = emptyGrid();
  addBorder(g);
  for (let y = 2; y < SIZE - 2; y += 1) g[y][5] = 1;
  for (let y = 3; y < SIZE - 2; y += 1) g[y][11] = 1;
  g[8][5] = 0;
  g[14][11] = 0;
  return g;
};

const room = (): number[][] => {
  const g = emptyGrid();
  addBorder(g);
  for (let x = 3; x < SIZE - 3; x += 1) {
    g[4][x] = 1;
    g[SIZE - 5][x] = 1;
  }
  for (let y = 4; y < SIZE - 4; y += 1) {
    g[y][3] = 1;
    g[y][SIZE - 4] = 1;
  }
  g[4][9] = 0;
  g[SIZE - 5][10] = 0;
  return g;
};

const spiral = (): number[][] => {
  const g = emptyGrid();
  addBorder(g);
  for (let layer = 2; layer < 8; layer += 2) {
    for (let x = layer; x < SIZE - layer; x += 1) g[layer][x] = 1;
    for (let y = layer; y < SIZE - layer; y += 1) g[y][SIZE - layer - 1] = 1;
    for (let x = layer + 1; x < SIZE - layer; x += 1) g[SIZE - layer - 1][x] = 1;
    g[layer + 1][layer] = 0;
  }
  g[2][2] = 0;
  g[3][2] = 0;
  return g;
};

const dense = (): number[][] => {
  const g = emptyGrid();
  addBorder(g);
  for (let y = 2; y < SIZE - 2; y += 1) {
    for (let x = 2; x < SIZE - 2; x += 1) {
      if ((x + y) % 3 === 0) g[y][x] = 1;
    }
  }
  for (let i = 2; i < SIZE - 2; i += 1) {
    g[i][i] = 0;
    g[i][Math.max(1, SIZE - i - 1)] = 0;
  }
  return g;
};

export const PRESET_NAMES: MazePreset[] = ["Simple", "Room", "Spiral", "Dense"];

export const getPreset = (preset: MazePreset): number[][] => {
  switch (preset) {
    case "Room":
      return room();
    case "Spiral":
      return spiral();
    case "Dense":
      return dense();
    case "Simple":
    default:
      return simple();
  }
};

export const GRID_SIZE = SIZE;

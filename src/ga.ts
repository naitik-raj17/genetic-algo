export type Move = 0 | 1 | 2 | 3;
export type SelectionMethod = "tournament" | "roulette" | "rank";

export interface Point {
  x: number;
  y: number;
}

export interface Individual {
  genes: Move[];
  fitness: number;
  path: Point[];
  collisions: number;
  reachedGoal: boolean;
  endDistance: number;
  stepsTaken: number;
}

export interface GAConfig {
  populationSize: number;
  mutationRate: number;
  elitismCount: number;
  chromosomeLength: number;
  selectionMethod: SelectionMethod;
}

export interface GAState {
  generation: number;
  population: Individual[];
  best: Individual;
  avgFitness: number;
}

const MOVES: Point[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

const randomMove = (): Move => Math.floor(Math.random() * 4) as Move;

const manhattan = (a: Point, b: Point): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export const createRandomPopulation = (config: GAConfig): Move[][] =>
  Array.from({ length: config.populationSize }, () =>
    Array.from({ length: config.chromosomeLength }, randomMove),
  );

export const evaluatePopulation = (
  chromosomes: Move[][],
  grid: number[][],
  start: Point,
  goal: Point,
): Individual[] =>
  chromosomes
    .map((genes) => evaluateIndividual(genes, grid, start, goal))
    .sort((a, b) => b.fitness - a.fitness);

const evaluateIndividual = (genes: Move[], grid: number[][], start: Point, goal: Point): Individual => {
  const height = grid.length;
  const width = grid[0].length;
  let current = { ...start };
  const path: Point[] = [current];
  let collisions = 0;
  let reachedGoal = false;
  let stepsTaken = 0;

  for (let i = 0; i < genes.length; i += 1) {
    const delta = MOVES[genes[i]];
    const next = { x: current.x + delta.x, y: current.y + delta.y };
    const outside = next.x < 0 || next.x >= width || next.y < 0 || next.y >= height;
    const blocked = !outside && grid[next.y][next.x] === 1;

    if (outside || blocked) {
      collisions += 1;
      path.push(current);
      continue;
    }

    current = next;
    path.push(current);
    stepsTaken += 1;

    if (current.x === goal.x && current.y === goal.y) {
      reachedGoal = true;
      break;
    }
  }

  const endDistance = manhattan(current, goal);
  const fitness =
    (reachedGoal ? 1000 : 0) - 15 * endDistance - 0.5 * stepsTaken - collisions * 2;

  return { genes, fitness, path, collisions, reachedGoal, endDistance, stepsTaken };
};

export const nextGeneration = (
  previousPopulation: Individual[],
  config: GAConfig,
): Move[][] => {
  const next: Move[][] = [];

  for (let i = 0; i < config.elitismCount && i < previousPopulation.length; i += 1) {
    next.push([...previousPopulation[i].genes]);
  }

  while (next.length < config.populationSize) {
    const parentA = selectParent(previousPopulation, config.selectionMethod);
    const parentB = selectParent(previousPopulation, config.selectionMethod);
    const [childA, childB] = crossover(parentA.genes, parentB.genes);
    next.push(mutate(childA, config.mutationRate));
    if (next.length < config.populationSize) {
      next.push(mutate(childB, config.mutationRate));
    }
  }

  return next;
};

const selectParent = (population: Individual[], method: SelectionMethod): Individual => {
  if (method === "tournament") {
    let best = population[Math.floor(Math.random() * population.length)];
    for (let i = 0; i < 3; i += 1) {
      const candidate = population[Math.floor(Math.random() * population.length)];
      if (candidate.fitness > best.fitness) best = candidate;
    }
    return best;
  }

  if (method === "roulette") {
    const minFitness = population[population.length - 1].fitness;
    const offset = minFitness < 0 ? Math.abs(minFitness) + 1 : 0;
    const total = population.reduce((sum, p) => sum + p.fitness + offset, 0);
    let threshold = Math.random() * total;
    for (const individual of population) {
      threshold -= individual.fitness + offset;
      if (threshold <= 0) return individual;
    }
    return population[0];
  }

  const n = population.length;
  const rankSum = (n * (n + 1)) / 2;
  let threshold = Math.random() * rankSum;
  for (let i = 0; i < population.length; i += 1) {
    threshold -= n - i;
    if (threshold <= 0) return population[i];
  }
  return population[0];
};

const crossover = (a: Move[], b: Move[]): [Move[], Move[]] => {
  const point = Math.floor(Math.random() * (a.length - 1)) + 1;
  return [
    [...a.slice(0, point), ...b.slice(point)],
    [...b.slice(0, point), ...a.slice(point)],
  ];
};

const mutate = (genes: Move[], mutationRate: number): Move[] => {
  const mutated = [...genes];
  for (let i = 0; i < mutated.length; i += 1) {
    if (Math.random() < mutationRate) {
      mutated[i] = randomMove();
    }
  }
  return mutated;
};

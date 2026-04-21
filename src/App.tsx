import { useEffect, useMemo, useRef, useState } from "react";
import { FitnessChart } from "./FitnessChart";
import {
  createRandomPopulation,
  evaluatePopulation,
  nextGeneration,
  type GAConfig,
  type Individual,
  type SelectionMethod,
} from "./ga";
import { GRID_SIZE, getPreset, PRESET_NAMES, type MazePreset } from "./mazePresets";
import "./style.css";

const START = { x: 1, y: 1 };
const GOAL = { x: GRID_SIZE - 2, y: GRID_SIZE - 2 };

const initialConfig: GAConfig = {
  populationSize: 120,
  mutationRate: 0.08,
  elitismCount: 8,
  chromosomeLength: 80,
  selectionMethod: "tournament",
};

type RunState = "idle" | "running" | "paused";

interface HistoryPoint {
  generation: number;
  best: number;
  average: number;
}

function cloneGrid(grid: number[][]): number[][] {
  return grid.map((row) => [...row]);
}

function chromosomeText(individual: Individual): string {
  return individual.genes.join(",");
}

export default function App() {
  const [preset, setPreset] = useState<MazePreset>("Simple");
  const [grid, setGrid] = useState<number[][]>(() => getPreset("Simple"));
  const [config, setConfig] = useState<GAConfig>(initialConfig);
  const [population, setPopulation] = useState(() => createRandomPopulation(initialConfig));
  const [generation, setGeneration] = useState(0);
  const [runState, setRunState] = useState<RunState>("idle");
  const [editMode, setEditMode] = useState(false);
  const [drawWall, setDrawWall] = useState(true);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [explanation, setExplanation] = useState("");
  const animationRef = useRef<number | null>(null);

  const evaluated = useMemo(() => evaluatePopulation(population, grid, START, GOAL), [population, grid]);
  const best = evaluated[0];
  const averageFitness = useMemo(
    () => evaluated.reduce((sum, p) => sum + p.fitness, 0) / evaluated.length,
    [evaluated],
  );

  const populationPaths = useMemo(() => evaluated.slice(1, Math.min(40, evaluated.length)), [evaluated]);

  useEffect(() => {
    setHistory((prev) => [...prev.slice(-59), { generation, best: best.fitness, average: averageFitness }]);
  }, [generation, best.fitness, averageFitness]);

  useEffect(() => {
    if (runState !== "running") return;
    animationRef.current = window.setInterval(() => {
      stepGeneration();
    }, 90);
    return () => {
      if (animationRef.current) window.clearInterval(animationRef.current);
    };
  });

  const stepGeneration = () => {
    setPopulation((prev) => {
      const current = evaluatePopulation(prev, grid, START, GOAL);
      return nextGeneration(current, config);
    });
    setGeneration((g) => g + 1);
  };

  const resetSimulation = (nextGrid = grid, nextConfig = config) => {
    setPopulation(createRandomPopulation(nextConfig));
    setGeneration(0);
    setRunState("idle");
    setExplanation("");
    const first = evaluatePopulation(createRandomPopulation(nextConfig), nextGrid, START, GOAL);
    setHistory([{ generation: 0, best: first[0].fitness, average: first.reduce((s, i) => s + i.fitness, 0) / first.length }]);
  };

  const onPresetChange = (nextPreset: MazePreset) => {
    const nextGrid = getPreset(nextPreset);
    setPreset(nextPreset);
    setGrid(nextGrid);
    resetSimulation(nextGrid, config);
  };

  const updateConfig = <K extends keyof GAConfig>(key: K, value: GAConfig[K]) => {
    const next = { ...config, [key]: value };
    setConfig(next);
    resetSimulation(grid, next);
  };

  const explainState = () => {
    const recent = history.slice(-10);
    const bestTrend = recent.length > 1 ? recent[recent.length - 1].best - recent[0].best : 0;
    const avgTrend = recent.length > 1 ? recent[recent.length - 1].average - recent[0].average : 0;
    const converging = Math.abs(bestTrend) < 8 && Math.abs(avgTrend) < 8;
    const text = [
      `Best chromosome (${best.genes.length} genes): ${chromosomeText(best).slice(0, 180)}${best.genes.length > 30 ? "..." : ""}`,
      best.reachedGoal
        ? `It reaches the goal with ${best.stepsTaken} valid moves and ${best.collisions} collisions, so it benefits from the +1000 reward.`
        : `It does not reach the goal yet. Remaining Manhattan distance is ${best.endDistance}, which strongly penalizes fitness.`,
      `Fitness = ${best.fitness.toFixed(2)} (distance penalty: ${(-15 * best.endDistance).toFixed(1)}, step penalty: ${(-0.5 * best.stepsTaken).toFixed(1)}).`,
      converging
        ? "Population appears to be converging or stuck: best and average fitness changed very little recently."
        : "Population is still moving: fitness trends indicate active exploration.",
      `Mutation (${(config.mutationRate * 100).toFixed(1)}%) injects diversity, while single-point crossover recombines fit segments. Selection method "${config.selectionMethod}" currently drives parent pressure.`,
    ].join("\n");
    setExplanation(text);
  };

  const paintCell = (x: number, y: number) => {
    if (!editMode) return;
    if ((x === START.x && y === START.y) || (x === GOAL.x && y === GOAL.y)) return;
    setGrid((prev) => {
      const next = cloneGrid(prev);
      next[y][x] = drawWall ? 1 : 0;
      return next;
    });
  };

  return (
    <div className="app-shell">
      <header>
        <h1>Genetic Algorithm Robot Path Planner</h1>
        <p>Evolve movement chromosomes to navigate maze-like environments in real-time.</p>
      </header>

      <div className="layout">
        <section className="controls">
          <div className="panel-title">Controls</div>
          <label>
            Maze preset
            <select value={preset} onChange={(e) => onPresetChange(e.target.value as MazePreset)}>
              {PRESET_NAMES.map((name) => (
                <option value={name} key={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Selection
            <select
              value={config.selectionMethod}
              onChange={(e) => updateConfig("selectionMethod", e.target.value as SelectionMethod)}
            >
              <option value="tournament">Tournament</option>
              <option value="roulette">Roulette</option>
              <option value="rank">Rank</option>
            </select>
          </label>

          <label>
            Population size: {config.populationSize}
            <input
              type="range"
              min={20}
              max={400}
              step={10}
              value={config.populationSize}
              onChange={(e) => updateConfig("populationSize", Number(e.target.value))}
            />
          </label>
          <label>
            Mutation rate: {config.mutationRate.toFixed(2)}
            <input
              type="range"
              min={0.01}
              max={0.3}
              step={0.01}
              value={config.mutationRate}
              onChange={(e) => updateConfig("mutationRate", Number(e.target.value))}
            />
          </label>
          <label>
            Elitism: {config.elitismCount}
            <input
              type="range"
              min={1}
              max={Math.max(2, Math.floor(config.populationSize / 4))}
              step={1}
              value={config.elitismCount}
              onChange={(e) => updateConfig("elitismCount", Number(e.target.value))}
            />
          </label>
          <label>
            Chromosome length: {config.chromosomeLength}
            <input
              type="range"
              min={20}
              max={180}
              step={2}
              value={config.chromosomeLength}
              onChange={(e) => updateConfig("chromosomeLength", Number(e.target.value))}
            />
          </label>

          <div className="button-row">
            <button onClick={() => setRunState("running")}>Start</button>
            <button onClick={() => setRunState("paused")}>Pause</button>
            <button onClick={stepGeneration}>Step</button>
            <button onClick={() => resetSimulation()}>Reset</button>
          </div>
          <div className="button-row">
            <button onClick={() => setEditMode((v) => !v)} className={editMode ? "active" : ""}>
              Edit Mode
            </button>
            <button onClick={() => setDrawWall((v) => !v)}>{drawWall ? "Drawing Walls" : "Erasing Walls"}</button>
            <button onClick={explainState}>Explain Current State</button>
          </div>
        </section>

        <section className="maze-panel">
          <div className="panel-title">Generation {generation}</div>
          <div className="stats">
            <span>Best: {best.fitness.toFixed(2)}</span>
            <span>Average: {averageFitness.toFixed(2)}</span>
            <span>{best.reachedGoal ? "Goal reached" : `Distance: ${best.endDistance}`}</span>
          </div>
          <div className="maze-grid">
            {grid.map((row, y) =>
              row.map((cell, x) => {
                const onBestPath = best.path.some((p) => p.x === x && p.y === y);
                const inPopulationPath = populationPaths.some((ind) => ind.path.some((p) => p.x === x && p.y === y));
                const isStart = x === START.x && y === START.y;
                const isGoal = x === GOAL.x && y === GOAL.y;
                const className = [
                  "cell",
                  cell === 1 ? "wall" : "",
                  onBestPath ? "best-path" : "",
                  !onBestPath && inPopulationPath ? "population-path" : "",
                  isStart ? "start" : "",
                  isGoal ? "goal" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <div
                    key={`${x}-${y}`}
                    className={className}
                    onMouseDown={() => paintCell(x, y)}
                    onMouseEnter={(e) => {
                      if (e.buttons === 1) paintCell(x, y);
                    }}
                  />
                );
              }),
            )}
          </div>
          <div className="legend">
            <span className="legend-best">Best path</span>
            <span className="legend-pop">Population paths</span>
            <span className="legend-wall">Walls/collisions</span>
          </div>
        </section>

        <section className="side-panel">
          <FitnessChart data={history.length ? history : [{ generation: 0, best: 0, average: 0 }]} />
          <div className="explain-panel">
            <div className="panel-title">Explanation</div>
            <pre>{explanation || "Click 'Explain Current State' to generate a detailed analysis."}</pre>
          </div>
        </section>
      </div>
    </div>
  );
}

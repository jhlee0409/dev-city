import type { NormalizedRepoData } from '@/lib/github/normalizer';
import type { CityLayout, DistrictPosition } from './types';
import { generateInterDistrictRoads } from './road-connector';
import { DISTRICT_SIZE } from '@/lib/utils/constants';

/**
 * Calculates repository importance score for ranking.
 * Higher values indicate more important repositories.
 */
function calculateImportance(repo: NormalizedRepoData): number {
  return (
    repo.stars * 3 +
    repo.forks * 2 +
    repo.totalCommits * 0.1 +
    repo.activityScore
  );
}

/**
 * Checks if a position is within grid bounds.
 */
function isInBounds(x: number, y: number, gridSize: number): boolean {
  return x >= 0 && x < gridSize && y >= 0 && y < gridSize;
}

/**
 * Adds a position to the result if it's within bounds.
 */
function addPositionIfValid(
  result: Array<{ x: number; y: number }>,
  x: number,
  y: number,
  gridSize: number,
  maxPositions: number,
): void {
  if (result.length < maxPositions && isInBounds(x, y, gridSize)) {
    result.push({ x, y });
  }
}

/**
 * Moves in a direction for the specified number of steps.
 */
function moveInDirection(
  result: Array<{ x: number; y: number }>,
  position: { x: number; y: number },
  direction: 'right' | 'down' | 'left' | 'up',
  steps: number,
  gridSize: number,
  maxPositions: number,
): void {
  for (let i = 0; i < steps && result.length < maxPositions; i++) {
    if (direction === 'right') position.x++;
    else if (direction === 'down') position.y++;
    else if (direction === 'left') position.x--;
    else if (direction === 'up') position.y--;

    addPositionIfValid(result, position.x, position.y, gridSize, maxPositions);
  }
}

/**
 * Generates spiral placement order from center outward.
 * For a 4x4 grid, the order is:
 * 13 12 11 10
 * 14  3  2  9
 * 15  4  1  8
 * 16  5  6  7
 *
 * @returns Array of {x, y} grid coordinates in spiral order
 */
function spiralOrder(gridSize: number): Array<{ x: number; y: number }> {
  const result: Array<{ x: number; y: number }> = [];
  const center = Math.floor(gridSize / 2);
  const maxPositions = gridSize * gridSize;

  // Start at center
  result.push({ x: center, y: center });

  const position = { x: center, y: center };
  let steps = 1;

  while (result.length < maxPositions) {
    // Move right, then down
    moveInDirection(result, position, 'right', steps, gridSize, maxPositions);
    moveInDirection(result, position, 'down', steps, gridSize, maxPositions);

    steps++;

    // Move left, then up
    moveInDirection(result, position, 'left', steps, gridSize, maxPositions);
    moveInDirection(result, position, 'up', steps, gridSize, maxPositions);

    steps++;
  }

  return result;
}

/**
 * Sorts repositories by importance score in descending order.
 */
function sortReposByImportance(repos: NormalizedRepoData[]): NormalizedRepoData[] {
  return [...repos].sort((a, b) => calculateImportance(b) - calculateImportance(a));
}

/**
 * Calculates the grid size needed to fit all repositories.
 */
function calculateGridSize(repoCount: number): number {
  return Math.ceil(Math.sqrt(repoCount));
}

/**
 * Creates district position entries from sorted repos and spiral positions.
 */
function createDistrictPositions(
  sortedRepos: NormalizedRepoData[],
  positions: Array<{ x: number; y: number }>,
): DistrictPosition[] {
  return sortedRepos.map((repo, index) => ({
    repoId: repo.id,
    gridX: positions[index].x,
    gridY: positions[index].y,
    districtSize: DISTRICT_SIZE,
  }));
}

/**
 * Calculates total city dimensions including districts and gaps.
 * Formula: gridSize * DISTRICT_SIZE + (gridSize - 1) * 1
 * Each district is DISTRICT_SIZE tiles, with 1-tile gaps between them.
 */
function calculateCityDimensions(gridSize: number): { width: number; height: number } {
  const dimension = gridSize * DISTRICT_SIZE + (gridSize - 1);
  return { width: dimension, height: dimension };
}

/**
 * Generates the city-level meta-grid layout by arranging districts in spiral order.
 * Most important repositories are placed near the center.
 */
export function generateMetaGrid(repos: NormalizedRepoData[]): CityLayout {
  // Sort repos by importance (descending)
  const sortedRepos = sortReposByImportance(repos);

  // Calculate grid dimensions
  const gridSize = calculateGridSize(sortedRepos.length);

  // Get spiral placement order
  const positions = spiralOrder(gridSize);

  // Create district positions
  const metaGrid = createDistrictPositions(sortedRepos, positions);

  // Calculate total dimensions
  const { width, height } = calculateCityDimensions(gridSize);

  // Generate inter-district roads
  const roads = generateInterDistrictRoads(metaGrid, gridSize);

  return {
    metaGrid,
    totalWidth: width,
    totalHeight: height,
    roads,
    generatedAt: new Date(),
  };
}

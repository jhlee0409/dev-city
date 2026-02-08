import type { NormalizedRepoData } from '@/lib/github/normalizer';
import type {
  CityAttributes,
  District,
  Tile,
  TileType,
  BuildingPlacement,
  DecorPlacement,
  BuildingType,
  DecorType,
  RoadHierarchy,
} from './types';
import { DISTRICT_SIZE } from '@/lib/utils/constants';
import { simpleHash } from '@/lib/utils/helpers';

// === Road Pattern Types ===
type RoadPattern =
  | 'cross'
  | 'ring'
  | 'grid'
  | 'H_shape'
  | 'L_shape'
  | 'T_junction'
  | 'boulevard'
  | 'spiral'
  | 'plaza_center';

// === Road Info ===
interface RoadInfo {
  roads: Set<string>;
  hierarchy: Map<string, RoadHierarchy>;  // key: "x,y", value: hierarchy level
}

// === Building Zone ===
interface BuildingZone {
  x: number;
  y: number;
  w: number;
  h: number;
  adjacentToRoad: boolean;
}

/**
 * Adds a horizontal road across the entire district width at the midpoint.
 */
function addHorizontalBackbone(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  size: number,
  mid: number,
): void {
  for (let x = 0; x < size; x++) {
    roads.add(`${x},${mid}`);
    hierarchy.set(`${x},${mid}`, 'collector');
  }
}

/**
 * Adds a vertical road across the entire district height at the midpoint.
 */
function addVerticalBackbone(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  size: number,
  mid: number,
): void {
  for (let y = 0; y < size; y++) {
    roads.add(`${mid},${y}`);
    hierarchy.set(`${mid},${y}`, 'collector');
  }
}

/**
 * Adds the backbone cross roads (horizontal + vertical through center).
 * This ensures district-to-district connectivity.
 */
function addBackboneCross(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  size: number,
): void {
  const mid = Math.floor(size / 2);
  addHorizontalBackbone(roads, hierarchy, size, mid);
  addVerticalBackbone(roads, hierarchy, size, mid);
}

/**
 * Generates a set of road positions for the given pattern within a size x size grid.
 * ALL patterns include the backbone cross (horizontal + vertical through mid) to
 * guarantee district-to-district connectivity. Each pattern adds 1-2 secondary roads.
 * Returns both the road set and a hierarchy map classifying each road tile.
 */
function generateRoadPattern(pattern: RoadPattern, size: number): RoadInfo {
  const roads = new Set<string>();
  const hierarchy = new Map<string, RoadHierarchy>();
  const mid = Math.floor(size / 2);

  // Add backbone cross for all patterns
  addBackboneCross(roads, hierarchy, size);

  // Add pattern-specific secondary roads
  addSecondaryRoads(roads, hierarchy, pattern, size, mid);

  return { roads, hierarchy };
}

/**
 * Adds a horizontal road segment at the specified y coordinate.
 */
function addHorizontalRoad(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  y: number,
  startX: number,
  endX: number,
  hierarchyLevel: RoadHierarchy,
): void {
  for (let x = startX; x <= endX; x++) {
    roads.add(`${x},${y}`);
    hierarchy.set(`${x},${y}`, hierarchyLevel);
  }
}

/**
 * Adds a vertical road segment at the specified x coordinate.
 */
function addVerticalRoad(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  x: number,
  startY: number,
  endY: number,
  hierarchyLevel: RoadHierarchy,
): void {
  for (let y = startY; y <= endY; y++) {
    roads.add(`${x},${y}`);
    hierarchy.set(`${x},${y}`, hierarchyLevel);
  }
}

/**
 * Adds a rectangular ring of roads.
 */
function addRing(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  mid: number,
  radius: number,
): void {
  addHorizontalRoad(roads, hierarchy, mid - radius, mid - radius, mid + radius, 'local');
  addHorizontalRoad(roads, hierarchy, mid + radius, mid - radius, mid + radius, 'local');
  addVerticalRoad(roads, hierarchy, mid - radius, mid - radius, mid + radius, 'local');
  addVerticalRoad(roads, hierarchy, mid + radius, mid - radius, mid + radius, 'local');
}

/**
 * Adds a 3x3 plaza in the center of the district.
 */
function addCentralPlaza(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  mid: number,
): void {
  for (let x = mid - 1; x <= mid + 1; x++) {
    for (let y = mid - 1; y <= mid + 1; y++) {
      roads.add(`${x},${y}`);
      hierarchy.set(`${x},${y}`, 'local');
    }
  }
}

/**
 * Adds secondary roads for the ring pattern.
 */
function addRingPattern(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  mid: number,
): void {
  addRing(roads, hierarchy, mid, 3);
}

/**
 * Adds secondary roads for the grid pattern.
 */
function addGridPattern(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  size: number,
  mid: number,
  buf: number,
): void {
  addHorizontalRoad(roads, hierarchy, mid - 4, buf, size - 1 - buf, 'local');
}

/**
 * Adds secondary roads for the H-shape pattern.
 */
function addHShapePattern(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  mid: number,
): void {
  addVerticalRoad(roads, hierarchy, mid - 4, mid - 3, mid + 3, 'local');
  addVerticalRoad(roads, hierarchy, mid + 4, mid - 3, mid + 3, 'local');
}

/**
 * Adds secondary roads for the L-shape pattern.
 */
function addLShapePattern(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  mid: number,
): void {
  addVerticalRoad(roads, hierarchy, mid + 3, mid, mid + 4, 'local');
}

/**
 * Adds secondary roads for the T-junction pattern.
 */
function addTJunctionPattern(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  mid: number,
): void {
  addVerticalRoad(roads, hierarchy, mid - 3, mid, mid + 4, 'local');
}

/**
 * Adds secondary roads for the boulevard pattern.
 */
function addBoulevardPattern(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  size: number,
  mid: number,
  buf: number,
): void {
  addHorizontalRoad(roads, hierarchy, mid - 2, buf, size - 1 - buf, 'local');
}

/**
 * Adds secondary roads for the spiral pattern.
 */
function addSpiralPattern(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  mid: number,
): void {
  addHorizontalRoad(roads, hierarchy, mid - 3, mid, mid + 4, 'local');
  addVerticalRoad(roads, hierarchy, mid + 4, mid - 3, mid, 'local');
}

/**
 * Adds pattern-specific secondary roads to the district.
 * Roads stay internal (2-tile buffer from edges) to avoid dead-ends at boundaries.
 */
function addSecondaryRoads(
  roads: Set<string>,
  hierarchy: Map<string, RoadHierarchy>,
  pattern: RoadPattern,
  size: number,
  mid: number,
): void {
  const buf = 2; // minimum distance from edge

  switch (pattern) {
    case 'cross':
      break; // Pure cross - backbone only
    case 'ring':
      addRingPattern(roads, hierarchy, mid);
      break;
    case 'grid':
      addGridPattern(roads, hierarchy, size, mid, buf);
      break;
    case 'H_shape':
      addHShapePattern(roads, hierarchy, mid);
      break;
    case 'L_shape':
      addLShapePattern(roads, hierarchy, mid);
      break;
    case 'T_junction':
      addTJunctionPattern(roads, hierarchy, mid);
      break;
    case 'boulevard':
      addBoulevardPattern(roads, hierarchy, size, mid, buf);
      break;
    case 'spiral':
      addSpiralPattern(roads, hierarchy, mid);
      break;
    case 'plaza_center':
      addCentralPlaza(roads, hierarchy, mid);
      break;
  }
}

/**
 * Selects a road pattern based on building type and repo name hash.
 */
function selectRoadPattern(buildingType: BuildingType, repoName: string): RoadPattern {
  const hash = simpleHash(repoName);
  const patterns: RoadPattern[] = [
    'cross', 'ring', 'grid', 'H_shape',
    'L_shape', 'T_junction', 'boulevard', 'spiral', 'plaza_center',
  ];

  // Some building types prefer certain patterns
  if (buildingType === 'monument' || buildingType === 'ruins') return 'plaza_center';
  if (buildingType === 'factory') return hash % 2 === 0 ? 'grid' : 'L_shape';
  if (buildingType === 'skyscraper') return 'boulevard';

  return patterns[hash % patterns.length];
}

/**
 * Creates a base tile at the specified position.
 */
function createBaseTile(x: number, y: number, type: TileType): Tile {
  return {
    type,
    x,
    y,
    assetKey: `tile_${type}`,
    rotation: 0,
    elevation: 0,
  };
}

/**
 * Initializes the tile grid with base tiles (roads and theme tiles).
 */
function initializeTileGrid(
  roads: Set<string>,
  tileTheme: TileType,
): Tile[][] {
  const tiles: Tile[][] = [];

  for (let y = 0; y < DISTRICT_SIZE; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < DISTRICT_SIZE; x++) {
      const isRoad = roads.has(`${x},${y}`);
      const type: TileType = isRoad ? 'road' : tileTheme;
      row.push(createBaseTile(x, y, type));
    }
    tiles.push(row);
  }

  return tiles;
}

/**
 * Calculates the 4-bit bitmask for a road tile based on neighbors.
 * Bits: N=1, E=2, S=4, W=8
 */
function calculateRoadBitmask(tiles: Tile[][], x: number, y: number): number {
  let bitmask = 0;

  // Check internal neighbors
  if (y > 0 && tiles[y - 1][x].type === 'road') bitmask |= 1; // North
  if (x < DISTRICT_SIZE - 1 && tiles[y][x + 1].type === 'road') bitmask |= 2; // East
  if (y < DISTRICT_SIZE - 1 && tiles[y + 1][x].type === 'road') bitmask |= 4; // South
  if (x > 0 && tiles[y][x - 1].type === 'road') bitmask |= 8; // West

  return bitmask;
}

/**
 * Adds edge connectivity to bitmask for tiles at district boundaries.
 * Edge tiles on the backbone roads assume neighbors exist outside the district.
 */
function addEdgeConnectivity(bitmask: number, x: number, y: number, mid: number): number {
  if (y === 0 && x === mid) bitmask |= 1; // Top edge center → N neighbor
  if (y === DISTRICT_SIZE - 1 && x === mid) bitmask |= 4; // Bottom edge → S neighbor
  if (x === 0 && y === mid) bitmask |= 8; // Left edge → W neighbor
  if (x === DISTRICT_SIZE - 1 && y === mid) bitmask |= 2; // Right edge → E neighbor

  return bitmask;
}

/**
 * Processes road tiles to add bitmask and hierarchy information.
 */
function processRoadTiles(
  tiles: Tile[][],
  hierarchy: Map<string, RoadHierarchy>,
): void {
  const mid = Math.floor(DISTRICT_SIZE / 2);

  for (let y = 0; y < DISTRICT_SIZE; y++) {
    for (let x = 0; x < DISTRICT_SIZE; x++) {
      const tile = tiles[y][x];
      if (tile.type !== 'road') continue;

      let bitmask = calculateRoadBitmask(tiles, x, y);
      bitmask = addEdgeConnectivity(bitmask, x, y, mid);

      tile.bitmask = bitmask;
      tile.roadHierarchy = hierarchy.get(`${x},${y}`) ?? 'local';
      tile.assetKey = 'tile_road';
    }
  }
}

/**
 * Generates a DISTRICT_SIZE x DISTRICT_SIZE tile grid from a road pattern.
 * Computes 4-bit bitmask and assigns road hierarchy for each road tile.
 * Returns both the tile grid and the road set for building placement.
 */
function generateTileGridWithRoads(
  roadPattern: RoadPattern,
  tileTheme: TileType,
): { roads: Set<string>; tiles: Tile[][] } {
  const { roads, hierarchy } = generateRoadPattern(roadPattern, DISTRICT_SIZE);
  const tiles = initializeTileGrid(roads, tileTheme);
  processRoadTiles(tiles, hierarchy);
  return { roads, tiles };
}

/**
 * Calculates the maximum width of non-road tiles starting at (x, y).
 */
function findMaxWidthAtRow(roads: Set<string>, x: number, y: number, size: number): number {
  let maxW = 0;
  for (let dx = 0; x + dx < size; dx++) {
    if (roads.has(`${x + dx},${y}`)) break;
    maxW = dx + 1;
  }
  return maxW;
}

/**
 * Extends a zone downward from (x, y) while maintaining minimum width.
 */
function extendZoneVertically(
  roads: Set<string>,
  x: number,
  y: number,
  size: number,
  minW: number,
  initialMaxW: number,
): { width: number; height: number } {
  let maxW = initialMaxW;
  let maxH = 1;

  for (let dy = 1; y + dy < size; dy++) {
    const rowWidth = findMaxWidthAtRow(roads, x, y + dy, size);
    if (rowWidth < minW) break;
    maxW = Math.min(maxW, rowWidth);
    maxH = dy + 1;
  }

  return { width: maxW, height: maxH };
}

/**
 * Checks if a zone at (x, y) with given dimensions is adjacent to any road.
 */
function isZoneAdjacentToRoad(
  roads: Set<string>,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      const cx = x + dx;
      const cy = y + dy;
      if (
        roads.has(`${cx - 1},${cy}`) ||
        roads.has(`${cx + 1},${cy}`) ||
        roads.has(`${cx},${cy - 1}`) ||
        roads.has(`${cx},${cy + 1}`)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Sorts zones with road-adjacent zones first, then by area (largest first).
 */
function sortZonesByPriority(zones: BuildingZone[]): BuildingZone[] {
  return zones.sort((a, b) => {
    if (a.adjacentToRoad !== b.adjacentToRoad) {
      return a.adjacentToRoad ? -1 : 1;
    }
    return (b.w * b.h) - (a.w * a.h);
  });
}

/**
 * Finds contiguous non-road rectangular zones that are at least minW x minH.
 * Zones adjacent to at least one road tile are preferred.
 * Returns sorted by area (largest first).
 */
function findBuildingZones(
  roads: Set<string>,
  size: number,
  minW: number,
  minH: number,
): BuildingZone[] {
  const zones: BuildingZone[] = [];
  const checked = new Set<string>();

  for (let y = 0; y <= size - minH; y++) {
    for (let x = 0; x <= size - minW; x++) {
      if (checked.has(`${x},${y}`)) continue;

      // Find max width at starting row
      const initialMaxW = findMaxWidthAtRow(roads, x, y, size);
      if (initialMaxW < minW) continue;

      // Extend downward while maintaining minimum width
      const { width, height } = extendZoneVertically(roads, x, y, size, minW, initialMaxW);

      if (width >= minW && height >= minH) {
        const adjacentToRoad = isZoneAdjacentToRoad(roads, x, y, width, height);
        zones.push({ x, y, w: width, h: height, adjacentToRoad });
      }
    }
  }

  return sortZonesByPriority(zones);
}

/**
 * Calculates desired building dimensions based on floor count.
 */
function calculateDesiredBuildingSize(floors: number): { width: number; height: number } {
  return {
    width: floors >= 3 ? 3 : 2,
    height: floors >= 3 ? 3 : 2,
  };
}

/**
 * Creates building metadata from repository data.
 */
function createBuildingMetadata(repo: NormalizedRepoData) {
  return {
    repoName: repo.name,
    language: repo.primaryLanguage,
    stars: repo.stars,
    description: repo.description,
  };
}

/**
 * Creates a BuildingPlacement object with the given parameters.
 */
function createBuildingPlacement(
  cityAttributes: CityAttributes,
  repo: NormalizedRepoData,
  x: number,
  y: number,
  width: number,
  height: number,
): BuildingPlacement {
  return {
    type: cityAttributes.buildingType,
    x,
    y,
    width,
    height,
    floors: cityAttributes.buildingFloors,
    assetKey: `building_${cityAttributes.buildingType}_${cityAttributes.buildingFloors}f`,
    metadata: createBuildingMetadata(repo),
  };
}

/**
 * Finds the zone closest to the district center using Manhattan distance.
 */
function findZoneClosestToCenter(zones: BuildingZone[]): BuildingZone {
  const center = Math.floor(DISTRICT_SIZE / 2);
  let bestZone = zones[0];
  let bestDist = Infinity;

  for (const zone of zones) {
    const zoneCenterX = zone.x + zone.w / 2;
    const zoneCenterY = zone.y + zone.h / 2;
    const dist = Math.abs(zoneCenterX - center) + Math.abs(zoneCenterY - center);
    if (dist < bestDist) {
      bestDist = dist;
      bestZone = zone;
    }
  }

  return bestZone;
}

/**
 * Attempts to place a building with fallback to 1x1 if needed.
 */
function tryPlaceBuildingWithFallback(
  roads: Set<string>,
  cityAttributes: CityAttributes,
  repo: NormalizedRepoData,
  desiredW: number,
  desiredH: number,
): BuildingPlacement | null {
  const zones = findBuildingZones(roads, DISTRICT_SIZE, desiredW, desiredH);

  if (zones.length === 0) {
    // Fallback to 1x1
    const fallbackZones = findBuildingZones(roads, DISTRICT_SIZE, 1, 1);
    if (fallbackZones.length === 0) return null;

    const zone = fallbackZones[0];
    return createBuildingPlacement(cityAttributes, repo, zone.x, zone.y, 1, 1);
  }

  const bestZone = findZoneClosestToCenter(zones);
  const width = Math.min(desiredW, bestZone.w);
  const height = Math.min(desiredH, bestZone.h);

  return createBuildingPlacement(cityAttributes, repo, bestZone.x, bestZone.y, width, height);
}

/**
 * Places the main building in the best available zone near the center.
 */
function placeMainBuilding(
  roads: Set<string>,
  cityAttributes: CityAttributes,
  repo: NormalizedRepoData,
): BuildingPlacement | null {
  const { width, height } = calculateDesiredBuildingSize(cityAttributes.buildingFloors);
  return tryPlaceBuildingWithFallback(roads, cityAttributes, repo, width, height);
}

/**
 * Marks all tiles occupied by a building as unavailable.
 */
function markBuildingAsOccupied(
  occupied: Set<string>,
  building: BuildingPlacement,
): void {
  for (let dy = 0; dy < building.height; dy++) {
    for (let dx = 0; dx < building.width; dx++) {
      occupied.add(`${building.x + dx},${building.y + dy}`);
    }
  }
}

/**
 * Creates an occupied tile set including roads and existing buildings.
 */
function createOccupiedSet(
  roads: Set<string>,
  mainBuilding: BuildingPlacement | null,
): Set<string> {
  const occupied = new Set(roads);
  if (mainBuilding) {
    markBuildingAsOccupied(occupied, mainBuilding);
  }
  return occupied;
}

/**
 * Places the auxiliary building if specified, avoiding the main building zone.
 */
function placeAuxiliaryBuilding(
  roads: Set<string>,
  cityAttributes: CityAttributes,
  repo: NormalizedRepoData,
  mainBuilding: BuildingPlacement | null,
): BuildingPlacement | null {
  if (!cityAttributes.auxiliaryBuilding) {
    return null;
  }

  const occupied = createOccupiedSet(roads, mainBuilding);
  const zones = findBuildingZones(occupied, DISTRICT_SIZE, 1, 1);
  if (zones.length === 0) return null;

  const zone = zones[0];

  return {
    type: cityAttributes.auxiliaryBuilding,
    x: zone.x,
    y: zone.y,
    width: 1,
    height: 1,
    floors: 1,
    assetKey: `building_${cityAttributes.auxiliaryBuilding}_1f`,
    metadata: createBuildingMetadata(repo),
  };
}

/**
 * Marks all building positions as used in the position set.
 */
function markBuildingPositionsAsUsed(
  usedPositions: Set<string>,
  buildings: BuildingPlacement[],
): void {
  for (const building of buildings) {
    markBuildingAsOccupied(usedPositions, building);
  }
}

/**
 * Checks if a tile position is available for decor placement.
 */
function isTileAvailableForDecor(
  tile: Tile,
  posKey: string,
  usedPositions: Set<string>,
): boolean {
  return (
    !usedPositions.has(posKey) &&
    tile.type !== 'road' &&
    tile.type !== 'plaza'
  );
}

/**
 * Checks if a tile is adjacent to any road tile.
 */
function isTileAdjacentToRoad(tiles: Tile[][], x: number, y: number): boolean {
  return (
    (x > 0 && tiles[y][x - 1].type === 'road') ||
    (x < DISTRICT_SIZE - 1 && tiles[y][x + 1].type === 'road') ||
    (y > 0 && tiles[y - 1][x].type === 'road') ||
    (y < DISTRICT_SIZE - 1 && tiles[y + 1][x].type === 'road')
  );
}

/**
 * Collects available tile positions for decor, prioritizing road-adjacent tiles.
 */
function collectAvailableDecorPositions(
  tiles: Tile[][],
  buildings: BuildingPlacement[],
): Array<{ x: number; y: number }> {
  const usedPositions = new Set<string>();
  markBuildingPositionsAsUsed(usedPositions, buildings);

  const adjacentToRoad: Array<{ x: number; y: number }> = [];
  const notAdjacentToRoad: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < DISTRICT_SIZE; y++) {
    for (let x = 0; x < DISTRICT_SIZE; x++) {
      const tile = tiles[y][x];
      const posKey = `${x},${y}`;

      if (!isTileAvailableForDecor(tile, posKey, usedPositions)) {
        continue;
      }

      const isAdjacent = isTileAdjacentToRoad(tiles, x, y);
      if (isAdjacent) {
        adjacentToRoad.push({ x, y });
      } else {
        notAdjacentToRoad.push({ x, y });
      }
    }
  }

  // Road-adjacent positions first, then others
  return [...adjacentToRoad, ...notAdjacentToRoad];
}

/**
 * Creates decor placements from types and available positions.
 */
function createDecorPlacements(
  decorTypes: DecorType[],
  availablePositions: Array<{ x: number; y: number }>,
): DecorPlacement[] {
  const placements: DecorPlacement[] = [];
  const count = Math.min(decorTypes.length, availablePositions.length);

  for (let i = 0; i < count; i++) {
    const pos = availablePositions[i];
    placements.push({
      type: decorTypes[i],
      x: pos.x,
      y: pos.y,
      assetKey: `decor_${decorTypes[i]}`,
    });
  }

  return placements;
}

/**
 * Places decor items on non-road, non-building tiles.
 * Prefers tiles adjacent to roads.
 */
function placeDecor(
  tiles: Tile[][],
  decorTypes: DecorType[],
  buildings: BuildingPlacement[],
): DecorPlacement[] {
  if (decorTypes.length === 0) {
    return [];
  }

  const availablePositions = collectAvailableDecorPositions(tiles, buildings);
  return createDecorPlacements(decorTypes, availablePositions);
}

/**
 * Generates a complete district from repository data and city attributes.
 */
export function generateDistrict(
  repo: NormalizedRepoData,
  cityAttributes: CityAttributes,
  position: { gridX: number; gridY: number },
): District {
  const roadPattern = selectRoadPattern(cityAttributes.buildingType, repo.name);
  const { roads, tiles } = generateTileGridWithRoads(roadPattern, cityAttributes.tileTheme);

  const buildings: BuildingPlacement[] = [];
  const mainBuilding = placeMainBuilding(roads, cityAttributes, repo);
  if (mainBuilding) {
    buildings.push(mainBuilding);
  }

  const auxiliary = placeAuxiliaryBuilding(roads, cityAttributes, repo, mainBuilding);
  if (auxiliary) {
    buildings.push(auxiliary);
  }

  const decor = placeDecor(tiles, cityAttributes.decor, buildings);

  return {
    repoId: repo.id,
    repoName: repo.name,
    gridX: position.gridX,
    gridY: position.gridY,
    tiles,
    buildings,
    decor,
    theme: cityAttributes.languageTheme,
    activityLevel: cityAttributes.activityLevel,
  };
}

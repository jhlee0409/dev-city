import type { DistrictPosition, RoadSegment } from './types';
import { DISTRICT_SIZE } from '@/lib/utils/constants';

/**
 * Builds a lookup map for efficient district neighbor checking.
 */
function buildDistrictLookupMap(metaGrid: DistrictPosition[]): Map<string, DistrictPosition> {
  const map = new Map<string, DistrictPosition>();
  for (const district of metaGrid) {
    const key = `${district.gridX},${district.gridY}`;
    map.set(key, district);
  }
  return map;
}

/**
 * Creates a road segment connecting two points.
 */
function createRoadSegment(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): RoadSegment {
  return {
    from: { x: fromX, y: fromY },
    to: { x: toX, y: toY },
    type: 'main',
  };
}

/**
 * Adds a horizontal road connecting a district to its right neighbor.
 */
function addHorizontalRoadIfNeighborExists(
  roads: RoadSegment[],
  districtMap: Map<string, DistrictPosition>,
  gridX: number,
  gridY: number,
  stride: number,
  edgeCenter: number,
): void {
  const rightKey = `${gridX + 1},${gridY}`;
  if (districtMap.has(rightKey)) {
    const gapX = gridX * stride + DISTRICT_SIZE;
    const roadY = gridY * stride + edgeCenter;
    roads.push(createRoadSegment(gapX, roadY, gapX + 1, roadY));
  }
}

/**
 * Adds a vertical road connecting a district to its bottom neighbor.
 */
function addVerticalRoadIfNeighborExists(
  roads: RoadSegment[],
  districtMap: Map<string, DistrictPosition>,
  gridX: number,
  gridY: number,
  stride: number,
  edgeCenter: number,
): void {
  const bottomKey = `${gridX},${gridY + 1}`;
  if (districtMap.has(bottomKey)) {
    const gapY = gridY * stride + DISTRICT_SIZE;
    const roadX = gridX * stride + edgeCenter;
    roads.push(createRoadSegment(roadX, gapY, roadX, gapY + 1));
  }
}

/**
 * Generates road network connecting adjacent districts in the meta-grid.
 * Each district occupies DISTRICT_SIZE tiles with 1-tile gaps between them.
 */
export function generateInterDistrictRoads(
  metaGrid: DistrictPosition[],
  _gridSize: number,
): RoadSegment[] {
  const roads: RoadSegment[] = [];
  const districtMap = buildDistrictLookupMap(metaGrid);
  const stride = DISTRICT_SIZE + 1;
  const edgeCenter = Math.floor(DISTRICT_SIZE / 2);

  for (const district of metaGrid) {
    const { gridX, gridY } = district;

    // Check right neighbor and add horizontal road if exists
    addHorizontalRoadIfNeighborExists(roads, districtMap, gridX, gridY, stride, edgeCenter);

    // Check bottom neighbor and add vertical road if exists
    addVerticalRoadIfNeighborExists(roads, districtMap, gridX, gridY, stride, edgeCenter);
  }

  return roads;
}

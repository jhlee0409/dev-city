import type { District, CityLayout } from './types';
import { DISTRICT_SIZE } from '@/lib/utils/constants';

export interface RoadNode {
  id: string;           // "wx,wy" world coordinates
  worldX: number;
  worldY: number;
  type: 'intersection' | 'endpoint' | 'waypoint';
}

interface RoadEdge {
  to: string;       // target node ID
  weight: number;   // distance (1 for adjacent)
}

export class RoadGraph {
  private nodes = new Map<string, RoadNode>();
  private adjacency = new Map<string, RoadEdge[]>();

  addNode(node: RoadNode): void {
    this.nodes.set(node.id, node);
    if (!this.adjacency.has(node.id)) {
      this.adjacency.set(node.id, []);
    }
  }

  addEdge(fromId: string, toId: string, weight = 1): void {
    const edges = this.adjacency.get(fromId);
    if (edges && !edges.some(e => e.to === toId)) {
      edges.push({ to: toId, weight });
    }
  }

  getNode(id: string): RoadNode | undefined {
    return this.nodes.get(id);
  }

  hasNode(id: string): boolean {
    return this.nodes.has(id);
  }

  getNeighbors(nodeId: string): RoadEdge[] {
    return this.adjacency.get(nodeId) ?? [];
  }

  getNodeCount(): number {
    return this.nodes.size;
  }

  getAllNodeIds(): string[] {
    return Array.from(this.nodes.keys());
  }
}

/**
 * Build road graph from districts and city layout.
 * Collects all road tiles from districts and inter-district connections,
 * adds nodes and bidirectional edges for adjacent road tiles.
 */
export function buildRoadGraph(districts: District[], layout: CityLayout): RoadGraph {
  const graph = new RoadGraph();
  const stride = DISTRICT_SIZE + 1;

  // Phase 1: Add all district road tiles as nodes
  for (const district of districts) {
    const offsetX = district.gridX * stride;
    const offsetY = district.gridY * stride;

    for (let y = 0; y < DISTRICT_SIZE; y++) {
      for (let x = 0; x < DISTRICT_SIZE; x++) {
        const tile = district.tiles[y]?.[x];
        if (!tile || tile.type !== 'road') continue;

        const worldX = offsetX + x;
        const worldY = offsetY + y;
        const id = `${worldX},${worldY}`;

        // Classify node type by neighbor count
        let neighborCount = 0;
        if (y > 0 && district.tiles[y-1]?.[x]?.type === 'road') neighborCount++;
        if (y < DISTRICT_SIZE-1 && district.tiles[y+1]?.[x]?.type === 'road') neighborCount++;
        if (x > 0 && district.tiles[y]?.[x-1]?.type === 'road') neighborCount++;
        if (x < DISTRICT_SIZE-1 && district.tiles[y]?.[x+1]?.type === 'road') neighborCount++;

        const type = neighborCount >= 3 ? 'intersection' : neighborCount <= 1 ? 'endpoint' : 'waypoint';
        graph.addNode({ id, worldX, worldY, type });
      }
    }
  }

  // Phase 2: Add inter-district road tiles (gap tiles)
  for (const road of layout.roads) {
    const dx = Math.sign(road.to.x - road.from.x);
    const dy = Math.sign(road.to.y - road.from.y);
    let x = road.from.x;
    let y = road.from.y;
    while (x !== road.to.x || y !== road.to.y) {
      const id = `${x},${y}`;
      if (!graph.hasNode(id)) {
        graph.addNode({ id, worldX: x, worldY: y, type: 'waypoint' });
      }
      x += (x !== road.to.x) ? dx : 0;
      y += (y !== road.to.y) ? dy : 0;
    }
  }

  // Phase 3: Add edges between all adjacent road nodes (bidirectional)
  const nodeIds = graph.getAllNodeIds();
  const nodeSet = new Set(nodeIds);

  for (const id of nodeIds) {
    const node = graph.getNode(id)!;
    const { worldX, worldY } = node;

    // Check 4 cardinal neighbors
    const neighbors = [
      `${worldX},${worldY - 1}`, // N
      `${worldX + 1},${worldY}`, // E
      `${worldX},${worldY + 1}`, // S
      `${worldX - 1},${worldY}`, // W
    ];

    for (const nId of neighbors) {
      if (nodeSet.has(nId)) {
        graph.addEdge(id, nId, 1);
        graph.addEdge(nId, id, 1); // bidirectional
      }
    }
  }

  return graph;
}

/**
 * A* pathfinding on the road graph.
 * Returns array of world coordinate positions, or empty array if no path.
 */
export function findPath(
  graph: RoadGraph,
  startId: string,
  goalId: string,
): Array<{ x: number; y: number }> {
  const startNode = graph.getNode(startId);
  const goalNode = graph.getNode(goalId);
  if (!startNode || !goalNode) return [];

  // Manhattan distance heuristic
  const heuristic = (nodeId: string): number => {
    const node = graph.getNode(nodeId);
    if (!node) return Infinity;
    return Math.abs(node.worldX - goalNode.worldX) + Math.abs(node.worldY - goalNode.worldY);
  };

  // Open set as a simple sorted array (sufficient for <5000 nodes)
  const openSet = new Set<string>([startId]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();

  gScore.set(startId, 0);
  fScore.set(startId, heuristic(startId));

  while (openSet.size > 0) {
    // Find node in openSet with lowest fScore
    let current = '';
    let lowestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = id;
      }
    }

    if (current === goalId) {
      // Reconstruct path
      const path: Array<{ x: number; y: number }> = [];
      let node = current;
      while (node) {
        const rn = graph.getNode(node);
        if (rn) path.unshift({ x: rn.worldX, y: rn.worldY });
        node = cameFrom.get(node) ?? '';
      }
      return path;
    }

    openSet.delete(current);

    for (const edge of graph.getNeighbors(current)) {
      const tentativeG = (gScore.get(current) ?? Infinity) + edge.weight;

      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, current);
        gScore.set(edge.to, tentativeG);
        fScore.set(edge.to, tentativeG + heuristic(edge.to));
        openSet.add(edge.to);
      }
    }
  }

  return []; // No path found
}

/**
 * Find a random road node for spawning entities.
 */
export function getRandomRoadNode(graph: RoadGraph, seed: number): string | null {
  const ids = graph.getAllNodeIds();
  if (ids.length === 0) return null;
  return ids[Math.abs(seed) % ids.length];
}

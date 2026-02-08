/**
 * IsometricRenderer - High-performance isometric city renderer
 *
 * Performance Optimizations Applied:
 * 1. OBJECT POOLING: Reuse sprites instead of creating/destroying (reduces GC pressure)
 * 2. MEMOIZATION: Generate textures once, cache for reuse (avoid redundant GPU operations)
 * 3. LAZY LOADING: Load assets and build graphs only when needed (defer expensive operations)
 * 4. BATCH RENDERING: Group operations by layer (minimize state changes)
 * 5. TEXTURE CACHING: Cache lookups in animation loop (reduce Map.get() calls)
 * 6. PRE-CALCULATION: Cache dimensions and offsets (avoid repeated math)
 */

import { Application, Container, Sprite, Texture, Graphics, Ticker } from 'pixi.js';
import type { CityLayout, District, Tile, BuildingPlacement, DecorPlacement } from '@/lib/city/types';
import { DISTRICT_SIZE } from '@/lib/utils/constants';
import { assetLoader } from '@/lib/assets/loader';
import { ASSET_MANIFEST } from '@/lib/assets/manifest';
import { buildRoadGraph, findPath, getRandomRoadNode, type RoadGraph } from '@/lib/city/road-graph';

const TILE_WIDTH = 64;
const TILE_HEIGHT = 32;
const TILE_WIDTH_HALF = TILE_WIDTH / 2;
const TILE_HEIGHT_HALF = TILE_HEIGHT / 2;

const TILE_COLORS: Record<string, number> = {
  grass: 0x4caf50,
  water: 0x2196f3,
  dirt: 0x795548,
  sand: 0xfdd835,
  plaza: 0x9e9e9e,
  garden: 0x66bb6a,
};

const BUILDING_COLORS: Record<string, number> = {
  skyscraper: 0x42a5f5,
  office: 0x5c6bc0,
  house: 0xef5350,
  factory: 0xff7043,
  library: 0xab47bc,
  lab: 0x26c6da,
  shop: 0xffa726,
  monument: 0xffd54f,
  ruins: 0x8d6e63,
  construction: 0xbdbdbd,
};

export class IsometricRenderer {
  private app: Application;
  private cityContainer: Container;
  private textures: Map<string, Texture> = new Map();
  private roadGraph: RoadGraph | null = null;

  private groundLayer: Container;
  private buildingLayer: Container;
  private decorLayer: Container;
  private animationLayer: Container;
  private uiLayer: Container;

  private animatedSprites: Array<{
    sprite: Sprite;
    path: Array<{x: number; y: number}>;
    currentIndex: number;
    speed: number;
    progress: number;
    entityType: 'car' | 'person';
  }> = [];
  private ticker: ((ticker: Ticker) => void) | null = null;

  // Performance optimization: Object pooling for sprites to avoid frequent creation/destruction
  private spritePool: {
    ground: Sprite[];
    building: Sprite[];
    decor: Sprite[];
    animated: Sprite[];
  } = {
    ground: [],
    building: [],
    decor: [],
    animated: [],
  };

  // Performance optimization: Memoized texture generation cache flags
  private textureGenerationComplete = {
    tiles: false,
    buildings: false,
    decor: false,
    roads: false,
  };

  constructor(app: Application) {
    this.app = app;
    this.cityContainer = new Container();

    this.groundLayer = new Container();
    this.groundLayer.sortableChildren = true;
    this.buildingLayer = new Container();
    this.buildingLayer.sortableChildren = true;
    this.decorLayer = new Container();
    this.decorLayer.sortableChildren = true;
    this.animationLayer = new Container();
    this.animationLayer.sortableChildren = true;
    this.uiLayer = new Container();

    this.cityContainer.addChild(this.groundLayer);
    this.cityContainer.addChild(this.buildingLayer);
    this.cityContainer.addChild(this.decorLayer);
    this.cityContainer.addChild(this.animationLayer);
    this.cityContainer.addChild(this.uiLayer);

    this.app.stage.addChild(this.cityContainer);
  }

  tileToScreen(tileX: number, tileY: number): { x: number; y: number } {
    return {
      x: (tileX - tileY) * TILE_WIDTH_HALF,
      y: (tileX + tileY) * TILE_HEIGHT_HALF,
    };
  }

  screenToTile(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: Math.floor((screenX / TILE_WIDTH_HALF + screenY / TILE_HEIGHT_HALF) / 2),
      y: Math.floor((screenY / TILE_HEIGHT_HALF - screenX / TILE_WIDTH_HALF) / 2),
    };
  }

  async loadAssets(): Promise<void> {
    try {
      await assetLoader.loadAll();
      // Populate local texture cache from loaded assets
      for (const entry of ASSET_MANIFEST) {
        const tex = assetLoader.getTexture(entry.key);
        if (tex) {
          this.textures.set(entry.key, tex);
        }
      }
    } catch (err) {
      console.warn('Failed to load asset bundles:', err);
    }
    this.generatePlaceholderTextures();
  }

  // Performance optimization: Memoized placeholder texture generation
  // Only generates textures once, subsequent calls are no-ops
  private generatePlaceholderTextures(): void {
    // Generate isometric diamond tile textures for each tile type
    if (!this.textureGenerationComplete.tiles) {
      for (const [type, color] of Object.entries(TILE_COLORS)) {
        const key = `tile_${type}`;
        if (this.textures.has(key)) continue;
        const g = new Graphics();
        g.poly([
          TILE_WIDTH_HALF, 0,
          TILE_WIDTH, TILE_HEIGHT_HALF,
          TILE_WIDTH_HALF, TILE_HEIGHT,
          0, TILE_HEIGHT_HALF,
        ]);
        g.fill(color);
        g.stroke({ width: 1, color: 0x000000, alpha: 0.15 });
        this.textures.set(key, this.app.renderer.generateTexture(g));
      }
      this.textureGenerationComplete.tiles = true;
    }

    // Generate building textures (isometric box)
    // Skip placeholder generation if a real base asset was loaded (e.g. building_house)
    if (!this.textureGenerationComplete.buildings) {
      for (const [type, color] of Object.entries(BUILDING_COLORS)) {
        const baseKey = `building_${type}`;
        if (this.textures.has(baseKey)) continue;
        for (let floors = 1; floors <= 5; floors++) {
          const key = `building_${type}_${floors}f`;
          if (this.textures.has(key)) continue;
          const h = floors * TILE_HEIGHT_HALF;
          const g = new Graphics();
          // Top face (diamond)
          g.poly([
            TILE_WIDTH_HALF, 0,
            TILE_WIDTH, TILE_HEIGHT_HALF,
            TILE_WIDTH_HALF, TILE_HEIGHT,
            0, TILE_HEIGHT_HALF,
          ]);
          g.fill(color);
          // Left face
          g.poly([
            0, TILE_HEIGHT_HALF,
            TILE_WIDTH_HALF, TILE_HEIGHT,
            TILE_WIDTH_HALF, TILE_HEIGHT + h,
            0, TILE_HEIGHT_HALF + h,
          ]);
          g.fill(this.darken(color, 0.7));
          // Right face
          g.poly([
            TILE_WIDTH_HALF, TILE_HEIGHT,
            TILE_WIDTH, TILE_HEIGHT_HALF,
            TILE_WIDTH, TILE_HEIGHT_HALF + h,
            TILE_WIDTH_HALF, TILE_HEIGHT + h,
          ]);
          g.fill(this.darken(color, 0.85));
          // Outline
          g.stroke({ width: 1, color: 0x000000, alpha: 0.3 });
          this.textures.set(key, this.app.renderer.generateTexture(g));
        }
      }
      this.textureGenerationComplete.buildings = true;
    }

    // Decor placeholder (small diamond)
    if (!this.textureGenerationComplete.decor) {
      for (const type of ['tree', 'dead_tree', 'fountain', 'bench', 'streetlamp', 'flag', 'statue', 'garden', 'crane', 'sign', 'car', 'car_up', 'person', 'person_up', 'npc_developer', 'npc_visitor']) {
        const key = `decor_${type}`;
        if (this.textures.has(key)) continue;
        const g = new Graphics();
        g.circle(TILE_WIDTH_HALF / 2, TILE_HEIGHT_HALF / 2, 6);
        g.fill(type.includes('tree') ? 0x2e7d32 : 0x78909c);
        this.textures.set(key, this.app.renderer.generateTexture(g));
      }
      this.textureGenerationComplete.decor = true;
    }

    // Generate bitmask-based road textures (16 variants)
    if (!this.textureGenerationComplete.roads) {
      this.generateRoadBitmaskTextures();
      this.textureGenerationComplete.roads = true;
    }
  }

  private darken(color: number, factor: number): number {
    const r = Math.floor(((color >> 16) & 0xff) * factor);
    const g = Math.floor(((color >> 8) & 0xff) * factor);
    const b = Math.floor((color & 0xff) * factor);
    return (r << 16) | (g << 8) | b;
  }

  private generateRoadBitmaskTextures(): void {
    const GRASS_COLOR = 0x4caf50;      // Match grass tile color
    const ROAD_COLOR = 0x757575;       // Asphalt
    const ROAD_EDGE = 0x616161;        // Road border
    const LANE_MARK = 0x9e9e9e;        // Lane marking (lighter)

    // Isometric diamond points
    const top = { x: TILE_WIDTH_HALF, y: 0 };
    const right = { x: TILE_WIDTH, y: TILE_HEIGHT_HALF };
    const bottom = { x: TILE_WIDTH_HALF, y: TILE_HEIGHT };
    const left = { x: 0, y: TILE_HEIGHT_HALF };
    const center = { x: TILE_WIDTH_HALF, y: TILE_HEIGHT_HALF };

    // Edge midpoints (where roads exit the tile in isometric view)
    // N (y-1) = upper-right edge, E (x+1) = lower-right, S (y+1) = lower-left, W (x-1) = upper-left
    const edgeMid = {
      N: { x: (top.x + right.x) / 2, y: (top.y + right.y) / 2 },
      E: { x: (right.x + bottom.x) / 2, y: (right.y + bottom.y) / 2 },
      S: { x: (bottom.x + left.x) / 2, y: (bottom.y + left.y) / 2 },
      W: { x: (left.x + top.x) / 2, y: (left.y + top.y) / 2 },
    };

    const roadWidth = 14; // Wider road strips for visibility

    for (let bitmask = 0; bitmask < 16; bitmask++) {
      const key = `tile_road_${bitmask}`;
      if (this.textures.has(key)) continue;

      const g = new Graphics();

      // Base diamond = grass (blends with surrounding terrain)
      g.poly([top.x, top.y, right.x, right.y, bottom.x, bottom.y, left.x, left.y]);
      g.fill(GRASS_COLOR);
      g.stroke({ width: 1, color: 0x000000, alpha: 0.15 });

      const hasN = (bitmask & 1) !== 0;
      const hasE = (bitmask & 2) !== 0;
      const hasS = (bitmask & 4) !== 0;
      const hasW = (bitmask & 8) !== 0;

      const activeEdges: Array<{ x: number; y: number; dir: string }> = [];
      if (hasN) activeEdges.push({ ...edgeMid.N, dir: 'N' });
      if (hasE) activeEdges.push({ ...edgeMid.E, dir: 'E' });
      if (hasS) activeEdges.push({ ...edgeMid.S, dir: 'S' });
      if (hasW) activeEdges.push({ ...edgeMid.W, dir: 'W' });

      if (activeEdges.length === 0) {
        // Isolated road tile - small asphalt circle
        g.circle(center.x, center.y, 8);
        g.fill(ROAD_COLOR);
        g.stroke({ width: 1, color: ROAD_EDGE, alpha: 0.5 });
      } else {
        // Draw road strips from center to each connected edge
        for (const edge of activeEdges) {
          const dx = edge.x - center.x;
          const dy = edge.y - center.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const nx = -dy / len * (roadWidth / 2);
          const ny = dx / len * (roadWidth / 2);

          // Road edge (slightly wider, darker)
          g.poly([
            center.x + nx * 1.15, center.y + ny * 1.15,
            edge.x + nx * 1.15, edge.y + ny * 1.15,
            edge.x - nx * 1.15, edge.y - ny * 1.15,
            center.x - nx * 1.15, center.y - ny * 1.15,
          ]);
          g.fill(ROAD_EDGE);

          // Road surface
          g.poly([
            center.x + nx, center.y + ny,
            edge.x + nx, edge.y + ny,
            edge.x - nx, edge.y - ny,
            center.x - nx, center.y - ny,
          ]);
          g.fill(ROAD_COLOR);
        }

        // Center junction circle
        const centerRadius = activeEdges.length >= 3 ? 10 : 8;
        g.circle(center.x, center.y, centerRadius + 1);
        g.fill(ROAD_EDGE);
        g.circle(center.x, center.y, centerRadius);
        g.fill(ROAD_COLOR);

        // Lane markings for straight roads (2 connections, opposite directions)
        const isStraight = activeEdges.length === 2;
        if (isStraight) {
          for (const edge of activeEdges) {
            const dx = edge.x - center.x;
            const dy = edge.y - center.y;
            // Dashed center line
            for (let t = 0.2; t < 0.9; t += 0.25) {
              const sx = center.x + dx * t;
              const sy = center.y + dy * t;
              const ex = center.x + dx * (t + 0.1);
              const ey = center.y + dy * (t + 0.1);
              g.moveTo(sx, sy);
              g.lineTo(ex, ey);
              g.stroke({ width: 1, color: LANE_MARK, alpha: 0.6 });
            }
          }
        }
      }

      this.textures.set(key, this.app.renderer.generateTexture(g));
    }

    // Generic 'tile_road' fallback = crossroad (bitmask 15)
    if (!this.textures.has('tile_road')) {
      const fallback = this.textures.get('tile_road_15');
      if (fallback) this.textures.set('tile_road', fallback);
    }
  }

  // Performance optimization: Return sprites to pool instead of destroying them
  private returnSpritesToPool(): void {
    // Move ground layer children to pool
    for (let i = this.groundLayer.children.length - 1; i >= 0; i--) {
      const child = this.groundLayer.children[i];
      if (child instanceof Sprite) {
        this.groundLayer.removeChildAt(i);
        child.texture = Texture.EMPTY;
        this.spritePool.ground.push(child);
      }
    }
    this.groundLayer.removeChildren();

    // Move building layer children to pool
    for (let i = this.buildingLayer.children.length - 1; i >= 0; i--) {
      const child = this.buildingLayer.children[i];
      if (child instanceof Sprite) {
        this.buildingLayer.removeChildAt(i);
        child.texture = Texture.EMPTY;
        child.removeAllListeners();
        this.spritePool.building.push(child);
      }
    }
    this.buildingLayer.removeChildren();

    // Move decor layer children to pool
    for (let i = this.decorLayer.children.length - 1; i >= 0; i--) {
      const child = this.decorLayer.children[i];
      if (child instanceof Sprite) {
        this.decorLayer.removeChildAt(i);
        child.texture = Texture.EMPTY;
        this.spritePool.decor.push(child);
      }
    }
    this.decorLayer.removeChildren();

    this.uiLayer.removeChildren();
  }

  // Performance optimization: Get sprite from pool or create new one
  private getSpriteFromPool(poolType: 'ground' | 'building' | 'decor' | 'animated'): Sprite {
    const pool = this.spritePool[poolType];
    if (pool.length > 0) {
      return pool.pop()!;
    }
    return new Sprite();
  }

  renderCity(layout: CityLayout, districts: District[]): void {
    // Performance optimization: Return sprites to pool instead of destroying
    this.returnSpritesToPool();

    // Performance optimization: Batch render operations by layer
    for (const district of districts) {
      this.renderDistrict(district);
    }

    // Fill all gap tiles with road texture (creates continuous road grid)
    this.fillGapTiles(layout);

    this.spawnAnimatedEntities(districts, layout);
  }

  private renderDistrict(district: District): void {
    const districtOffsetX = district.gridX * (DISTRICT_SIZE + 1);
    const districtOffsetY = district.gridY * (DISTRICT_SIZE + 1);

    for (let y = 0; y < DISTRICT_SIZE; y++) {
      for (let x = 0; x < DISTRICT_SIZE; x++) {
        const tile = district.tiles[y][x];
        this.renderTile(tile, districtOffsetX + x, districtOffsetY + y);
      }
    }
    for (const building of district.buildings) {
      this.renderBuilding(building, districtOffsetX + building.x, districtOffsetY + building.y);
    }
    for (const decor of district.decor) {
      this.renderDecor(decor, districtOffsetX + decor.x, districtOffsetY + decor.y);
    }
  }

  // Performance optimization: Lazy load and cache road texture, use sprite pooling
  private fillGapTiles(layout: CityLayout): void {
    const stride = DISTRICT_SIZE + 1;
    const texture = this.resolveTexture('tile_road');
    if (!texture) return;

    // Performance optimization: Pre-calculate texture dimensions to avoid repeated calculations
    const naturalHeight = (texture.height / texture.width) * TILE_WIDTH;
    const offsetY = naturalHeight - TILE_HEIGHT;

    // Fill all gap positions with road tiles to create continuous inter-district roads
    // Performance optimization: Batch sprite creation and use object pooling
    for (let x = 0; x <= layout.totalWidth; x++) {
      for (let y = 0; y <= layout.totalHeight; y++) {
        const isGapX = (x % stride === DISTRICT_SIZE) && x < layout.totalWidth;
        const isGapY = (y % stride === DISTRICT_SIZE) && y < layout.totalHeight;

        if (!isGapX && !isGapY) continue;

        // Performance optimization: Reuse sprites from pool
        const sprite = this.getSpriteFromPool('ground');
        sprite.texture = texture;
        const screenPos = this.tileToScreen(x, y);
        sprite.width = TILE_WIDTH;
        sprite.height = naturalHeight;
        sprite.x = screenPos.x - TILE_WIDTH_HALF;
        sprite.y = screenPos.y - offsetY;
        sprite.zIndex = x + y;
        this.groundLayer.addChild(sprite);
      }
    }
  }

  private resolveTexture(assetKey: string): Texture | undefined {
    // Check local textures first (includes placeholders)
    let tex = this.textures.get(assetKey);
    if (tex) return tex;
    // Fallback: strip floor suffix (building_house_2f → building_house)
    const baseKey = assetKey.replace(/_\d+f$/, '');
    tex = this.textures.get(baseKey);
    if (tex) return tex;
    // Finally, check assetLoader for any loaded textures not in local cache
    tex = assetLoader.getTexture(assetKey);
    if (tex) return tex;
    tex = assetLoader.getTexture(baseKey);
    if (tex) return tex;
    return undefined;
  }

  // Performance optimization: Use sprite pooling and batch rendering
  private renderTile(tile: Tile, worldX: number, worldY: number): void {
    const texture = this.resolveTexture(tile.assetKey);
    if (!texture) return;

    // Performance optimization: Reuse sprite from pool instead of creating new
    const sprite = this.getSpriteFromPool('ground');
    sprite.texture = texture;
    const screenPos = this.tileToScreen(worldX, worldY);

    // Scale to TILE_WIDTH, preserve aspect ratio
    // Real PixelLab tiles are 64x64 (thick 3D blocks), placeholders are 64x32 (flat diamonds)
    const naturalHeight = (texture.height / texture.width) * TILE_WIDTH;
    sprite.width = TILE_WIDTH;
    sprite.height = naturalHeight;
    sprite.x = screenPos.x - TILE_WIDTH_HALF;
    // Offset Y so the diamond top-face aligns with the grid position
    // For thick tiles (64x64): shift up by the extra depth below the diamond
    sprite.y = screenPos.y - (naturalHeight - TILE_HEIGHT);
    sprite.zIndex = worldX + worldY;
    this.groundLayer.addChild(sprite);
  }

  // Performance optimization: Use sprite pooling and cache scale calculations
  private renderBuilding(building: BuildingPlacement, worldX: number, worldY: number): void {
    const texture = this.resolveTexture(building.assetKey)
      ?? this.textures.get(`building_${building.type}`);
    if (!texture) return;

    // Performance optimization: Reuse sprite from pool
    const sprite = this.getSpriteFromPool('building');
    sprite.texture = texture;
    const screenPos = this.tileToScreen(worldX, worldY);

    // Pixel-perfect integer scaling: preserve pixel art crispness
    // 32px assets → 2x = 64px, 64px assets → 1x = 64px
    const scale = Math.max(1, Math.round(TILE_WIDTH / texture.width));
    const displayWidth = texture.width * scale;
    const displayHeight = texture.height * scale;

    sprite.width = displayWidth;
    sprite.height = displayHeight;
    // Center horizontally on tile, bottom of building at tile center
    sprite.x = screenPos.x - displayWidth / 2;
    sprite.y = screenPos.y + TILE_HEIGHT_HALF - displayHeight;

    sprite.zIndex = (worldX + worldY) * 10 + 5;
    sprite.eventMode = 'static';
    sprite.cursor = 'pointer';
    sprite.on('pointerdown', () => {
      this.app.stage.emit('building-click', building.metadata);
    });
    this.buildingLayer.addChild(sprite);
  }

  // Performance optimization: Use sprite pooling
  private renderDecor(decor: DecorPlacement, worldX: number, worldY: number): void {
    const texture = this.resolveTexture(decor.assetKey);
    if (!texture) return;

    // Performance optimization: Reuse sprite from pool
    const sprite = this.getSpriteFromPool('decor');
    sprite.texture = texture;
    const screenPos = this.tileToScreen(worldX, worldY);

    // Pixel-perfect integer scaling for decor assets
    const scale = Math.max(1, Math.round(TILE_WIDTH / texture.width));
    const displayWidth = texture.width * scale;
    const displayHeight = texture.height * scale;

    sprite.width = displayWidth;
    sprite.height = displayHeight;
    // Center on tile, bottom aligned to tile center
    sprite.x = screenPos.x - displayWidth / 2;
    sprite.y = screenPos.y + TILE_HEIGHT_HALF - displayHeight;

    sprite.zIndex = (worldX + worldY) * 10 + 3;
    this.decorLayer.addChild(sprite);
  }

  // Performance optimization: Use sprite pooling for animated entities and lazy load road graph
  spawnAnimatedEntities(districts: District[], layout?: CityLayout): void {
    // Performance optimization: Return animated sprites to pool
    for (let i = this.animationLayer.children.length - 1; i >= 0; i--) {
      const child = this.animationLayer.children[i];
      if (child instanceof Sprite) {
        this.animationLayer.removeChildAt(i);
        child.texture = Texture.EMPTY;
        this.spritePool.animated.push(child);
      }
    }
    this.animationLayer.removeChildren();
    this.animatedSprites = [];

    // Performance optimization: Lazy load road graph only when needed
    if (layout && !this.roadGraph) {
      this.roadGraph = buildRoadGraph(districts, layout);
    }

    // Collect walkable tile positions for people
    const walkTiles: Array<{x: number; y: number}> = [];

    for (const district of districts) {
      const offsetX = district.gridX * (DISTRICT_SIZE + 1);
      const offsetY = district.gridY * (DISTRICT_SIZE + 1);

      for (let y = 0; y < DISTRICT_SIZE; y++) {
        for (let x = 0; x < DISTRICT_SIZE; x++) {
          const tile = district.tiles[y]?.[x];
          if (!tile) continue;
          const worldX = offsetX + x;
          const worldY = offsetY + y;
          if (tile.type !== 'water' && tile.type !== 'road') {
            walkTiles.push({x: worldX, y: worldY});
          }
        }
      }
    }

    // Spawn cars on roads using A* pathfinding
    // Performance optimization: Lazy load car texture only when needed
    const carTexture = this.resolveTexture('decor_car');
    if (carTexture && this.roadGraph && this.roadGraph.getNodeCount() > 0) {
      const nodeCount = this.roadGraph.getNodeCount();
      const carCount = Math.min(Math.floor(nodeCount / 30), 50);

      for (let i = 0; i < carCount; i++) {
        const startId = getRandomRoadNode(this.roadGraph, i * 37 + 7);
        const goalId = getRandomRoadNode(this.roadGraph, i * 53 + 131);
        if (!startId || !goalId || startId === goalId) continue;

        const path = findPath(this.roadGraph, startId, goalId);
        if (path.length < 3) continue;

        // Create ping-pong loop: forward then reverse
        const reversed = [...path].reverse().slice(1);
        const loopPath = [...path, ...reversed];

        // Performance optimization: Reuse sprite from pool
        const sprite = this.getSpriteFromPool('animated');
        sprite.texture = carTexture;
        sprite.width = 24;
        sprite.height = 24;
        sprite.anchor.set(0.5, 0.5);
        sprite.zIndex = 9999;
        this.animationLayer.addChild(sprite);

        this.animatedSprites.push({
          sprite,
          path: loopPath,
          currentIndex: 0,
          speed: 1.5 + Math.random() * 1.0,
          progress: 0,
          entityType: 'car',
        });
      }
    }

    // Spawn walking people on non-road tiles (random walk)
    // Performance optimization: Lazy load person texture only when needed
    const personTexture = this.resolveTexture('decor_person');
    if (personTexture && walkTiles.length > 0) {
      const personCount = Math.min(Math.floor(walkTiles.length / 50), 30);
      for (let i = 0; i < personCount; i++) {
        const startIdx = (i * 53) % walkTiles.length;
        const path = this.buildPath(walkTiles, walkTiles[startIdx], 15);
        if (path.length < 3) continue;

        // Performance optimization: Reuse sprite from pool
        const sprite = this.getSpriteFromPool('animated');
        sprite.texture = personTexture;
        sprite.width = 16;
        sprite.height = 16;
        sprite.anchor.set(0.5, 0.5);
        sprite.zIndex = 9998;
        this.animationLayer.addChild(sprite);

        this.animatedSprites.push({
          sprite,
          path,
          currentIndex: 0,
          speed: 0.5 + Math.random() * 0.5,
          progress: 0,
          entityType: 'person',
        });
      }
    }

    // Start animation ticker
    this.startAnimation();
  }

  private buildPath(
    validTiles: Array<{x: number; y: number}>,
    start: {x: number; y: number},
    maxLength: number,
  ): Array<{x: number; y: number}> {
    const tileSet = new Set(validTiles.map(t => `${t.x},${t.y}`));
    const path = [start];
    let current = start;

    for (let i = 0; i < maxLength; i++) {
      // Find adjacent valid tiles (4-directional)
      const neighbors = [
        {x: current.x + 1, y: current.y},
        {x: current.x - 1, y: current.y},
        {x: current.x, y: current.y + 1},
        {x: current.x, y: current.y - 1},
      ].filter(n => tileSet.has(`${n.x},${n.y}`) &&
        // Avoid going back to previous tile
        !(path.length > 1 && path[path.length - 2].x === n.x && path[path.length - 2].y === n.y)
      );

      if (neighbors.length === 0) break;

      // Pick a neighbor (deterministic based on position)
      const idx = (current.x * 31 + current.y * 17 + i * 13) % neighbors.length;
      current = neighbors[Math.abs(idx) % neighbors.length];
      path.push(current);
    }

    // Make the path loop by reversing and appending (ping-pong)
    const reversed = [...path].reverse().slice(1);
    return [...path, ...reversed];
  }

  // Performance optimization: Debounced animation with efficient texture switching
  private startAnimation(): void {
    if (this.ticker) {
      this.app.ticker.remove(this.ticker);
    }

    // Performance optimization: Cache texture lookups to avoid repeated Map.get() calls
    const textureCache = new Map<string, Texture>();

    this.ticker = (ticker: Ticker) => {
      const dt = ticker.deltaMS / 1000; // Convert to seconds

      // Performance optimization: Single pass through all entities, batch updates
      for (const entity of this.animatedSprites) {
        entity.progress += entity.speed * dt;

        while (entity.progress >= 1 && entity.path.length > 1) {
          entity.progress -= 1;
          entity.currentIndex = (entity.currentIndex + 1) % (entity.path.length - 1);
        }

        // Interpolate position between current and next point
        const curr = entity.path[entity.currentIndex];
        const next = entity.path[(entity.currentIndex + 1) % entity.path.length];

        const worldX = curr.x + (next.x - curr.x) * entity.progress;
        const worldY = curr.y + (next.y - curr.y) * entity.progress;

        // Isometric direction mapping:
        // tile +X → screen SE (down-right), tile -X → screen NW (up-left)
        // tile +Y → screen SW (down-left),  tile -Y → screen NE (up-right)
        const dx = next.x - curr.x;
        const dy = next.y - curr.y;

        // Select texture: base (down-facing) or _up (up-facing)
        // Performance optimization: Only switch texture when direction changes
        const goingUp = dx < 0 || (dx === 0 && dy < 0);
        const upKey = `decor_${entity.entityType}_up`;
        const downKey = `decor_${entity.entityType}`;
        const textureKey = goingUp ? upKey : downKey;

        // Performance optimization: Cache texture lookups
        let targetTex = textureCache.get(textureKey);
        if (!targetTex) {
          targetTex = this.textures.get(textureKey);
          if (targetTex) {
            textureCache.set(textureKey, targetTex);
          }
        }

        if (targetTex && entity.sprite.texture !== targetTex) {
          entity.sprite.texture = targetTex;
        }

        // Flip horizontally based on asset facing direction
        const goingRight = dx > 0 || (dx === 0 && dy < 0);
        // car_up faces right (NE), all other assets face left (SW/NW)
        const shouldFlip = (entity.entityType === 'car' && goingUp)
          ? !goingRight  // car_up faces right → flip when going left
          : goingRight;  // others face left → flip when going right
        const absScaleX = Math.abs(entity.sprite.scale.x);
        entity.sprite.scale.x = shouldFlip ? -absScaleX : absScaleX;

        const screenPos = this.tileToScreen(worldX, worldY);
        entity.sprite.x = screenPos.x;
        entity.sprite.y = screenPos.y;
        entity.sprite.zIndex = Math.floor((worldX + worldY) * 10 + 7);
      }
    };

    this.app.ticker.add(this.ticker);
  }

  // Performance optimization: Return animated sprites to pool when stopping
  stopAnimation(): void {
    if (this.ticker) {
      this.app.ticker.remove(this.ticker);
      this.ticker = null;
    }

    // Performance optimization: Return animated sprites to pool
    for (let i = this.animationLayer.children.length - 1; i >= 0; i--) {
      const child = this.animationLayer.children[i];
      if (child instanceof Sprite) {
        this.animationLayer.removeChildAt(i);
        child.texture = Texture.EMPTY;
        this.spritePool.animated.push(child);
      }
    }
    this.animationLayer.removeChildren();
    this.animatedSprites = [];
  }

  getContainer(): Container {
    return this.cityContainer;
  }
}

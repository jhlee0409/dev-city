// === Building Types ===
export type BuildingType =
  | 'skyscraper'
  | 'office'
  | 'house'
  | 'factory'
  | 'library'
  | 'lab'
  | 'shop'
  | 'monument'
  | 'ruins'
  | 'construction';

// === Language Themes ===
export type LanguageTheme =
  | 'typescript_modern'
  | 'javascript_neon'
  | 'python_nature'
  | 'rust_industrial'
  | 'go_minimal'
  | 'java_corporate'
  | 'cpp_brutalist'
  | 'ruby_ornate'
  | 'swift_sleek'
  | 'default_generic';

// === Tile Types ===
export type TileType = 'grass' | 'road' | 'water' | 'dirt' | 'sand' | 'plaza' | 'garden';

// Type guard for TileType
export function isTileType(value: unknown): value is TileType {
  return typeof value === 'string' &&
    ['grass', 'road', 'water', 'dirt', 'sand', 'plaza', 'garden'].includes(value);
}

// === Activity Level ===
export type ActivityLevel = 'bustling' | 'active' | 'quiet' | 'dormant' | 'abandoned';

// Type guard for ActivityLevel
export function isActivityLevel(value: unknown): value is ActivityLevel {
  return typeof value === 'string' &&
    ['bustling', 'active', 'quiet', 'dormant', 'abandoned'].includes(value);
}

// === Decor Types ===
export type DecorType =
  | 'tree' | 'dead_tree' | 'fountain' | 'bench' | 'streetlamp'
  | 'flag' | 'statue' | 'garden' | 'crane' | 'sign' | 'car' | 'person'
  | 'npc_developer' | 'npc_visitor';

// === Road Hierarchy ===
export type RoadHierarchy = 'arterial' | 'collector' | 'local';

// === Rotation ===
export type Rotation = 0 | 90 | 180 | 270;

// === Tile ===
export interface Tile {
  readonly type: TileType;
  readonly x: number;
  readonly y: number;
  assetKey: string;  // Mutable: updated during road bitmask application
  readonly rotation: Rotation;
  readonly elevation: number;
  bitmask?: number;  // Mutable: computed during road generation
  roadHierarchy?: RoadHierarchy;  // Mutable: assigned during road generation
}

// === Building Metadata ===
export interface BuildingMetadata {
  readonly repoName: string;
  readonly language: string;
  readonly stars: number;
  readonly description: string;
}

// === Building Placement ===
export interface BuildingPlacement {
  readonly type: BuildingType;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly floors: number;
  readonly assetKey: string;
  readonly metadata: BuildingMetadata;
}

// === Decor Placement ===
export interface DecorPlacement {
  readonly type: DecorType;
  readonly x: number;
  readonly y: number;
  readonly assetKey: string;
}

// === District ===
export interface District {
  readonly repoId: string;
  readonly repoName: string;
  readonly gridX: number;
  readonly gridY: number;
  readonly tiles: Tile[][];  // Mutable during generation, readonly after
  readonly buildings: BuildingPlacement[];
  readonly decor: DecorPlacement[];
  readonly theme: LanguageTheme;
  readonly activityLevel: ActivityLevel;
}

// === Position ===
export interface Position {
  readonly x: number;
  readonly y: number;
}

// === Road Segment ===
export type RoadSegmentType = 'main' | 'side';

export interface RoadSegment {
  readonly from: Position;
  readonly to: Position;
  readonly type: RoadSegmentType;
}

// === District Position ===
export interface DistrictPosition {
  readonly repoId: string;
  readonly gridX: number;
  readonly gridY: number;
  readonly districtSize: number;
}

// === City Layout ===
export interface CityLayout {
  readonly metaGrid: DistrictPosition[];
  readonly totalWidth: number;
  readonly totalHeight: number;
  readonly roads: RoadSegment[];
  readonly generatedAt: Date;
}

// === City Attributes (output of metrics mapper) ===
export interface CityAttributes {
  readonly buildingType: BuildingType;
  readonly buildingFloors: number;
  readonly languageTheme: LanguageTheme;
  readonly auxiliaryBuilding: BuildingType | null;
  readonly decor: DecorType[];
  readonly activityLevel: ActivityLevel;
  readonly tileTheme: TileType;
}

// === Narrative ===
export interface CityNarrative {
  readonly cityName: string;
  readonly overview: string;
  readonly districtLore: Readonly<Record<string, string>>;
  readonly generatedAt: Date;
  readonly version: number;
}

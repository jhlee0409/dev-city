// === Asset Generation Method ===
export type AssetMethod = 'isometric_tile' | 'map_object' | 'character';

export interface AssetDefinition {
  key: string;
  method: AssetMethod;
  prompt: string;
  size: number;
  objectSize?: { width: number; height: number };
  tileShape?: 'thick tile' | 'thin tile' | 'block';
  view?: 'low top-down' | 'high top-down' | 'side';
  category: 'ground' | 'building' | 'decor' | 'character';
}

export interface GeneratedAsset {
  key: string;
  url: string;
  definition: AssetDefinition;
  generatedAt: Date;
}

// Ground tiles — generated via create_isometric_tile
export const COMMON_GROUND_TILES: AssetDefinition[] = [
  {
    key: 'tile_grass',
    method: 'isometric_tile',
    prompt: 'green grass ground, lush and vibrant',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_road',
    method: 'isometric_tile',
    prompt: 'gray asphalt road, straight with white lane markings',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_road_corner',
    method: 'isometric_tile',
    prompt: 'gray asphalt road corner, 90 degree turn with lane markings',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_road_crossing',
    method: 'isometric_tile',
    prompt: 'gray asphalt road intersection, 4-way crossing with lane markings',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_water',
    method: 'isometric_tile',
    prompt: 'calm blue water with subtle ripples',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_plaza',
    method: 'isometric_tile',
    prompt: 'stone cobblestone plaza, warm gray tones',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_garden',
    method: 'isometric_tile',
    prompt: 'garden tile with small colorful flowers on green grass',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_dirt',
    method: 'isometric_tile',
    prompt: 'brown dirt ground, earthy texture',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_sand',
    method: 'isometric_tile',
    prompt: 'light beige sand, dry desert texture',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
];

// Buildings — generated via create_map_object (transparent background)
export function buildingPrompt(language: string, buildingType: string, height: number): AssetDefinition {
  const LANGUAGE_STYLES: Record<string, string> = {
    typescript: 'sleek blue steel and glass modern',
    javascript: 'vibrant yellow neon-lit',
    python: 'organic green vine-covered nature-themed',
    rust: 'industrial orange rust-toned with gears',
    go: 'minimalist cyan clean-lined',
    java: 'classic red brick corporate',
    cpp: 'brutalist gray concrete',
    ruby: 'ornate red gemstone-accented',
    swift: 'sleek orange curved modern',
    default: 'neutral stone and wood',
  };

  const style = LANGUAGE_STYLES[language.toLowerCase()] ?? LANGUAGE_STYLES.default;
  const sizeMap: Record<number, number> = { 1: 48, 2: 64, 3: 80, 4: 96, 5: 128 };
  const objSize = sizeMap[Math.min(height, 5)] ?? 64;

  return {
    key: `building_${language.toLowerCase()}_${buildingType}_h${height}`,
    method: 'map_object',
    prompt: `isometric ${style} ${buildingType} building, ${height} floors tall, pixel art style, detailed`,
    size: objSize,
    objectSize: { width: objSize, height: objSize },
    view: 'low top-down',
    category: 'building',
  };
}

// Decorations — generated via create_map_object (smaller, transparent background)
export const DECOR_DEFINITIONS: Record<string, Omit<AssetDefinition, 'key'>> = {
  tree: { method: 'map_object', prompt: 'isometric green tree, healthy and leafy', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  dead_tree: { method: 'map_object', prompt: 'isometric dead leafless tree, bare branches', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  fountain: { method: 'map_object', prompt: 'isometric stone fountain with flowing water', size: 48, objectSize: { width: 48, height: 48 }, view: 'low top-down', category: 'decor' },
  bench: { method: 'map_object', prompt: 'isometric wooden park bench', size: 32, objectSize: { width: 32, height: 32 }, view: 'low top-down', category: 'decor' },
  streetlamp: { method: 'map_object', prompt: 'isometric vintage street lamp, glowing warm light', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  flag: { method: 'map_object', prompt: 'isometric flag on pole, waving in wind', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  statue: { method: 'map_object', prompt: 'isometric small golden statue on pedestal', size: 48, objectSize: { width: 48, height: 64 }, view: 'low top-down', category: 'decor' },
  garden: { method: 'map_object', prompt: 'isometric small garden plot with flowers', size: 32, objectSize: { width: 32, height: 32 }, view: 'low top-down', category: 'decor' },
  crane: { method: 'map_object', prompt: 'isometric construction crane, yellow', size: 64, objectSize: { width: 64, height: 80 }, view: 'low top-down', category: 'decor' },
  sign: { method: 'map_object', prompt: 'isometric wooden signpost with arrow', size: 32, objectSize: { width: 32, height: 32 }, view: 'low top-down', category: 'decor' },
  car: { method: 'map_object', prompt: 'isometric small pixel car, parked', size: 32, objectSize: { width: 48, height: 32 }, view: 'low top-down', category: 'decor' },
  person: { method: 'map_object', prompt: 'isometric tiny pixel person standing', size: 32, objectSize: { width: 16, height: 32 }, view: 'low top-down', category: 'decor' },
};

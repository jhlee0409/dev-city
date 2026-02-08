export type AssetCategory = 'tile' | 'building' | 'decor';

export interface AssetEntry {
  key: string;           // e.g., 'tile_grass', 'building_house'
  category: AssetCategory;
  src: string;           // URL path e.g., '/assets/tiles/tile_grass.png'
  width: number;         // native pixel width
  height: number;        // native pixel height
  pixelArt: boolean;     // should use nearest-neighbor
}

// Define all assets
export const ASSET_MANIFEST: AssetEntry[] = [
  // Tiles (7) - all 64x64
  { key: 'tile_grass', category: 'tile', src: '/assets/tiles/tile_grass.png', width: 64, height: 64, pixelArt: true },
  { key: 'tile_road', category: 'tile', src: '/assets/tiles/tile_road.png', width: 64, height: 64, pixelArt: true },
  { key: 'tile_water', category: 'tile', src: '/assets/tiles/tile_water.png', width: 64, height: 64, pixelArt: true },
  { key: 'tile_dirt', category: 'tile', src: '/assets/tiles/tile_dirt.png', width: 64, height: 64, pixelArt: true },
  { key: 'tile_sand', category: 'tile', src: '/assets/tiles/tile_sand.png', width: 64, height: 64, pixelArt: true },
  { key: 'tile_plaza', category: 'tile', src: '/assets/tiles/tile_plaza.png', width: 64, height: 64, pixelArt: true },
  { key: 'tile_garden', category: 'tile', src: '/assets/tiles/tile_garden.png', width: 64, height: 64, pixelArt: true },

  // Buildings (10)
  // 64x64: factory, house, skyscraper
  { key: 'building_skyscraper', category: 'building', src: '/assets/buildings/building_skyscraper.png', width: 64, height: 64, pixelArt: true },
  { key: 'building_house', category: 'building', src: '/assets/buildings/building_house.png', width: 64, height: 64, pixelArt: true },
  { key: 'building_factory', category: 'building', src: '/assets/buildings/building_factory.png', width: 64, height: 64, pixelArt: true },
  // 32x48: construction, lab, library, monument, office, ruins, shop
  { key: 'building_office', category: 'building', src: '/assets/buildings/building_office.png', width: 32, height: 48, pixelArt: true },
  { key: 'building_library', category: 'building', src: '/assets/buildings/building_library.png', width: 32, height: 48, pixelArt: true },
  { key: 'building_lab', category: 'building', src: '/assets/buildings/building_lab.png', width: 32, height: 48, pixelArt: true },
  { key: 'building_shop', category: 'building', src: '/assets/buildings/building_shop.png', width: 32, height: 48, pixelArt: true },
  { key: 'building_monument', category: 'building', src: '/assets/buildings/building_monument.png', width: 32, height: 48, pixelArt: true },
  { key: 'building_ruins', category: 'building', src: '/assets/buildings/building_ruins.png', width: 32, height: 48, pixelArt: true },
  { key: 'building_construction', category: 'building', src: '/assets/buildings/building_construction.png', width: 32, height: 48, pixelArt: true },

  // Decor (13)
  // Special sizes: crane (64x80), tree (48x64), streetlamp (32x48)
  // Rest are 32x32
  { key: 'decor_crane', category: 'decor', src: '/assets/decor/decor_crane.png', width: 64, height: 80, pixelArt: true },
  { key: 'decor_tree', category: 'decor', src: '/assets/decor/decor_tree.png', width: 48, height: 64, pixelArt: true },
  { key: 'decor_streetlamp', category: 'decor', src: '/assets/decor/decor_streetlamp.png', width: 32, height: 48, pixelArt: true },
  { key: 'decor_bench', category: 'decor', src: '/assets/decor/decor_bench.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_fountain', category: 'decor', src: '/assets/decor/decor_fountain.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_dead_tree', category: 'decor', src: '/assets/decor/decor_dead_tree.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_statue', category: 'decor', src: '/assets/decor/decor_statue.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_sign', category: 'decor', src: '/assets/decor/decor_sign.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_garden', category: 'decor', src: '/assets/decor/decor_garden.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_person', category: 'decor', src: '/assets/decor/decor_person.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_person_up', category: 'decor', src: '/assets/decor/decor_person_up.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_car', category: 'decor', src: '/assets/decor/decor_car.png', width: 32, height: 32, pixelArt: true },
  { key: 'decor_car_up', category: 'decor', src: '/assets/decor/decor_car_up.png', width: 32, height: 32, pixelArt: true },
];

// Helper functions
export function getAssetsByCategory(category: AssetCategory): AssetEntry[] {
  return ASSET_MANIFEST.filter(asset => asset.category === category);
}

export function getAssetEntry(key: string): AssetEntry | undefined {
  return ASSET_MANIFEST.find(asset => asset.key === key);
}

export function buildAssetUrlMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const asset of ASSET_MANIFEST) {
    map.set(asset.key, asset.src);
  }
  return map;
}

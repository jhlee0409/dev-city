// === App Constants ===
export const APP_NAME = 'Dev-Verse City';
export const APP_DESCRIPTION = 'Visualize your GitHub repositories as an isometric pixel art city';

// === Owner Configuration ===
export const OWNER_USERNAME = 'jhlee0409';

// === Grid Constants ===
export const DISTRICT_SIZE = 15;         // 15x15 tiles per district
export const TILE_SIZE = 32;             // 32px isometric tiles (logical size for data model)
// Note: IsometricRenderer.ts uses its own TILE_WIDTH=64 for rendering.
// These constants are for the data model only, not for rendering calculations.

// === Asset Generation ===
export const ASSET_TILE_SIZE = 32;
export const ASSET_BUILDING_MIN_SIZE = 48;
export const ASSET_BUILDING_MAX_SIZE = 128;
export const ASSET_DECOR_SIZE = 32;
export const ASSET_GENERATION_CONCURRENCY = 5;

// === GitHub API ===
export const GITHUB_SYNC_INTERVAL_HOURS = 6;
export const GITHUB_API_MAX_REPOS = 100;

// === Viewport ===
export const DEFAULT_ZOOM = 1;
export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;
export const PAN_SPEED = 1;

// === Activity Thresholds ===
export const ACTIVITY_THRESHOLDS = {
  bustling: { commitsWeekly: 20, lastPushDays: 1 },
  active: { commitsWeekly: 5, lastPushDays: 7 },
  quiet: { commitsWeekly: 1, lastPushDays: 30 },
  dormant: { commitsWeekly: 0, lastPushDays: 180 },
  // anything beyond dormant is "abandoned"
} as const;

// === Building Height Thresholds (based on stars + LOC) ===
export const BUILDING_HEIGHT_THRESHOLDS = {
  1: { minScore: 0 },
  2: { minScore: 10 },
  3: { minScore: 50 },
  4: { minScore: 200 },
  5: { minScore: 1000 },
} as const;

// === Language Theme Colors (for UI, not tiles) ===
export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3572A5',
  Rust: '#dea584',
  Go: '#00ADD8',
  Java: '#b07219',
  'C++': '#f34b7d',
  Ruby: '#701516',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  default: '#8b949e',
};

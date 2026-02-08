import type { NormalizedRepoData } from '@/lib/github/normalizer';
import type {
  BuildingType,
  LanguageTheme,
  ActivityLevel,
  DecorType,
  CityAttributes,
  TileType,
} from './types';
import { daysSince, simpleHash } from '@/lib/utils/helpers';

/**
 * Checks for special building types based on archive status.
 */
function checkArchivedBuildingType(repo: NormalizedRepoData): BuildingType | null {
  if (!repo.isArchived) return null;
  return repo.stars > 50 ? 'monument' : 'ruins';
}

/**
 * Checks for construction site (very new repositories).
 */
function checkConstructionType(repo: NormalizedRepoData): BuildingType | null {
  const ageDays = daysSince(repo.createdAt);
  if (repo.maturityLevel === 'new' && ageDays < 7) {
    return 'construction';
  }
  return null;
}

/**
 * Checks for high-impact building types (skyscraper, factory).
 */
function checkHighImpactType(repo: NormalizedRepoData): BuildingType | null {
  if (repo.stars > 100 && repo.totalCommits > 500) return 'skyscraper';
  if (repo.linesOfCode > 50000) return 'factory';
  return null;
}

/**
 * Selects a building type variant based on hash and probability distribution.
 */
function selectVariantByProbability(
  hash: number,
  variants: Array<{ threshold: number; type: BuildingType }>,
): BuildingType {
  const value = hash % 10;
  for (const variant of variants) {
    if (value < variant.threshold) return variant.type;
  }
  return variants[variants.length - 1].type;
}

/**
 * Determines building type for TypeScript/JavaScript repositories.
 */
function getTypeScriptBuildingType(hash: number): BuildingType {
  return selectVariantByProbability(hash, [
    { threshold: 3, type: 'office' },     // 30%
    { threshold: 5, type: 'shop' },       // 20%
    { threshold: 7, type: 'lab' },        // 20%
    { threshold: 9, type: 'house' },      // 20%
    { threshold: 10, type: 'library' },   // 10%
  ]);
}

/**
 * Determines building type for Python repositories.
 */
function getPythonBuildingType(hash: number): BuildingType {
  return selectVariantByProbability(hash, [
    { threshold: 4, type: 'lab' },        // 40%
    { threshold: 7, type: 'office' },     // 30%
    { threshold: 9, type: 'library' },    // 20%
    { threshold: 10, type: 'factory' },   // 10%
  ]);
}

/**
 * Maps programming language to building type with hash-based variation.
 */
function mapLanguageToBuildingType(language: string, hash: number): BuildingType {
  // Languages with variants
  if (language === 'TypeScript' || language === 'JavaScript') {
    return getTypeScriptBuildingType(hash);
  }
  if (language === 'Python') {
    return getPythonBuildingType(hash);
  }

  // Direct language mappings
  const languageMap: Record<string, BuildingType> = {
    'Rust': 'factory',
    'C': 'factory',
    'C++': 'factory',
    'Java': 'office',
    'Kotlin': 'office',
    'Ruby': 'shop',
    'Swift': 'library',
    'Go': 'office',
    'HTML': 'shop',
    'CSS': 'shop',
    'Vue': 'shop',
    'Svelte': 'shop',
    'Shell': 'factory',
    'Dockerfile': 'factory',
  };

  return languageMap[language] ?? null;
}

/**
 * Selects a fallback building type when no specific mapping exists.
 */
function getFallbackBuildingType(hash: number): BuildingType {
  const options: BuildingType[] = ['house', 'office', 'shop', 'lab', 'library', 'factory'];
  return options[hash % options.length];
}

// === Building Type Determination ===
function determineBuildingType(repo: NormalizedRepoData): BuildingType {
  // Check special cases first
  const archivedType = checkArchivedBuildingType(repo);
  if (archivedType) return archivedType;

  const constructionType = checkConstructionType(repo);
  if (constructionType) return constructionType;

  const highImpactType = checkHighImpactType(repo);
  if (highImpactType) return highImpactType;

  // Language-based mapping with hash variation
  const hash = simpleHash(repo.name);
  const languageType = mapLanguageToBuildingType(repo.primaryLanguage, hash);
  if (languageType) return languageType;

  // Fallback to hash-based selection
  return getFallbackBuildingType(hash);
}

/**
 * Calculates floor count based on star count.
 */
function calculateFloorsFromStars(stars: number): number {
  if (stars > 100) return 5;
  if (stars > 30) return 4;
  if (stars > 10) return 3;
  if (stars > 2) return 2;
  return 1;
}

/**
 * Calculates floor count based on commit count.
 */
function calculateFloorsFromCommits(commits: number): number {
  if (commits > 1000) return 5;
  if (commits > 200) return 4;
  if (commits > 50) return 3;
  if (commits > 10) return 2;
  return 1;
}

/**
 * Calculates floor count based on lines of code.
 */
function calculateFloorsFromLOC(linesOfCode: number): number {
  if (linesOfCode > 20000) return 4;
  if (linesOfCode > 5000) return 3;
  if (linesOfCode > 1000) return 2;
  return 1;
}

// === Building Height (Floors) ===
function determineBuildingHeight(repo: NormalizedRepoData): number {
  const starFloors = calculateFloorsFromStars(repo.stars);
  const commitFloors = calculateFloorsFromCommits(repo.totalCommits);
  const locFloors = calculateFloorsFromLOC(repo.linesOfCode);

  // Take the maximum of all metrics, capped at 5 floors
  return Math.min(5, Math.max(starFloors, commitFloors, locFloors));
}

// === Language Theme ===
function mapLanguageToTheme(language: string): LanguageTheme {
  const map: Record<string, LanguageTheme> = {
    'TypeScript': 'typescript_modern',
    'JavaScript': 'javascript_neon',
    'Python': 'python_nature',
    'Rust': 'rust_industrial',
    'Go': 'go_minimal',
    'Java': 'java_corporate',
    'Kotlin': 'java_corporate',
    'C': 'cpp_brutalist',
    'C++': 'cpp_brutalist',
    'Ruby': 'ruby_ornate',
    'Swift': 'swift_sleek',
  };
  return map[language] ?? 'default_generic';
}

// === Auxiliary Building ===
function determineAuxiliaryBuilding(repo: NormalizedRepoData): BuildingType | null {
  const { forks, contributors, topics } = repo;

  if (forks > 20 || contributors > 10) return 'office';
  if (topics.some(t => ['docs', 'documentation'].includes(t))) return 'library';
  if (forks > 5) return 'shop';
  if (contributors > 3) return 'house';
  return null;
}

// === Activity Level ===
function determineActivityLevel(repo: NormalizedRepoData): ActivityLevel {
  const daysSinceLastPush = daysSince(repo.lastPushAt);
  const recentCommits = repo.commitActivity.slice(-4);
  const weeklyAvg = recentCommits.length > 0
    ? recentCommits.reduce((a, b) => a + b, 0) / recentCommits.length
    : 0;

  if (daysSinceLastPush < 7 && weeklyAvg > 3) return 'bustling';
  if (daysSinceLastPush < 30) return 'active';
  if (daysSinceLastPush < 180) return 'quiet';
  if (daysSinceLastPush < 730) return 'dormant';  // 2 years instead of 180 days
  return 'abandoned';
}

/**
 * Selects two baseline decor items using hash-based selection.
 */
function selectBaselineDecor(hash: number): DecorType[] {
  const baselinePool: DecorType[] = ['tree', 'bench', 'streetlamp', 'sign', 'garden', 'fountain'];
  const baseline1 = baselinePool[hash % baselinePool.length];
  const baseline2 = baselinePool[(hash + 3) % baselinePool.length];

  if (baseline1 !== baseline2) {
    return [baseline1, baseline2];
  }

  // If duplicate, select a different third option
  const baseline3 = baselinePool[(hash + 5) % baselinePool.length];
  return [baseline1, baseline3];
}

/**
 * Adds decor items based on repository activity level.
 */
function addActivityDecor(decor: DecorType[], activityLevel: ActivityLevel): void {
  const activityMap: Record<ActivityLevel, DecorType[]> = {
    'bustling': ['person', 'crane'],
    'active': ['tree', 'person'],
    'quiet': ['bench'],
    'dormant': ['tree'],
    'abandoned': ['dead_tree'],
  };

  const items = activityMap[activityLevel];
  if (items) {
    decor.push(...items);
  }
}

/**
 * Adds decor items based on star count.
 */
function addStarDecor(decor: DecorType[], stars: number): void {
  if (stars > 100) {
    decor.push('statue');
  } else if (stars > 50) {
    decor.push('fountain');
  }
}

/**
 * Adds decor items based on contributor count.
 */
function addContributorDecor(decor: DecorType[], contributors: number): void {
  if (contributors > 3) {
    decor.push('person', 'garden');
  }
}

// === Decor Items ===
function determineDecor(repo: NormalizedRepoData): DecorType[] {
  const decor: DecorType[] = [];
  const hash = simpleHash(repo.name);
  const actLevel = determineActivityLevel(repo);

  // Start with baseline decor (2 items)
  decor.push(...selectBaselineDecor(hash));

  // Add bonus decor based on various metrics
  addActivityDecor(decor, actLevel);
  addStarDecor(decor, repo.stars);
  addContributorDecor(decor, repo.contributors);

  // Limit to 5 decor items maximum
  return decor.slice(0, 5);
}

/**
 * Maps programming language to a base tile theme.
 */
function mapLanguageToTileTheme(language: string, hash: number): TileType {
  // Group 1: Modern web/systems languages → grass
  if (language === 'TypeScript' || language === 'JavaScript' || language === 'Go') {
    return 'grass';
  }

  // Group 2: Python and web markup → garden
  if (language === 'Python' || language === 'HTML' || language === 'CSS') {
    return 'garden';
  }

  // Group 3: Compiled/corporate languages → plaza
  if (
    language === 'Rust' ||
    language === 'C' ||
    language === 'C++' ||
    language === 'Java' ||
    language === 'Kotlin'
  ) {
    return 'plaza';
  }

  // Group 4: Specific languages
  if (language === 'Ruby') return 'sand';
  if (language === 'Shell') return 'dirt';

  // Fallback: hash-based selection
  const options: TileType[] = ['grass', 'sand', 'plaza', 'garden'];
  return options[hash % options.length];
}

/**
 * Degrades tile theme for abandoned repositories.
 */
function applyAbandonmentDegradation(baseTheme: TileType, actLevel: ActivityLevel): TileType {
  if (actLevel !== 'abandoned') return baseTheme;

  // Degrade grass → dirt, garden → sand for abandoned repos
  if (baseTheme === 'grass') return 'dirt';
  if (baseTheme === 'garden') return 'sand';

  return baseTheme;
}

// === Tile Theme ===
function determineTileTheme(repo: NormalizedRepoData): TileType {
  const hash = simpleHash(repo.name);
  const actLevel = determineActivityLevel(repo);

  const baseTheme = mapLanguageToTileTheme(repo.primaryLanguage, hash);
  return applyAbandonmentDegradation(baseTheme, actLevel);
}

// === Main Export ===
export function mapRepoToCityAttributes(repo: NormalizedRepoData): CityAttributes {
  return {
    buildingType: determineBuildingType(repo),
    buildingFloors: determineBuildingHeight(repo),
    languageTheme: mapLanguageToTheme(repo.primaryLanguage),
    auxiliaryBuilding: determineAuxiliaryBuilding(repo),
    decor: determineDecor(repo),
    activityLevel: determineActivityLevel(repo),
    tileTheme: determineTileTheme(repo),
  };
}

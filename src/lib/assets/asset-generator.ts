import type { AssetDefinition } from './types';
import { AssetCache } from './asset-cache';
import { PixelLabClient } from './pixellab-client';

export interface GenerationProgress {
  total: number;
  completed: number;
  current: string;
  failed: string[];
}

export type ProgressCallback = (progress: GenerationProgress) => void;

/**
 * Orchestrates asset generation through PixelLab with Firebase Storage caching.
 */
export class AssetGenerator {
  constructor(
    private readonly pixellab: PixelLabClient,
    private readonly cache: AssetCache,
  ) {}

  /**
   * Generate a single asset. Checks cache first, generates if missing.
   * Returns the download URL.
   */
  async generateAsset(definition: AssetDefinition): Promise<string> {
    // 1. Check cache
    const cachedUrl = await this.cache.getUrl(definition.key);
    if (cachedUrl) return cachedUrl;

    // 2. Generate based on method
    let imageData: Uint8Array;

    switch (definition.method) {
      case 'isometric_tile': {
        const result = await this.pixellab.createIsometricTile({
          description: definition.prompt,
          size: definition.size,
          tileShape: definition.tileShape ?? 'block',
        });
        if (result.imageData) {
          imageData = result.imageData;
        } else if (result.imageUrl) {
          imageData = await this.pixellab.downloadImage(result.imageUrl);
        } else {
          throw new Error(`No image data returned for ${definition.key}`);
        }
        break;
      }
      case 'map_object': {
        const result = await this.pixellab.createMapObject({
          description: definition.prompt,
          width: definition.objectSize?.width ?? definition.size,
          height: definition.objectSize?.height ?? definition.size,
          view: definition.view ?? 'low top-down',
        });
        if (result.imageData) {
          imageData = result.imageData;
        } else if (result.imageUrl) {
          imageData = await this.pixellab.downloadImage(result.imageUrl);
        } else {
          throw new Error(`No image data returned for ${definition.key}`);
        }
        break;
      }
      default:
        throw new Error(`Unknown asset method: ${definition.method}`);
    }

    // 3. Upload to Firebase Storage via cache
    const url = await this.cache.store(definition.key, imageData);
    return url;
  }

  /**
   * Generate multiple assets with concurrency control.
   * Returns a Map of assetKey -> download URL.
   */
  async generateBatch(
    definitions: AssetDefinition[],
    concurrency = 5,
    onProgress?: ProgressCallback,
  ): Promise<Map<string, string>> {
    const results = new Map<string, string>();
    const failed: string[] = [];
    const queue = [...definitions];
    let completed = 0;

    const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (queue.length > 0) {
        const def = queue.shift()!;
        try {
          const url = await this.generateAsset(def);
          results.set(def.key, url);
        } catch (error) {
          console.error(`Failed to generate ${def.key}:`, error);
          failed.push(def.key);
          // Use fallback path
          results.set(def.key, `/fallback-tiles/${def.key}.png`);
        }
        completed++;
        onProgress?.({
          total: definitions.length,
          completed,
          current: def.key,
          failed,
        });
      }
    });

    await Promise.all(workers);
    return results;
  }

  /**
   * Generate all required assets for a city.
   * Determines which assets are missing and generates only those.
   */
  async generateCityAssets(
    requiredKeys: string[],
    definitions: AssetDefinition[],
    concurrency = 5,
    onProgress?: ProgressCallback,
  ): Promise<Map<string, string>> {
    // Find which assets need generation
    const missingKeys = await this.cache.findMissing(requiredKeys);
    const toGenerate = definitions.filter(d => missingKeys.includes(d.key));

    // Get URLs for existing assets
    const existingUrls = await this.cache.bulkGetUrls(
      requiredKeys.filter(k => !missingKeys.includes(k))
    );

    // Generate missing assets
    const newUrls = toGenerate.length > 0
      ? await this.generateBatch(toGenerate, concurrency, onProgress)
      : new Map<string, string>();

    // Merge results
    const allUrls = new Map([...existingUrls, ...newUrls]);
    return allUrls;
  }
}

import { ref, getDownloadURL, uploadBytes, listAll, getMetadata } from 'firebase/storage';
import { storage } from '@/lib/firebase/config';

/**
 * Asset cache layer using Firebase Storage.
 * Checks for existing assets before triggering generation.
 * Storage path convention: assets/{assetKey}.png
 */
export class AssetCache {
  private urlCache = new Map<string, string>();
  private readonly basePath = 'assets';

  /**
   * Check if an asset already exists in storage.
   */
  async has(assetKey: string): Promise<boolean> {
    if (this.urlCache.has(assetKey)) return true;

    try {
      const storageRef = ref(storage, `${this.basePath}/${assetKey}.png`);
      await getMetadata(storageRef);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get the download URL for an existing asset.
   * Returns null if asset doesn't exist.
   */
  async getUrl(assetKey: string): Promise<string | null> {
    const cached = this.urlCache.get(assetKey);
    if (cached) return cached;

    try {
      const storageRef = ref(storage, `${this.basePath}/${assetKey}.png`);
      const url = await getDownloadURL(storageRef);
      this.urlCache.set(assetKey, url);
      return url;
    } catch {
      return null;
    }
  }

  /**
   * Store a newly generated asset in Firebase Storage.
   * Returns the public download URL.
   */
  async store(assetKey: string, imageData: Uint8Array): Promise<string> {
    const storageRef = ref(storage, `${this.basePath}/${assetKey}.png`);
    await uploadBytes(storageRef, imageData, {
      contentType: 'image/png',
      customMetadata: {
        assetKey,
        generatedAt: new Date().toISOString(),
      },
    });
    const url = await getDownloadURL(storageRef);
    this.urlCache.set(assetKey, url);
    return url;
  }

  /**
   * Get all cached asset keys from Firebase Storage.
   */
  async listCachedAssets(): Promise<string[]> {
    try {
      const listRef = ref(storage, this.basePath);
      const result = await listAll(listRef);
      return result.items.map(item => item.name.replace('.png', ''));
    } catch {
      return [];
    }
  }

  /**
   * Determine which assets from a list need to be generated.
   * Returns only keys not already in Storage.
   */
  async findMissing(requiredKeys: string[]): Promise<string[]> {
    const existing = new Set(await this.listCachedAssets());
    return requiredKeys.filter(key => !existing.has(key));
  }

  /**
   * Clear the in-memory URL cache.
   */
  clearMemoryCache(): void {
    this.urlCache.clear();
  }

  /**
   * Bulk resolve URLs for a list of asset keys.
   * Returns a Map of key -> url (only for found assets).
   */
  async bulkGetUrls(assetKeys: string[]): Promise<Map<string, string>> {
    const results = new Map<string, string>();

    const promises = assetKeys.map(async (key) => {
      const url = await this.getUrl(key);
      if (url) {
        results.set(key, url);
      }
    });

    await Promise.all(promises);
    return results;
  }
}

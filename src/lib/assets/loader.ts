import { Assets, Texture } from 'pixi.js';
import { ASSET_MANIFEST, type AssetCategory } from './manifest';

export class AssetLoader {
  private loaded = false;

  async loadAll(): Promise<void> {
    if (this.loaded) return;

    // Load each asset individually via Assets.load (no Assets.init needed)
    const loadPromises = ASSET_MANIFEST.map(entry =>
      Assets.load({
        alias: entry.key,
        src: entry.src,
        data: entry.pixelArt ? { scaleMode: 'nearest' as const } : undefined,
      }).catch((err: unknown) => {
        console.warn(`Failed to load asset ${entry.key}:`, err);
        return null;
      })
    );

    await Promise.all(loadPromises);
    this.loaded = true;
  }

  async loadCategory(category: AssetCategory): Promise<void> {
    const entries = ASSET_MANIFEST.filter(a => a.category === category);
    const loadPromises = entries.map(entry =>
      Assets.load({
        alias: entry.key,
        src: entry.src,
        data: entry.pixelArt ? { scaleMode: 'nearest' as const } : undefined,
      }).catch((err: unknown) => {
        console.warn(`Failed to load asset ${entry.key}:`, err);
        return null;
      })
    );
    await Promise.all(loadPromises);
  }

  getTexture(key: string): Texture | undefined {
    return Assets.get(key);
  }
}

export const assetLoader = new AssetLoader();

import { NextRequest, NextResponse } from 'next/server';
import { PixelLabClient } from '@/lib/assets/pixellab-client';
import { AssetCache } from '@/lib/assets/asset-cache';
import { AssetGenerator } from '@/lib/assets/asset-generator';
import { COMMON_GROUND_TILES, DECOR_DEFINITIONS, buildingPrompt } from '@/lib/assets/types';
import type { AssetDefinition } from '@/lib/assets/types';

const LANGUAGE_STYLES = [
  'typescript', 'javascript', 'python', 'rust', 'go',
  'java', 'cpp', 'ruby', 'swift', 'default',
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mode } = body as { mode?: 'bootstrap' | 'custom' };

    const apiKey = process.env.PIXELLAB_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'PIXELLAB_API_KEY not configured' },
        { status: 500 },
      );
    }

    const pixellab = new PixelLabClient(apiKey);
    const cache = new AssetCache();
    const generator = new AssetGenerator(pixellab, cache);

    if (mode === 'bootstrap') {
      // Generate all common ground tiles
      const groundResults = await generator.generateBatch(COMMON_GROUND_TILES, 3);

      // Generate sample building for each language theme
      const languageBuildings = LANGUAGE_STYLES.map(lang =>
        buildingPrompt(lang, 'office', 3)
      );
      const buildingResults = await generator.generateBatch(languageBuildings, 3);

      // Generate all common decorations
      const decorDefs: AssetDefinition[] = Object.entries(DECOR_DEFINITIONS).map(([key, def]) => ({
        ...def,
        key: `decor_${key}`,
      }));
      const decorResults = await generator.generateBatch(decorDefs, 3);

      return NextResponse.json({
        success: true,
        ground: Object.fromEntries(groundResults),
        buildings: Object.fromEntries(buildingResults),
        decor: Object.fromEntries(decorResults),
        total: groundResults.size + buildingResults.size + decorResults.size,
      });
    }

    // Custom asset generation
    const { assetKeys, definitions } = body as {
      assetKeys?: string[];
      definitions?: AssetDefinition[];
    };

    if (!assetKeys?.length || !definitions?.length) {
      return NextResponse.json(
        { error: 'Missing assetKeys or definitions for custom mode' },
        { status: 400 },
      );
    }

    const results = await generator.generateCityAssets(assetKeys, definitions, 5);

    return NextResponse.json({
      success: true,
      assets: Object.fromEntries(results),
      total: results.size,
    });
  } catch (error) {
    console.error('[API /generate/assets] Error:', error);
    return NextResponse.json(
      { error: 'Asset generation failed' },
      { status: 500 },
    );
  }
}

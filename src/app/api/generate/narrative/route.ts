import { NextRequest, NextResponse } from 'next/server';
import { generateCityNarrative } from '@/lib/city/narrative';
import type { NormalizedRepoData } from '@/lib/github/normalizer';
import type { CityLayout } from '@/lib/city/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, repos, cityLayout } = body as {
      username?: string;
      repos?: NormalizedRepoData[];
      cityLayout?: CityLayout;
    };

    if (!username || !repos || !cityLayout) {
      return NextResponse.json(
        { error: 'Missing username, repos, or cityLayout' },
        { status: 400 },
      );
    }

    // Restore Date objects from JSON serialization
    const restoredRepos = repos.map(r => ({
      ...r,
      createdAt: new Date(r.createdAt),
      updatedAt: new Date(r.updatedAt),
      lastPushAt: new Date(r.lastPushAt),
    }));

    const restoredLayout: CityLayout = {
      ...cityLayout,
      generatedAt: new Date(cityLayout.generatedAt),
    };

    const narrative = await generateCityNarrative(username, restoredRepos, restoredLayout);

    return NextResponse.json({
      success: true,
      narrative,
    });
  } catch (error) {
    console.error('[API /generate/narrative] Error:', error);
    return NextResponse.json(
      { error: 'Narrative generation failed' },
      { status: 500 },
    );
  }
}

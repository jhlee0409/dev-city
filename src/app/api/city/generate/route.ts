import { NextResponse } from 'next/server';
import { GitHubClient } from '@/lib/github/client';
import { DataCollector } from '@/lib/github/data-collector';
import { mapRepoToCityAttributes } from '@/lib/city/metrics-mapper';
import { generateDistrict } from '@/lib/city/district-generator';
import { generateMetaGrid } from '@/lib/city/meta-grid';
import { generateCityNarrative } from '@/lib/city/narrative';
import { adminDb } from '@/lib/firebase/admin';
import { OWNER_USERNAME } from '@/lib/utils/constants';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST() {
  try {
    console.log('[City Generation] Starting full pipeline...');

    // Step 1: Initialize GitHub client
    const githubPat = process.env.GITHUB_PAT;
    if (!githubPat) {
      console.error('[City Generation] GITHUB_PAT not found');
      return NextResponse.json(
        { error: 'GITHUB_PAT environment variable not set' },
        { status: 500 }
      );
    }

    const githubClient = new GitHubClient(githubPat);
    console.log('[City Generation] GitHub client initialized');

    // Step 2: Collect repository data
    console.log(`[City Generation] Collecting repos for ${OWNER_USERNAME}...`);
    const collector = new DataCollector(githubClient);
    const repos = await collector.collectAll(OWNER_USERNAME);
    console.log(`[City Generation] Collected ${repos.length} repositories`);

    // Step 3: Generate meta grid layout (determines positions)
    console.log('[City Generation] Generating meta grid layout...');
    const cityLayout = generateMetaGrid(repos);
    console.log(`[City Generation] Generated layout: ${cityLayout.totalWidth}x${cityLayout.totalHeight}`);

    // Step 4: Map repos to city attributes and generate districts
    console.log('[City Generation] Generating districts...');
    const districts = repos.map((repo) => {
      const attrs = mapRepoToCityAttributes(repo);
      const position = cityLayout.metaGrid.find(p => p.repoId === repo.id);
      return generateDistrict(repo, attrs, {
        gridX: position?.gridX ?? 0,
        gridY: position?.gridY ?? 0,
      });
    });
    console.log(`[City Generation] Generated ${districts.length} districts`);

    // Step 5: Save layout to Firestore
    console.log('[City Generation] Saving layout to Firestore...');
    await adminDb.doc(`cities/${OWNER_USERNAME}/city/layout`).set({
      ...cityLayout,
      generatedAt: FieldValue.serverTimestamp(),
    });
    console.log('[City Generation] Layout saved');

    // Step 6: Save districts to Firestore (batched)
    console.log('[City Generation] Saving districts to Firestore...');
    const batchSize = 450;
    for (let i = 0; i < districts.length; i += batchSize) {
      const batch = adminDb.batch();
      const chunk = districts.slice(i, i + batchSize);

      for (const district of chunk) {
        const ref = adminDb.doc(`cities/${OWNER_USERNAME}/districts/${district.repoId}`);
        // Flatten tiles 2D array to 1D for Firestore (nested arrays not allowed)
        const flatDistrict = {
          ...district,
          tiles: district.tiles.flat(),
          generatedAt: FieldValue.serverTimestamp(),
        };
        batch.set(ref, flatDistrict);
      }

      await batch.commit();
      console.log(`[City Generation] Saved districts batch ${Math.floor(i / batchSize) + 1}`);
    }
    console.log(`[City Generation] All ${districts.length} districts saved`);

    // Step 7: Generate city narrative
    console.log('[City Generation] Generating city narrative...');
    const narrative = await generateCityNarrative(OWNER_USERNAME, repos, cityLayout);
    console.log('[City Generation] Narrative generated');

    // Step 8: Save narrative to Firestore
    console.log('[City Generation] Saving narrative to Firestore...');
    await adminDb.doc(`cities/${OWNER_USERNAME}/city/narrative`).set({
      ...narrative,
      generatedAt: FieldValue.serverTimestamp(),
    });
    console.log('[City Generation] Narrative saved');

    console.log('[City Generation] Pipeline completed successfully');

    return NextResponse.json({
      success: true,
      repoCount: repos.length,
      districtCount: districts.length,
      message: 'City generation completed successfully',
    });

  } catch (error) {
    console.error('[City Generation] Pipeline failed:', error);

    return NextResponse.json(
      {
        error: 'City generation failed',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

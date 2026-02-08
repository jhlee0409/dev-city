import { adminDb } from './admin';
import { FieldValue } from 'firebase-admin/firestore';
import type { NormalizedRepoData } from '@/lib/github/normalizer';

// === Types for City Data ===
export interface CityLayout {
  metaGrid: DistrictPosition[];
  totalWidth: number;
  totalHeight: number;
  roads: RoadSegment[];
  generatedAt: Date;
}

export interface DistrictPosition {
  repoId: string;
  gridX: number;
  gridY: number;
  districtSize: number;
}

export interface RoadSegment {
  from: { x: number; y: number };
  to: { x: number; y: number };
  type: 'main' | 'side';
}

export interface AssetMeta {
  url: string;
  type: 'tile' | 'building' | 'decor' | 'character';
  category: string;
  size: number;
  prompt: string;
  generatedAt: Date;
  version: number;
}

export interface CityNarrative {
  cityName: string;
  overview: string;
  districtLore: Record<string, string>;
  generatedAt: Date;
  version: number;
}

// === Repository CRUD (Admin SDK) ===
export async function storeRepoData(
  username: string,
  repos: NormalizedRepoData[],
): Promise<void> {
  const batchSize = 450;
  for (let i = 0; i < repos.length; i += batchSize) {
    const batch = adminDb.batch();
    const chunk = repos.slice(i, i + batchSize);
    for (const repo of chunk) {
      const ref = adminDb.doc(`cities/${username}/repositories/${repo.id}`);
      batch.set(ref, {
        ...repo,
        createdAt: repo.createdAt.toISOString(),
        updatedAt: repo.updatedAt.toISOString(),
        lastPushAt: repo.lastPushAt.toISOString(),
        fetchedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
    }
    await batch.commit();
  }
}

export async function getRepoData(username: string): Promise<NormalizedRepoData[]> {
  const snapshot = await adminDb.collection(`cities/${username}/repositories`).get();
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      ...data,
      id: doc.id,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.updatedAt),
      lastPushAt: new Date(data.lastPushAt),
    } as NormalizedRepoData;
  });
}

// === City Layout CRUD (Admin SDK) ===
export async function storeCityLayout(
  username: string,
  layout: CityLayout,
): Promise<void> {
  await adminDb.doc(`cities/${username}/city/layout`).set({
    ...layout,
    generatedAt: FieldValue.serverTimestamp(),
  });
}

export async function getCityLayout(username: string): Promise<CityLayout | null> {
  const snapshot = await adminDb.doc(`cities/${username}/city/layout`).get();
  if (!snapshot.exists) return null;
  const data = snapshot.data()!;
  return {
    ...data,
    generatedAt: data.generatedAt?.toDate?.() ?? new Date(),
  } as CityLayout;
}

// === Asset Manifest (Admin SDK) ===
export async function storeAssetManifest(
  username: string,
  manifest: Record<string, string>,
): Promise<void> {
  await adminDb.doc(`cities/${username}/city/assetManifest`).set({
    assets: manifest,
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
}

export async function getAssetManifest(
  username: string,
): Promise<Record<string, string>> {
  const snapshot = await adminDb.doc(`cities/${username}/city/assetManifest`).get();
  if (!snapshot.exists) return {};
  return (snapshot.data()!.assets ?? {}) as Record<string, string>;
}

// === Asset Meta (Admin SDK) ===
export async function storeAssetMeta(
  username: string,
  assetKey: string,
  meta: AssetMeta,
): Promise<void> {
  await adminDb.doc(`cities/${username}/assets/${assetKey}`).set({
    ...meta,
    generatedAt: FieldValue.serverTimestamp(),
  });
}

// === Narrative (Admin SDK) ===
export async function storeNarrative(
  username: string,
  narrative: CityNarrative,
): Promise<void> {
  await adminDb.doc(`cities/${username}/city/narrative`).set({
    ...narrative,
    generatedAt: FieldValue.serverTimestamp(),
  });
}

export async function getNarrative(username: string): Promise<CityNarrative | null> {
  const snapshot = await adminDb.doc(`cities/${username}/city/narrative`).get();
  if (!snapshot.exists) return null;
  return snapshot.data() as CityNarrative;
}

// === District Layout (Admin SDK) ===
export async function storeDistrictLayout(
  username: string,
  repoId: string,
  layout: Record<string, unknown>,
): Promise<void> {
  await adminDb.doc(`cities/${username}/districts/${repoId}`).set({
    ...layout,
    generatedAt: FieldValue.serverTimestamp(),
  });
}

export async function getDistrictLayout(
  username: string,
  repoId: string,
): Promise<Record<string, unknown> | null> {
  const snapshot = await adminDb.doc(`cities/${username}/districts/${repoId}`).get();
  if (!snapshot.exists) return null;
  return snapshot.data() as Record<string, unknown>;
}

export async function getAllDistricts(
  username: string,
): Promise<Record<string, Record<string, unknown>>> {
  const snapshot = await adminDb.collection(`cities/${username}/districts`).get();
  const districts: Record<string, Record<string, unknown>> = {};
  for (const d of snapshot.docs) {
    districts[d.id] = d.data();
  }
  return districts;
}

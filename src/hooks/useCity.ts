'use client';

import { useEffect, useState } from 'react';
import { onSnapshot, doc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { CityLayout, District, CityNarrative, Tile } from '@/lib/city/types';
import { isTileType, isActivityLevel } from '@/lib/city/types';
import { DISTRICT_SIZE } from '@/lib/utils/constants';

/** Reconstruct 2D tile grid from flat array stored in Firestore */
function unflattenTiles(flat: Tile[]): Tile[][] {
  const grid: Tile[][] = [];
  for (let y = 0; y < DISTRICT_SIZE; y++) {
    grid.push(flat.slice(y * DISTRICT_SIZE, (y + 1) * DISTRICT_SIZE));
  }
  return grid;
}

interface UseCityResult {
  readonly cityLayout: CityLayout | null;
  readonly districts: District[];
  readonly narrative: CityNarrative | null;
  readonly loading: boolean;
  readonly error: Error | null;
}

export function useCity(username: string): UseCityResult {
  const [cityLayout, setCityLayout] = useState<CityLayout | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [narrative, setNarrative] = useState<CityNarrative | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    // Subscribe to city layout
    const layoutUnsub = onSnapshot(
      doc(db, 'cities', username, 'city', 'layout'),
      (snapshot): void => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const layout = {
            ...data,
            generatedAt: data.generatedAt?.toDate() ?? new Date(),
          };
          setCityLayout(layout as CityLayout);
        }
        setLoading(false);
      },
      (err: Error): void => {
        console.error('City layout listener error:', err);
        setError(err);
        setLoading(false);
      }
    );

    // Subscribe to districts
    const districtsUnsub = onSnapshot(
      collection(db, 'cities', username, 'districts'),
      (snapshot): void => {
        const allDistricts: District[] = [];
        snapshot.forEach((docSnap): void => {
          const data = docSnap.data();
          const tiles = data.tiles ?? [];
          const isNestedArray = Array.isArray(tiles) && Array.isArray(tiles[0]);
          const district = {
            ...data,
            tiles: isNestedArray ? tiles : unflattenTiles(tiles),
          };
          allDistricts.push(district as District);
        });
        setDistricts(allDistricts);
      },
      (err: Error): void => {
        console.error('Districts listener error:', err);
        setError(err);
      }
    );

    // Subscribe to narrative
    const narrativeUnsub = onSnapshot(
      doc(db, 'cities', username, 'city', 'narrative'),
      (snapshot): void => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const narrative = {
            ...data,
            generatedAt: data.generatedAt?.toDate() ?? new Date(),
          };
          setNarrative(narrative as CityNarrative);
        }
      },
      (err: Error): void => {
        console.error('Narrative listener error:', err);
      }
    );

    return (): void => {
      layoutUnsub();
      districtsUnsub();
      narrativeUnsub();
    };
  }, [username]);

  return { cityLayout, districts, narrative, loading, error };
}

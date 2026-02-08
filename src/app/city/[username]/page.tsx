'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { CityNarrative } from '@/lib/city/types';
import { useCity } from '@/hooks/useCity';
import { OWNER_USERNAME } from '@/lib/utils/constants';
import Header from '@/components/ui/Header';
import DistrictPanel from '@/components/ui/DistrictPanel';
import CityOverview from '@/components/ui/CityOverview';
import NarrativePanel from '@/components/ui/NarrativePanel';
import LoadingScreen from '@/components/ui/LoadingScreen';
import MiniMap from '@/components/ui/MiniMap';
import ShareButton from '@/components/ui/ShareButton';
import { CityErrorBoundary } from '@/components/city/CityErrorBoundary';

const CityCanvas = dynamic(() => import('@/components/city/CityCanvas'), {
  ssr: false,
  loading: () => <LoadingScreen message="Initializing renderer..." />,
});

export default function CityPage() {
  const params = useParams<{ username: string }>();
  const username = params.username ?? OWNER_USERNAME;

  const { cityLayout, districts, narrative, loading, error } = useCity(username);
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/city/generate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        console.error('Sync failed:', data.error);
      } else {
        console.log('Sync complete:', data);
      }
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setSyncing(false);
    }
  };

  // Handle district click - match by repoName since ViewportManager emits repoName
  const handleDistrictClick = (repoName: string) => {
    const district = districts.find(d => d.repoName === repoName);
    if (district) {
      setSelectedRepo(district.repoId);
    } else {
      setSelectedRepo(repoName);
    }
  };

  if (loading) {
    return <LoadingScreen message="Loading city data..." stage="connect" />;
  }

  if (error) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center p-8">
          <h2 className="text-xl font-bold mb-2">Failed to load city</h2>
          <p className="text-gray-400">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-900">
      <Header
        username={username}
        narrative={narrative as CityNarrative | null}
        onSync={handleSync}
        syncing={syncing}
      />
      <div className="flex-1 relative overflow-hidden">
        <CityErrorBoundary>
          {cityLayout && (
            <CityCanvas
              cityLayout={cityLayout}
              districts={districts}
              onDistrictClick={handleDistrictClick}
            />
          )}
        </CityErrorBoundary>

        <CityOverview
          cityLayout={cityLayout}
          districts={districts}
          narrative={narrative as CityNarrative | null}
          className="absolute top-4 left-4"
        />

        {selectedRepo && (
          <DistrictPanel
            repoId={selectedRepo}
            district={districts.find(d => d.repoId === selectedRepo)}
            narrative={(narrative as CityNarrative | null)?.districtLore[selectedRepo]}
            onClose={() => setSelectedRepo(null)}
            className="absolute top-4 right-4"
          />
        )}

        <NarrativePanel
          narrative={narrative as CityNarrative | null}
          className="absolute bottom-4 left-4"
        />

        {cityLayout && (
          <MiniMap
            cityLayout={cityLayout}
            districts={districts}
            className="absolute bottom-4 right-4"
          />
        )}

        <ShareButton
          username={username}
          className="absolute top-4 right-4 z-10"
        />
      </div>
    </div>
  );
}

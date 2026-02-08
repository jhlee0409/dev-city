'use client';

import type { CityNarrative } from '@/lib/city/types';

interface HeaderProps {
  username: string;
  narrative: CityNarrative | null;
  onSync?: () => void;
  syncing?: boolean;
}

export default function Header({
  username,
  narrative,
  onSync,
  syncing,
}: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-3 bg-gray-900/90 backdrop-blur-sm border-b border-gray-700 z-50">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-bold text-white tracking-wide" style={{ fontFamily: "'Press Start 2P', monospace" }}>
          {narrative?.cityName ?? `${username}'s City`}
        </h1>
        <span className="text-sm text-gray-400">@{username}</span>
      </div>
      <nav className="flex items-center gap-4">
        {onSync && (
          <button
            onClick={onSync}
            disabled={syncing}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white text-sm font-medium rounded transition-colors"
          >
            {syncing ? 'Syncing...' : 'Sync GitHub'}
          </button>
        )}
      </nav>
    </header>
  );
}

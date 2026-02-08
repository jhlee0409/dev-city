'use client';

import type { District } from '@/lib/city/types';
import { cn } from '@/lib/utils/helpers';

interface DistrictPanelProps {
  repoId: string;
  district?: District;
  narrative?: string;
  onClose: () => void;
  className?: string;
}

export default function DistrictPanel({ repoId, district, narrative, onClose, className }: DistrictPanelProps) {
  return (
    <div className={cn('w-80 bg-gray-800/90 backdrop-blur-sm rounded-lg border border-gray-700 p-4 text-white', className)}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold truncate">{district?.repoName ?? repoId}</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-white text-lg leading-none">&times;</button>
      </div>
      {district && (
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-gray-400">Theme</span><span>{district.theme.split('_')[0]}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Activity</span><span>{district.activityLevel}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Buildings</span><span>{district.buildings.length}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Decor</span><span>{district.decor.length}</span></div>
          {district.buildings[0]?.metadata && (
            <div className="mt-2 pt-2 border-t border-gray-700">
              <div className="flex justify-between"><span className="text-gray-400">Language</span><span>{district.buildings[0].metadata.language}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Stars</span><span>{district.buildings[0].metadata.stars}</span></div>
              {district.buildings[0].metadata.description && (
                <p className="mt-2 text-xs text-gray-400 leading-relaxed">{district.buildings[0].metadata.description}</p>
              )}
            </div>
          )}
        </div>
      )}
      {narrative && (
        <div className="mt-3 pt-3 border-t border-gray-700">
          <h3 className="text-xs text-gray-400 mb-1 uppercase">Lore</h3>
          <p className="text-xs text-gray-300 leading-relaxed italic">{narrative}</p>
        </div>
      )}
    </div>
  );
}

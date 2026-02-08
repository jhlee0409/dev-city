'use client';

import type { CityLayout, District, CityNarrative } from '@/lib/city/types';
import { cn } from '@/lib/utils/helpers';

interface CityOverviewProps {
  cityLayout: CityLayout | null;
  districts: District[];
  narrative: CityNarrative | null;
  className?: string;
}

export default function CityOverview({ cityLayout, districts, narrative, className }: CityOverviewProps) {
  if (!cityLayout) return null;

  const totalRepos = districts.length;
  const activeDistricts = districts.filter(d => d.activityLevel === 'bustling' || d.activityLevel === 'active').length;

  const themes = new Map<string, number>();
  districts.forEach(d => {
    themes.set(d.theme, (themes.get(d.theme) ?? 0) + 1);
  });
  const topThemes = Array.from(themes.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <div className={cn('w-72 bg-gray-800/80 backdrop-blur-sm rounded-lg border border-gray-700 p-4 text-white', className)}>
      <h2 className="text-sm font-bold mb-3 text-gray-300 uppercase tracking-wider">City Overview</h2>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between"><span className="text-gray-400">Districts</span><span>{totalRepos}</span></div>
        <div className="flex justify-between"><span className="text-gray-400">Active</span><span className="text-green-400">{activeDistricts}</span></div>
        <div className="flex justify-between"><span className="text-gray-400">Grid Size</span><span>{cityLayout.totalWidth}x{cityLayout.totalHeight}</span></div>
      </div>
      {topThemes.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-700">
          <h3 className="text-xs text-gray-400 mb-2">Top Languages</h3>
          <div className="flex flex-wrap gap-1">
            {topThemes.map(([theme, count]) => (
              <span key={theme} className="px-2 py-0.5 bg-gray-700 rounded text-xs">{theme.split('_')[0]} ({count})</span>
            ))}
          </div>
        </div>
      )}
      {narrative?.overview && (
        <p className="mt-3 pt-3 border-t border-gray-700 text-xs text-gray-400 leading-relaxed line-clamp-3">{narrative.overview}</p>
      )}
    </div>
  );
}

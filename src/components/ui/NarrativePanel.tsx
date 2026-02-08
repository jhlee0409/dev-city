'use client';

import { useState } from 'react';
import type { CityNarrative } from '@/lib/city/types';
import { cn } from '@/lib/utils/helpers';

interface NarrativePanelProps {
  narrative: CityNarrative | null;
  className?: string;
}

export default function NarrativePanel({ narrative, className }: NarrativePanelProps) {
  const [expanded, setExpanded] = useState(false);

  if (!narrative) return null;

  return (
    <div className={cn('max-w-md bg-gray-800/80 backdrop-blur-sm rounded-lg border border-gray-700 p-4 text-white', className)}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full text-left"
      >
        <h2 className="text-sm font-bold text-gray-300 uppercase tracking-wider">City Lore</h2>
        <span className="text-gray-400 text-xs">{expanded ? 'Hide' : 'Show'}</span>
      </button>
      {expanded && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-gray-300 leading-relaxed">{narrative.overview}</p>
        </div>
      )}
    </div>
  );
}

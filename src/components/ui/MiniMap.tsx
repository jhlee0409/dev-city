'use client';

import { useRef, useEffect } from 'react';
import type { CityLayout, District } from '@/lib/city/types';
import { DISTRICT_SIZE } from '@/lib/utils/constants';
import { cn } from '@/lib/utils/helpers';

interface MiniMapProps {
  cityLayout: CityLayout;
  districts: District[];
  className?: string;
}

export default function MiniMap({ cityLayout, districts, className }: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = 150 / Math.max(cityLayout.totalWidth, cityLayout.totalHeight);
    canvas.width = 150;
    canvas.height = 150;

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, 150, 150);

    for (const district of districts) {
      const stride = DISTRICT_SIZE + 1;
      const x = district.gridX * stride * scale;
      const y = district.gridY * stride * scale;
      const size = DISTRICT_SIZE * scale;

      const activityColors: Record<string, string> = {
        bustling: '#22c55e',
        active: '#3b82f6',
        quiet: '#6b7280',
        dormant: '#92400e',
        abandoned: '#4a4a4a',
      };

      ctx.fillStyle = activityColors[district.activityLevel] ?? '#6b7280';
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = '#374151';
      ctx.strokeRect(x, y, size, size);
    }
  }, [cityLayout, districts]);

  return (
    <div className={cn('bg-gray-800/80 backdrop-blur-sm rounded-lg border border-gray-700 p-2', className)}>
      <canvas ref={canvasRef} className="rounded" />
    </div>
  );
}

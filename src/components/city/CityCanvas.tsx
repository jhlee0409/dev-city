'use client';

import { useEffect, useRef } from 'react';
import { Application } from 'pixi.js';
import { IsometricRenderer } from './IsometricRenderer';
import { ViewportManager } from './ViewportManager';
import type { CityLayout, District } from '@/lib/city/types';

interface CityCanvasProps {
  readonly cityLayout: CityLayout;
  readonly districts: District[];
  readonly onDistrictClick?: (repoId: string) => void;
}

export default function CityCanvas({
  cityLayout,
  districts,
  onDistrictClick,
}: CityCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;

    let destroyed = false;
    const app = new Application();

    const init = async (): Promise<void> => {
      await app.init({
        resizeTo: container,
        backgroundColor: 0x87ceeb,
        antialias: false,
        resolution: window.devicePixelRatio,
        autoDensity: true,
      });

      if (destroyed) return;

      container.appendChild(app.canvas);
      appRef.current = app;

      const renderer = new IsometricRenderer(app);
      await renderer.loadAssets();

      if (destroyed) return;

      renderer.renderCity(cityLayout, districts);

      const viewport = new ViewportManager(app, renderer);
      viewport.enable();
      viewport.onDistrictClick = onDistrictClick;
      viewport.centerOn(cityLayout.totalWidth / 2, cityLayout.totalHeight / 2);
    };

    init().catch((err: unknown) => {
      console.error('Failed to initialize city canvas:', err);
    });

    return (): void => {
      destroyed = true;
      try {
        app.destroy(true);
      } catch (err: unknown) {
        // PixiJS ResizePlugin may throw if init was incomplete
        console.warn('Error during canvas cleanup:', err);
      }
      appRef.current = null;
    };
  }, [cityLayout, districts, onDistrictClick]);

  return <div ref={canvasRef} className="w-full h-full" />;
}

import { Application, Container, FederatedPointerEvent } from 'pixi.js';
import type { IsometricRenderer } from './IsometricRenderer';

export class ViewportManager {
  private app: Application;
  private renderer: IsometricRenderer;
  private container: Container;
  private isDragging = false;
  private lastPosition = { x: 0, y: 0 };
  private scale = 1;
  private minScale = 0.25;
  private maxScale = 3;

  onDistrictClick?: (repoId: string) => void;

  constructor(app: Application, renderer: IsometricRenderer) {
    this.app = app;
    this.renderer = renderer;
    this.container = renderer.getContainer();
  }

  enable(): void {
    const stage = this.app.stage;
    stage.eventMode = 'static';
    stage.hitArea = this.app.screen;

    stage.on('pointerdown', this.onDragStart.bind(this));
    stage.on('pointermove', this.onDragMove.bind(this));
    stage.on('pointerup', this.onDragEnd.bind(this));
    stage.on('pointerupoutside', this.onDragEnd.bind(this));

    this.app.canvas.addEventListener('wheel', this.onWheel.bind(this), { passive: false });

    stage.on('building-click', (metadata: { repoName: string }) => {
      this.onDistrictClick?.(metadata.repoName);
    });
  }

  centerOn(tileX: number, tileY: number): void {
    const screenPos = this.renderer.tileToScreen(tileX, tileY);
    this.container.x = this.app.screen.width / 2 - screenPos.x * this.scale;
    this.container.y = this.app.screen.height / 2 - screenPos.y * this.scale;
  }

  private onDragStart(event: FederatedPointerEvent): void {
    this.isDragging = true;
    this.lastPosition = { x: event.globalX, y: event.globalY };
  }

  private onDragMove(event: FederatedPointerEvent): void {
    if (!this.isDragging) return;
    this.container.x += event.globalX - this.lastPosition.x;
    this.container.y += event.globalY - this.lastPosition.y;
    this.lastPosition = { x: event.globalX, y: event.globalY };
  }

  private onDragEnd(): void {
    this.isDragging = false;
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const direction = event.deltaY > 0 ? -1 : 1;
    const factor = 1 + direction * 0.1;
    const newScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));
    const mouseX = event.offsetX;
    const mouseY = event.offsetY;
    const worldX = (mouseX - this.container.x) / this.scale;
    const worldY = (mouseY - this.container.y) / this.scale;
    this.scale = newScale;
    this.container.scale.set(this.scale);
    this.container.x = mouseX - worldX * this.scale;
    this.container.y = mouseY - worldY * this.scale;
  }
}

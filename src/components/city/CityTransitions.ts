import { Container, Sprite } from 'pixi.js';

/**
 * Animation utilities for city visual transitions.
 */
export class CityTransitions {
  /**
   * Fade in a district's tiles from bottom to top.
   */
  static fadeInDistrict(container: Container, duration = 500): void {
    const children = [...container.children] as Sprite[];
    children.sort((a, b) => b.y - a.y); // bottom first

    children.forEach((child, index) => {
      child.alpha = 0;
      const delay = index * (duration / children.length);

      const startTime = performance.now();
      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime - delay;
        if (elapsed < 0) {
          requestAnimationFrame(animate);
          return;
        }
        const progress = Math.min(1, elapsed / (duration * 0.5));
        child.alpha = progress;
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    });
  }

  /**
   * Animate a building growing from 0 to full height.
   */
  static growBuilding(sprite: Sprite, targetHeight: number, duration = 400): void {
    const originalY = sprite.y;
    const originalHeight = sprite.height;
    sprite.height = 0;
    sprite.y = originalY + originalHeight;

    const startTime = performance.now();
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);

      sprite.height = targetHeight * eased;
      sprite.y = originalY + originalHeight - targetHeight * eased;

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }

  /**
   * Pop-in animation for new decor items.
   */
  static popIn(sprite: Sprite, duration = 300): void {
    sprite.scale.set(0);
    sprite.alpha = 0;

    const startTime = performance.now();
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Bounce ease
      const eased = progress < 0.7
        ? (progress / 0.7) * 1.2
        : 1.2 - (progress - 0.7) / 0.3 * 0.2;

      sprite.scale.set(Math.min(eased, 1.2));
      sprite.alpha = Math.min(1, progress * 2);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        sprite.scale.set(1);
        sprite.alpha = 1;
      }
    };
    requestAnimationFrame(animate);
  }

  /**
   * Smooth color tint transition for activity changes.
   */
  static tintTransition(sprite: Sprite, targetTint: number, duration = 600): void {
    const startTint = sprite.tint as number;
    const startR = (startTint >> 16) & 0xff;
    const startG = (startTint >> 8) & 0xff;
    const startB = startTint & 0xff;
    const endR = (targetTint >> 16) & 0xff;
    const endG = (targetTint >> 8) & 0xff;
    const endB = targetTint & 0xff;

    const startTime = performance.now();
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = progress * progress * (3 - 2 * progress); // smoothstep

      const r = Math.round(startR + (endR - startR) * eased);
      const g = Math.round(startG + (endG - startG) * eased);
      const b = Math.round(startB + (endB - startB) * eased);

      sprite.tint = (r << 16) | (g << 8) | b;

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }
}

import type { AgentId, RotationDir } from '../types';

export const GRID_SIZE = 10;
export const BASE_TILE_W = 68;
export const BASE_TILE_H = 34;

export const ROTATION_LABELS: Record<RotationDir, string> = {
  0: 'Utara (0°)',
  1: 'Timur (90°)',
  2: 'Selatan (180°)',
  3: 'Barat (270°)',
};

export interface IsoCamera {
  originX: number;
  originY: number;
  zoom: number;
  dir: RotationDir;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

/**
 * Rotates a grid point inside the 10x10 studio space by dir * 90 degrees clockwise.
 */
export function rotateGridPoint(gx: number, gy: number, dir: RotationDir): [number, number] {
  switch (dir) {
    case 1:
      return [GRID_SIZE - gy, gx];
    case 2:
      return [GRID_SIZE - gx, GRID_SIZE - gy];
    case 3:
      return [gy, GRID_SIZE - gx];
    case 0:
    default:
      return [gx, gy];
  }
}

/**
 * Projects a grid coordinate (with optional elevation in pixels) to 2D canvas coordinates.
 */
export function gridToScreen(
  gx: number,
  gy: number,
  cam: IsoCamera,
  elevationPx = 0
): ScreenPoint {
  const [rx, ry] = rotateGridPoint(gx, gy, cam.dir);
  const halfW = BASE_TILE_W * 0.5 * cam.zoom;
  const halfH = BASE_TILE_H * 0.5 * cam.zoom;
  return {
    x: cam.originX + (rx - ry) * halfW,
    y: cam.originY + (rx + ry) * halfH - elevationPx * cam.zoom,
  };
}

/**
 * Returns painter's-algorithm depth key so back items draw before front items across all 4 rotations.
 */
export function depthKey(gx: number, gy: number, dir: RotationDir, bias = 0): number {
  const [rx, ry] = rotateGridPoint(gx, gy, dir);
  return rx + ry + bias;
}

export interface BadgeBox {
  id: AgentId;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

/**
 * Resolves 2D overlaps among agent status badges and keeps every badge inside safe viewport margins.
 */
export function resolveBadgeCollisions(
  boxes: BadgeBox[],
  stageWidth: number,
  stageHeight: number
): BadgeBox[] {
  const result = boxes.map((b) => ({ ...b }));
  const padX = 10;
  const padY = 8;
  const minY = 66;
  const maxY = Math.max(minY + 40, stageHeight - 54);

  const clampBox = (b: BadgeBox) => {
    const halfW = b.width * 0.5 + 8;
    b.x = Math.max(halfW, Math.min(Math.max(halfW, stageWidth - halfW), b.x));
    b.y = Math.max(minY + b.height, Math.min(maxY, b.y));
  };

  for (const b of result) {
    clampBox(b);
  }

  for (let iter = 0; iter < 16; iter += 1) {
    let moved = false;
    for (let i = 0; i < result.length; i += 1) {
      const a = result[i];
      if (!a.visible) continue;
      for (let j = i + 1; j < result.length; j += 1) {
        const b = result[j];
        if (!b.visible) continue;

        const dx = b.x - a.x;
        const aTop = a.y - a.height;
        const bTop = b.y - b.height;
        const dy = (bTop + b.height * 0.5) - (aTop + a.height * 0.5);

        const reqX = (a.width + b.width) * 0.5 + padX;
        const reqY = (a.height + b.height) * 0.5 + padY;

        const overlapX = reqX - Math.abs(dx);
        const overlapY = reqY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          if (overlapY <= overlapX * 0.75) {
            const pushY = (overlapY * 0.55) * (dy >= 0 ? 1 : -1);
            a.y -= pushY;
            b.y += pushY;
          } else {
            const pushX = (overlapX * 0.55) * (dx >= 0 ? 1 : -1);
            a.x -= pushX;
            b.x += pushX;
          }
          clampBox(a);
          clampBox(b);
        }
      }
    }
    if (!moved) break;
  }

  return result;
}

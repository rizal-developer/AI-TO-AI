import { describe, expect, it } from 'vitest';
import {
  GRID_SIZE,
  resolveBadgeCollisions,
  rotateGridPoint,
  type BadgeBox,
} from '../src/canvas/isoMath';

describe('Cozy 2.5D Isometric Math & Anti-Overlap Solver', () => {
  it('rotates grid coordinates cleanly across all 4 directions without leaving the 10x10 room', () => {
    const pt: [number, number] = [2.4, 3.1];
    for (const dir of [0, 1, 2, 3] as const) {
      const [rx, ry] = rotateGridPoint(pt[0], pt[1], dir);
      expect(rx).toBeGreaterThanOrEqual(0);
      expect(rx).toBeLessThanOrEqual(GRID_SIZE);
      expect(ry).toBeGreaterThanOrEqual(0);
      expect(ry).toBeLessThanOrEqual(GRID_SIZE);
    }

    // 4 consecutive 90-degree rotations return to exact origin
    let [x, y] = pt;
    for (let step = 0; step < 4; step += 1) {
      [x, y] = rotateGridPoint(x, y, 1);
    }
    expect(x).toBeCloseTo(pt[0], 5);
    expect(y).toBeCloseTo(pt[1], 5);
  });

  it('separates overlapping agent status badges within safe viewport bounds', () => {
    const overlapping: BadgeBox[] = [
      { id: 'mandor', x: 300, y: 200, width: 126, height: 28, visible: true },
      { id: 'developer', x: 310, y: 204, width: 126, height: 28, visible: true },
      { id: 'auditor', x: 305, y: 208, width: 126, height: 28, visible: true },
      { id: 'qa', x: 308, y: 206, width: 126, height: 28, visible: true },
    ];

    const solved = resolveBadgeCollisions(overlapping, 900, 600);
    for (let i = 0; i < solved.length; i += 1) {
      for (let j = i + 1; j < solved.length; j += 1) {
        const a = solved[i];
        const b = solved[j];
        const dx = Math.abs(a.x - b.x);
        const dy = Math.abs(a.y - b.y);
        const overlapsBothAxes = dx < a.width && dy < a.height;
        expect(overlapsBothAxes).toBe(false);
      }
    }
  });
});

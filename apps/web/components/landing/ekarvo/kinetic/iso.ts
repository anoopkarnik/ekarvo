/**
 * Shared 2.5D Isometric Projection Engine
 * Provides consistent light direction, visible top/front/side extrusions,
 * and contact shadows across Drive, Platform, and Products illustrations.
 */

export interface IsoPoint {
  x: number;
  y: number;
}

export interface IsoConfig {
  originX: number;
  originY: number;
  scaleX: number;
  scaleY: number;
  /** Vertical pixel lift per Z unit (1 Z = height unit upward). */
  scaleZ: number;
}

export const DEFAULT_ISO: IsoConfig = {
  originX: 600,
  originY: 180,
  scaleX: 0.866,
  scaleY: 0.44,
  scaleZ: 1,
};

/** Project world (x, y, z) where +x goes right-down, +y goes left-down, +z goes up. */
export function projectIso(
  x: number,
  y: number,
  z: number,
  cfg: IsoConfig = DEFAULT_ISO,
): IsoPoint {
  return {
    x: cfg.originX + (x - y) * cfg.scaleX,
    y: cfg.originY + (x + y) * cfg.scaleY - z * cfg.scaleZ,
  };
}

export function pts(points: readonly IsoPoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

/**
 * Generates SVG polygon point strings for an extruded 3D prism with
 * visible top, left (front-left), and right (front-right) faces.
 */
export function isoPrism(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  cfg: IsoConfig = DEFAULT_ISO,
) {
  const t00 = projectIso(x, y, z + dz, cfg);
  const t10 = projectIso(x + dx, y, z + dz, cfg);
  const t11 = projectIso(x + dx, y + dy, z + dz, cfg);
  const t01 = projectIso(x, y + dy, z + dz, cfg);

  const b10 = projectIso(x + dx, y, z, cfg);
  const b11 = projectIso(x + dx, y + dy, z, cfg);
  const b01 = projectIso(x, y + dy, z, cfg);

  return {
    top: pts([t00, t10, t11, t01]),
    frontLeft: pts([t01, t11, b11, b01]),
    frontRight: pts([t10, t11, b11, b10]),
    centerTop: projectIso(x + dx / 2, y + dy / 2, z + dz, cfg),
    corners: { t00, t10, t11, t01, b10, b11, b01 },
  };
}

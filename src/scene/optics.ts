/**
 * Pure optical math for 3D medieval stained-glass light direction,
 * analytical ray-window plane intersection, Gothic pointed-arch masking,
 * Snell's Law chromatic dispersion, and frame-rate independent damping.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WindowAperture {
  id: string;
  center: Vec3;
  /** Outward-pointing unit normal (pointing toward the outside sun) */
  outwardNormal: Vec3;
  /** Horizontal unit vector along window width */
  right: Vec3;
  /** Vertical unit vector along window height */
  up: Vec3;
  width: number;
  height: number;
  /** Arch style: 'gothic' pointed arch or 'segmental' arched top */
  archStyle: 'gothic' | 'segmental';
}

export interface RayWindowHit {
  hit: boolean;
  t: number;
  u: number;
  v: number;
  inAperture: boolean;
  incidence: number;
}

export type GlassMotif = 'hybrid' | 'cathedral' | 'rosette';
export type CameraPresetId = 'sanctuary' | 'caustics' | 'rose' | 'cloister';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Converts normalized cursor coordinates nx, ny in [-1, 1]
 * (nx = -1 left, +1 right; ny = -1 bottom, +1 top)
 * into a 3D unit vector pointing FROM the interior chamber TOWARD the external sun.
 *
 * The sanctuary opens toward +Z (viewer), with the main cathedral window on the -Z wall
 * and cloister lancet windows on the -X and +X walls.
 * Moving the cursor horizontally swings the sun around the perimeter (-X -> -Z -> +X),
 * while vertical movement adjusts solar elevation so floor caustics stretch or shorten realistically.
 */
export function cursorToSunDirection(nx: number, ny: number): {
  dir: Vec3;
  azimuthDeg: number;
  elevationDeg: number;
} {
  const clampedX = clamp(nx, -1, 1);
  const clampedY = clamp(ny, -1, 1);

  // Azimuth spans -72 deg (west/left exterior) through 0 deg (behind back cathedral wall) to +72 deg (east/right exterior)
  // Inverting X slightly feels physically intuitive: moving mouse left brings the exterior sun to the left,
  // casting colored light beams diagonally across the chamber to the right floor & right wall!
  const azimuthRad = clampedX * (72 * Math.PI) / 180;

  // Elevation spans 16 deg (long dramatic floor streaks) to 56 deg (steep tight pool near sill)
  const elevationRad = ((34 + clampedY * 20) * Math.PI) / 180;

  const cosElev = Math.cos(elevationRad);
  const sinElev = Math.sin(elevationRad);

  // Note: -Z is behind the back sanctuary wall
  const dir = normalize3({
    x: Math.sin(azimuthRad) * cosElev,
    y: sinElev,
    z: -Math.cos(azimuthRad) * cosElev,
  });

  return {
    dir,
    azimuthDeg: Math.round((azimuthRad * 180) / Math.PI),
    elevationDeg: Math.round((elevationRad * 180) / Math.PI),
  };
}

/**
 * Evaluates whether normalized window coordinates (u, v) in [0, 1] x [0, 1]
 * fall inside a Gothic pointed arch or segmental arch aperture.
 */
export function isInsideWindowArch(
  u: number,
  v: number,
  archStyle: 'gothic' | 'segmental' = 'gothic'
): boolean {
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;

  const dx = Math.abs(u - 0.5) * 2.0; // 0 at center, 1 at side jambs

  if (archStyle === 'segmental') {
    // Broad gently curved top arch starting at v = 0.80 (like Ref 1)
    if (v <= 0.80) return true;
    const archY = (v - 0.80) / 0.20;
    const maxY = Math.sqrt(Math.max(0, 1.0 - dx * dx * 0.92));
    return archY <= maxY;
  }

  // Classic Gothic equilateral pointed arch starting at spring line v = 0.64 (like Ref 2)
  const springLine = 0.64;
  if (v <= springLine) return true;
  const ny = (v - springLine) / (1.0 - springLine); // 0 at spring line, 1 at apex
  // Two intersecting circular arcs centered on opposite jambs
  // At dx = 0 (center), arcHeight = 1.0; at dx = 1 (jamb), arcHeight = 0.0
  const maxY = Math.sqrt(Math.max(0, 1.0 - Math.pow((dx + 0.35) / 1.35, 2) + Math.pow(0.35 / 1.35, 2) * (1.0 - dx)));
  // Smooth clean pointed lancet curve: 1 - (dx)^1.45 matches gothic two-centered tracery closely
  const gothicBound = Math.max(0, 1.0 - Math.pow(dx, 1.55));
  return ny <= (maxY * 0.35 + gothicBound * 0.65);
}

/**
 * Analytical 3D ray-plane intersection from an interior surface point toward the external sun
 * against a stained-glass window aperture.
 */
export function intersectRayWithWindow(
  surfacePoint: Vec3,
  sunDir: Vec3,
  windowDef: WindowAperture
): RayWindowHit {
  const denom = dot3(sunDir, windowDef.outwardNormal);
  // Light only enters if sunDir points outward through the window (positive dot with outwardNormal)
  if (denom <= 0.04) {
    return { hit: false, t: -1, u: 0, v: 0, inAperture: false, incidence: 0 };
  }

  const diff = sub3(windowDef.center, surfacePoint);
  const t = dot3(diff, windowDef.outwardNormal) / denom;
  if (t <= 0.01) {
    return { hit: false, t, u: 0, v: 0, inAperture: false, incidence: denom };
  }

  const hitPoint: Vec3 = {
    x: surfacePoint.x + sunDir.x * t,
    y: surfacePoint.y + sunDir.y * t,
    z: surfacePoint.z + sunDir.z * t,
  };

  const rel = sub3(hitPoint, windowDef.center);
  const localX = dot3(rel, windowDef.right);
  const localY = dot3(rel, windowDef.up);

  const u = localX / windowDef.width + 0.5;
  const v = localY / windowDef.height + 0.5;
  const inAperture = isInsideWindowArch(u, v, windowDef.archStyle);

  return {
    hit: inAperture,
    t,
    u,
    v,
    inAperture,
    incidence: denom,
  };
}

/**
 * Computes Snell's Law refracted ray vector for a given index of refraction ratio eta = n1 / n2.
 * incident points IN the direction of ray travel (into the glass); normal points AGAINST incident.
 */
export function refractSnell(incident: Vec3, normal: Vec3, eta: number): Vec3 {
  const I = normalize3(incident);
  const N = normalize3(normal);
  const cosI = clamp(-dot3(N, I), -1, 1);
  const sinT2 = eta * eta * (1.0 - cosI * cosI);
  if (sinT2 >= 1.0) {
    // Total internal reflection fallback
    return normalize3({
      x: I.x + 2 * cosI * N.x,
      y: I.y + 2 * cosI * N.y,
      z: I.z + 2 * cosI * N.z,
    });
  }
  const cosT = Math.sqrt(1.0 - sinT2);
  return normalize3({
    x: eta * I.x + (eta * cosI - cosT) * N.x,
    y: eta * I.y + (eta * cosI - cosT) * N.y,
    z: eta * I.z + (eta * cosI - cosT) * N.z,
  });
}

/**
 * Computes chromatic dispersion angular spread (in radians) between red (ior ~1.51)
 * and blue (ior ~1.545) light entering crown/antique cathedral glass at a given angle.
 */
export function computeChromaticDispersion(
  incident: Vec3,
  normal: Vec3,
  iorRed = 1.51,
  iorBlue = 1.545
): { red: Vec3; blue: Vec3; spreadRad: number } {
  const red = refractSnell(incident, normal, 1.0 / iorRed);
  const blue = refractSnell(incident, normal, 1.0 / iorBlue);
  const cosSpread = clamp(dot3(red, blue), -1, 1);
  return {
    red,
    blue,
    spreadRad: Math.acos(cosSpread),
  };
}

/**
 * Frame-rate independent exponential damping.
 */
export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  if (dt <= 0) return current;
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

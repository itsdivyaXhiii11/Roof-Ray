import * as THREE from 'three';
import type {
  AreaUnit,
  BuildingDimensions,
  CurrencyCode,
  EconomicsConfig,
  LengthUnit,
  PanelTelemetry,
  RoofObstacle,
  SeasonType,
  SolarMetrics,
  SolarPanel,
  SunConfig,
} from '../types/solar';

// 1 Three.js unit = 1 meter
export const DEFAULT_DIMENSIONS: BuildingDimensions = {
  houseWidth: 11.0,
  houseLength: 9.2,
  rooftopWidth: 11.0,
  rooftopLength: 9.2,
};

export const MIN_BUILDING_DIM_M = 4.5;
export const MAX_BUILDING_DIM_M = 24.0;

export const GROUND_FLOOR_HEIGHT = 3.2;
export const FIRST_FLOOR_HEIGHT = 3.1;
export const ROOF_Y = 6.35; // Top surface of the cool-roof terrace tiles
export const PARAPET_HEIGHT = 0.9;
export const PARAPET_THICKNESS = 0.24;

// Unit conversion helpers (canonical internal unit is meters / square meters)
export function metersToUnit(meters: number, unit: LengthUnit): number {
  if (unit === 'cm') return meters * 100;
  if (unit === 'ft') return meters * 3.2808399;
  return meters;
}

export function unitToMeters(value: number, unit: LengthUnit): number {
  if (unit === 'cm') return value / 100;
  if (unit === 'ft') return value / 3.2808399;
  return value;
}

export function formatLengthValue(meters: number, unit: LengthUnit): string {
  const val = metersToUnit(meters, unit);
  if (unit === 'cm') return `${Math.round(val)} cm`;
  if (unit === 'ft') return `${val.toFixed(1)} ft`;
  return `${val.toFixed(2)} m`;
}

export function sqmToAreaUnit(sqm: number, areaUnit: AreaUnit): number {
  return areaUnit === 'sqft' ? sqm * 10.7639104 : sqm;
}

export function formatAreaValue(sqm: number, areaUnit: AreaUnit): string {
  const val = sqmToAreaUnit(sqm, areaUnit);
  if (areaUnit === 'sqft') {
    return `${Math.round(val).toLocaleString('en-US')} sq ft`;
  }
  return `${val.toFixed(1)} m²`;
}

export function getRoofBounds(dim: BuildingDimensions = DEFAULT_DIMENSIONS) {
  const margin = PARAPET_THICKNESS + 0.12;
  const halfW = Math.max(1.0, dim.rooftopWidth / 2 - margin);
  const halfL = Math.max(1.0, dim.rooftopLength / 2 - margin);
  return {
    minX: -halfW,
    maxX: halfW,
    minZ: -halfL,
    maxZ: halfL,
  };
}

/**
 * Computes rooftop obstacle boxes (Mumty stairwell + Overhead Water Tank)
 * anchored cleanly in the North-West (-X, -Z) quadrant of the terrace and scaled
 * safely for smaller rooftops so there is always usable space.
 */
export function getRoofObstacles(dim: BuildingDimensions = DEFAULT_DIMENSIONS): RoofObstacle[] {
  const halfW = dim.rooftopWidth / 2;
  const halfL = dim.rooftopLength / 2;
  const inset = PARAPET_THICKNESS + 0.06;

  // Scale mumty slightly if rooftop is compact
  const mumtyW = Math.min(3.15, Math.max(1.65, dim.rooftopWidth * 0.28));
  const mumtyD = Math.min(2.85, Math.max(1.65, dim.rooftopLength * 0.3));

  const mumtyMinX = -halfW + inset;
  const mumtyMaxX = mumtyMinX + mumtyW;
  const mumtyMinZ = -halfL + inset;
  const mumtyMaxZ = mumtyMinZ + mumtyD;

  const tankSize = Math.min(1.6, Math.max(1.1, Math.min(dim.rooftopWidth, dim.rooftopLength) * 0.16));
  const tankCX = (mumtyMinX + mumtyMaxX) / 2;
  const tankMinX = tankCX - tankSize / 2;
  const tankMaxX = tankCX + tankSize / 2;
  const tankMinZ = mumtyMaxZ + 0.22;
  const tankMaxZ = Math.min(halfL - inset - 0.5, tankMinZ + tankSize);

  const obstacles: RoofObstacle[] = [
    {
      id: 'mumty',
      name: 'Stairwell Headroom (Mumty)',
      minX: mumtyMinX,
      maxX: mumtyMaxX,
      minZ: mumtyMinZ,
      maxZ: mumtyMaxZ,
      height: 2.45,
    },
  ];

  if (tankMaxZ - tankMinZ >= 0.9) {
    obstacles.push({
      id: 'water-tank',
      name: 'Overhead Water Tank',
      minX: tankMinX,
      maxX: tankMaxX,
      minZ: tankMinZ,
      maxZ: tankMaxZ,
      height: 2.05,
    });
  }

  return obstacles;
}

export function getUsableRooftopAreaSqm(dim: BuildingDimensions = DEFAULT_DIMENSIONS): number {
  const bounds = getRoofBounds(dim);
  const insideArea = Math.max(0, (bounds.maxX - bounds.minX) * (bounds.maxZ - bounds.minZ));
  const obsArea = getRoofObstacles(dim).reduce(
    (sum, obs) => sum + Math.max(0, obs.maxX - obs.minX) * Math.max(0, obs.maxZ - obs.minZ),
    0
  );
  return Math.max(0, insideArea - obsArea);
}

export interface SunVectorResult {
  direction: THREE.Vector3; // Unit vector pointing FROM scene TOWARD the sun
  altitudeDeg: number;
  azimuthDeg: number;
  isDaylight: boolean;
  sunColor: number;
  skyTopColor: number;
  horizonColor: number;
  sunIntensity: number;
  hemiIntensity: number;
}

export function computeSunPosition(timeOfDay: number, season: SeasonType): SunVectorResult {
  const hourAngleRad = ((timeOfDay - 12.0) * 15.0 * Math.PI) / 180;
  const declinationDeg = season === 'summer' ? 21.5 : season === 'winter' ? -21.5 : 0;
  const decRad = (declinationDeg * Math.PI) / 180;
  const latRad = (20.0 * Math.PI) / 180;

  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourAngleRad);
  const clampedSinAlt = Math.max(-0.2, Math.min(1, sinAlt));
  const altRad = Math.asin(clampedSinAlt);
  const altitudeDeg = (altRad * 180) / Math.PI;

  const cosAlt = Math.max(0.001, Math.cos(altRad));
  const cosAz =
    (Math.sin(decRad) - Math.sin(latRad) * Math.sin(altRad)) / (Math.cos(latRad) * cosAlt);
  const clampedCosAz = Math.max(-1, Math.min(1, cosAz));
  let azFromNorthRad = Math.acos(clampedCosAz);
  if (hourAngleRad > 0) {
    azFromNorthRad = 2 * Math.PI - azFromNorthRad;
  }
  const azimuthDeg = (azFromNorthRad * 180) / Math.PI;

  const horiz = Math.cos(Math.max(0.06, altRad));
  const y = Math.sin(Math.max(0.06, altRad));
  const x = horiz * Math.sin(azFromNorthRad);
  const z = -horiz * Math.cos(azFromNorthRad);

  const direction = new THREE.Vector3(x, y, z).normalize();
  const isDaylight = altitudeDeg > 2;

  const normAlt = THREE.MathUtils.clamp((altitudeDeg - 2) / 55, 0, 1);
  const sunColorObj = new THREE.Color().lerpColors(
    new THREE.Color(0xff9e5e),
    new THREE.Color(0xfff6e5),
    Math.pow(normAlt, 0.65)
  );
  const skyTopObj = new THREE.Color().lerpColors(
    new THREE.Color(0x3a4f7a),
    new THREE.Color(0x5fa8e8),
    Math.pow(normAlt, 0.6)
  );
  const horizonObj = new THREE.Color().lerpColors(
    new THREE.Color(0xe8b08a),
    new THREE.Color(0xdbeafe),
    Math.pow(normAlt, 0.7)
  );

  return {
    direction,
    altitudeDeg,
    azimuthDeg,
    isDaylight,
    sunColor: sunColorObj.getHex(),
    skyTopColor: skyTopObj.getHex(),
    horizonColor: horizonObj.getHex(),
    sunIntensity: isDaylight ? 1.4 + normAlt * 1.45 : 0.45,
    hemiIntensity: isDaylight ? 0.55 + normAlt * 0.4 : 0.35,
  };
}

/**
 * Checks whether a panel center (x, z) with given width & length is valid on the rooftop
 * (inside parapet bounds and clear of mumty & water tank).
 */
export function clampPanelToRoof(
  x: number,
  z: number,
  width: number,
  length: number,
  dim: BuildingDimensions = DEFAULT_DIMENSIONS
): { x: number; z: number } {
  const bounds = getRoofBounds(dim);
  const obstacles = getRoofObstacles(dim);
  const halfW = width / 2 + 0.08;
  const halfL = length / 2 + 0.08;

  const minX = Math.min(0, bounds.minX + halfW);
  const maxX = Math.max(0, bounds.maxX - halfW);
  const minZ = Math.min(0, bounds.minZ + halfL);
  const maxZ = Math.max(0, bounds.maxZ - halfL);

  let cx = THREE.MathUtils.clamp(x, minX, maxX);
  let cz = THREE.MathUtils.clamp(z, minZ, maxZ);

  for (const obs of obstacles) {
    const oMinX = obs.minX - halfW;
    const oMaxX = obs.maxX + halfW;
    const oMinZ = obs.minZ - halfL;
    const oMaxZ = obs.maxZ + halfL;

    if (cx > oMinX && cx < oMaxX && cz > oMinZ && cz < oMaxZ) {
      const distLeft = Math.abs(cx - oMinX);
      const distRight = Math.abs(oMaxX - cx);
      const distTop = Math.abs(cz - oMinZ);
      const distBottom = Math.abs(oMaxZ - cz);
      const minD = Math.min(distLeft, distRight, distTop, distBottom);

      if (minD === distRight) cx = oMaxX;
      else if (minD === distLeft && oMinX >= minX) cx = oMinX;
      else if (minD === distBottom) cz = oMaxZ;
      else cz = oMinZ;
    }
  }

  cx = THREE.MathUtils.clamp(cx, minX, maxX);
  cz = THREE.MathUtils.clamp(cz, minZ, maxZ);

  return { x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)) };
}

function panelsOverlap(a: SolarPanel, b: SolarPanel, gap = 0.14): boolean {
  const dx = Math.abs(a.x - b.x);
  const dz = Math.abs(a.z - b.z);
  return dx < (a.width + b.width) / 2 + gap && dz < (a.length + b.length) / 2 + gap;
}

function overlapsObstacle(
  cx: number,
  cz: number,
  width: number,
  length: number,
  obstacles: RoofObstacle[]
): boolean {
  const halfW = width / 2 + 0.08;
  const halfL = length / 2 + 0.08;
  for (const obs of obstacles) {
    if (
      cx + halfW > obs.minX &&
      cx - halfW < obs.maxX &&
      cz + halfL > obs.minZ &&
      cz - halfL < obs.maxZ
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Automatically adjusts existing solar panel placement when rooftop dimensions change:
 * - Clamps panels within new rooftop bounds and away from obstacles
 * - If panels now collide on a smaller roof, neatly relocates colliding panels into
 *   available clear rooftop grid slots; removes only panels that physically cannot fit.
 */
export function reconcilePanelsToRoof(
  panels: SolarPanel[],
  dim: BuildingDimensions
): SolarPanel[] {
  const bounds = getRoofBounds(dim);
  const obstacles = getRoofObstacles(dim);
  const availW = bounds.maxX - bounds.minX;
  const availL = bounds.maxZ - bounds.minZ;

  const placed: SolarPanel[] = [];

  for (const raw of panels) {
    // Shrink panel slightly only if a single panel exceeds total rooftop span
    const w = Math.min(raw.width, Math.max(0.75, availW - 0.3));
    const l = Math.min(raw.length, Math.max(1.0, availL - 0.3));
    if (w > availW - 0.15 || l > availL - 0.15) continue;

    const clamped = clampPanelToRoof(raw.x, raw.z, w, l, dim);
    const candidate: SolarPanel = { ...raw, width: w, length: l, x: clamped.x, z: clamped.z };

    const hitsObstacle = overlapsObstacle(candidate.x, candidate.z, w, l, obstacles);
    const hitsPanel = placed.some((p) => panelsOverlap(p, candidate));

    if (!hitsObstacle && !hitsPanel) {
      placed.push(candidate);
      continue;
    }

    // Search for nearest open non-overlapping slot on the rooftop
    const stepX = Math.max(0.65, w + 0.2);
    const stepZ = Math.max(0.85, l + 0.3);
    let found: { x: number; z: number } | null = null;
    let bestDist = Infinity;

    for (let z = bounds.minZ + l / 2 + 0.1; z <= bounds.maxZ - l / 2 - 0.1; z += stepZ * 0.5) {
      for (let x = bounds.minX + w / 2 + 0.1; x <= bounds.maxX - w / 2 - 0.1; x += stepX * 0.5) {
        if (overlapsObstacle(x, z, w, l, obstacles)) continue;
        const test: SolarPanel = { ...candidate, x, z };
        if (placed.some((p) => panelsOverlap(p, test))) continue;
        const dist = Math.hypot(x - raw.x, z - raw.z);
        if (dist < bestDist) {
          bestDist = dist;
          found = { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
        }
      }
    }

    if (found) {
      placed.push({ ...candidate, x: found.x, z: found.z });
    }
  }

  return placed;
}

/**
 * Generates an optimal grid of South-facing solar panels filling all clear zones of any
 * user-sized rooftop.
 */
export function createOptimalLayout(dim: BuildingDimensions = DEFAULT_DIMENSIONS): SolarPanel[] {
  const bounds = getRoofBounds(dim);
  const obstacles = getRoofObstacles(dim);
  const panelW = 1.15;
  const panelL = Math.min(2.0, Math.max(1.2, (bounds.maxZ - bounds.minZ) * 0.35));
  const gapX = 0.28;
  const gapZ = 0.7;

  const result: SolarPanel[] = [];
  let idx = 1;

  for (
    let z = bounds.minZ + panelL / 2 + 0.25;
    z <= bounds.maxZ - panelL / 2 - 0.2;
    z += panelL + gapZ
  ) {
    for (
      let x = bounds.minX + panelW / 2 + 0.25;
      x <= bounds.maxX - panelW / 2 - 0.2;
      x += panelW + gapX
    ) {
      if (overlapsObstacle(x, z, panelW, panelL, obstacles)) continue;
      result.push({
        id: `panel-opt-${Date.now()}-${idx}`,
        label: `P${idx}`,
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        width: panelW,
        length: Number(panelL.toFixed(2)),
        tiltDeg: 20,
        azimuthOffsetDeg: 0,
      });
      idx++;
    }
  }

  return result;
}

function computePointShadowFactor(
  localX: number,
  localZ: number,
  sunDirWorld: THREE.Vector3,
  roofDirectionDeg: number,
  obstacles: RoofObstacle[]
): number {
  if (sunDirWorld.y <= 0.03) return 0.9;

  const houseRotRad = ((180 - roofDirectionDeg) * Math.PI) / 180;
  const cosR = Math.cos(-houseRotRad);
  const sinR = Math.sin(-houseRotRad);
  const sx = sunDirWorld.x * cosR - sunDirWorld.z * sinR;
  const sz = sunDirWorld.x * sinR + sunDirWorld.z * cosR;
  const sy = sunDirWorld.y;

  const panelElev = 0.35;
  for (const obs of obstacles) {
    if (obs.height <= panelElev) continue;
    const tMax = (obs.height - panelElev) / sy;
    if (tMax <= 0) continue;

    for (const frac of [0.25, 0.55, 0.85]) {
      const t = tMax * frac;
      const rx = localX + sx * t;
      const rz = localZ + sz * t;
      if (rx >= obs.minX && rx <= obs.maxX && rz >= obs.minZ && rz <= obs.maxZ) {
        return 0.72;
      }
    }
  }
  return 0;
}

export function calculateSolarMetrics(
  panels: SolarPanel[],
  sun: SunConfig,
  econ: EconomicsConfig,
  dim: BuildingDimensions = DEFAULT_DIMENSIONS
): SolarMetrics {
  const sunVec = computeSunPosition(sun.timeOfDay, sun.season);
  const houseRotRad = ((180 - sun.roofDirectionDeg) * Math.PI) / 180;
  const obstacles = getRoofObstacles(dim);

  const rooftopAreaSqm = dim.rooftopWidth * dim.rooftopLength;
  const usableRooftopAreaSqm = getUsableRooftopAreaSqm(dim);

  let totalAreaSqm = 0;
  let totalCapacityKw = 0;
  let weightedOrientationSum = 0;
  let weightedShadingLossSum = 0;
  let instantOutputKw = 0;

  const panelDetails: Record<string, PanelTelemetry> = {};

  for (const p of panels) {
    const areaSqm = p.width * p.length;
    const capacityKw = (areaSqm * econ.wattDensityWpPerSqm) / 1000;
    totalAreaSqm += areaSqm;
    totalCapacityKw += capacityKw;

    const panelCompassAzDeg = sun.roofDirectionDeg + p.azimuthOffsetDeg;
    const azDeviationFromSouthDeg = Math.abs((((panelCompassAzDeg - 180) % 360) + 540) % 360 - 180);
    const tiltDeviationFromOptDeg = Math.abs(p.tiltDeg - 20);

    const azPenalty = (azDeviationFromSouthDeg / 180) * 0.24;
    const tiltPenalty = (tiltDeviationFromOptDeg / 45) * 0.08;
    const orientationEff = THREE.MathUtils.clamp(1.01 - azPenalty - tiltPenalty, 0.7, 1.01);

    const tiltRad = (p.tiltDeg * Math.PI) / 180;
    const localYawRad = (p.azimuthOffsetDeg * Math.PI) / 180;
    const worldYawRad = houseRotRad - localYawRad;

    const nx0 = 0;
    const ny0 = Math.cos(tiltRad);
    const nz0 = Math.sin(tiltRad);
    const nx = nx0 * Math.cos(worldYawRad) + nz0 * Math.sin(worldYawRad);
    const ny = ny0;
    const nz = -nx0 * Math.sin(worldYawRad) + nz0 * Math.cos(worldYawRad);

    const cosIncidence = Math.max(
      0,
      nx * sunVec.direction.x + ny * sunVec.direction.y + nz * sunVec.direction.z
    );
    const shadedFraction = computePointShadowFactor(
      p.x,
      p.z,
      sunVec.direction,
      sun.roofDirectionDeg,
      obstacles
    );
    const instantIrradianceFactor = sunVec.isDaylight
      ? cosIncidence * (1 - shadedFraction)
      : 0;

    weightedOrientationSum += orientationEff * capacityKw;
    weightedShadingLossSum += shadedFraction * 0.25 * capacityKw;
    instantOutputKw += capacityKw * instantIrradianceFactor * sun.performanceFactor;

    panelDetails[p.id] = {
      id: p.id,
      capacityKw,
      areaSqm,
      shadedFraction,
      instantIrradianceFactor,
    };
  }

  const orientationFactor = totalCapacityKw > 0 ? weightedOrientationSum / totalCapacityKw : 1;
  const shadingFactor =
    totalCapacityKw > 0 ? Math.max(0.75, 1 - weightedShadingLossSum / totalCapacityKw) : 1;

  const seasonFactor = sun.season === 'summer' ? 1.08 : sun.season === 'winter' ? 0.91 : 1.0;
  const effectiveSunlightHours = sun.sunlightHours * seasonFactor;

  const dailyKwh =
    totalCapacityKw *
    effectiveSunlightHours *
    sun.performanceFactor *
    orientationFactor *
    shadingFactor;

  const monthlyKwh = dailyKwh * 30;
  const annualKwh = dailyKwh * 365;

  const perKwInr = totalCapacityKw <= 3 ? 55000 : totalCapacityKw <= 6 ? 50000 : 46500;
  const solarSystemCostInr = totalCapacityKw > 0 ? Math.round(totalCapacityKw * perKwInr) : 0;

  const batteryCostInr =
    econ.batteryKwh > 0 && totalCapacityKw > 0
      ? Math.round(econ.batteryKwh * 24500 + 22000)
      : 0;

  const grossCostInr = solarSystemCostInr + batteryCostInr;

  let subsidyInr = 0;
  if (econ.applySubsidy && totalCapacityKw > 0) {
    if (totalCapacityKw <= 2) {
      subsidyInr = Math.round(totalCapacityKw * 30000);
    } else if (totalCapacityKw < 3) {
      subsidyInr = Math.round(60000 + (totalCapacityKw - 2) * 18000);
    } else {
      subsidyInr = 78000;
    }
  }

  const netInstallationCostInr = Math.max(0, grossCostInr - subsidyInr);
  const tariffInr = econ.currency === 'USD' ? econ.tariffPerKwh * 84 : econ.tariffPerKwh;
  const annualSavingsInr = annualKwh * tariffInr;
  const monthlySavingsInr = annualSavingsInr / 12;

  const paybackYears = annualSavingsInr > 0 ? netInstallationCostInr / annualSavingsInr : 0;
  const lifetime25YrSavingsInr =
    annualSavingsInr > 0 ? Math.max(0, annualSavingsInr * 23.5 - netInstallationCostInr) : 0;
  const co2AvoidedTonnesPerYear = (annualKwh * 0.82) / 1000;
  const batteryBackupHours =
    econ.batteryKwh > 0 && econ.backupLoadKw > 0
      ? (econ.batteryKwh * 0.9) / econ.backupLoadKw
      : 0;

  const monthlyWeights = [0.92, 1.02, 1.18, 1.22, 1.24, 0.95, 0.76, 0.78, 0.92, 1.06, 1.02, 0.93];
  const monthlyForecastKwh = monthlyWeights.map((w) => Math.round(monthlyKwh * w));

  return {
    panelCount: panels.length,
    totalAreaSqm,
    rooftopAreaSqm,
    usableRooftopAreaSqm,
    totalCapacityKw,
    orientationFactor,
    shadingFactor,
    effectiveSunlightHours,
    dailyKwh,
    monthlyKwh,
    annualKwh,
    instantOutputKw,
    grossCostInr,
    subsidyInr,
    batteryCostInr,
    netInstallationCostInr,
    monthlySavingsInr,
    annualSavingsInr,
    paybackYears,
    lifetime25YrSavingsInr,
    co2AvoidedTonnesPerYear,
    batteryBackupHours,
    monthlyForecastKwh,
    panelDetails,
  };
}

export function formatCurrency(amountInr: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    const usd = amountInr / 84;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(usd);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amountInr);
}

export function createInitialPanels(): SolarPanel[] {
  return [
    { id: 'panel-1', label: 'P1', x: -0.2, z: -2.6, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
    { id: 'panel-2', label: 'P2', x: 1.25, z: -2.6, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
    { id: 'panel-3', label: 'P3', x: 2.7, z: -2.6, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
    { id: 'panel-4', label: 'P4', x: 4.15, z: -2.6, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
    { id: 'panel-5', label: 'P5', x: -0.2, z: 0.4, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
    { id: 'panel-6', label: 'P6', x: 1.25, z: 0.4, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
    { id: 'panel-7', label: 'P7', x: 2.7, z: 0.4, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
    { id: 'panel-8', label: 'P8', x: 4.15, z: 0.4, width: 1.15, length: 2.0, tiltDeg: 20, azimuthOffsetDeg: 0 },
  ];
}

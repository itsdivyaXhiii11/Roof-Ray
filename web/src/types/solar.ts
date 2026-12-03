export interface SolarPanel {
  id: string;
  label: string;
  /** Center X position on rooftop in meters (local to house) */
  x: number;
  /** Center Z position on rooftop in meters (local to house) */
  z: number;
  /** Panel width in meters (0.7m - 3.0m) */
  width: number;
  /** Panel length/depth in meters (1.0m - 3.2m) */
  length: number;
  /** Tilt angle in degrees (0 - 45) */
  tiltDeg: number;
  /** Panel yaw rotation relative to house roof in degrees (-180 to 180, 0 = facing +Z South) */
  azimuthOffsetDeg: number;
}

export interface RoofObstacle {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export type SeasonType = 'summer' | 'equinox' | 'winter';

export interface SunConfig {
  /** Time of day in decimal hours (6.0 to 18.5) */
  timeOfDay: number;
  /** Season affects solar declination */
  season: SeasonType;
  /** House compass direction in degrees (0 = front faces North, 180 = front faces South) */
  roofDirectionDeg: number;
  /** Average effective peak sunlight hours per day for location */
  sunlightHours: number;
  /** Overall system performance factor / ratio (0.65 - 0.92) */
  performanceFactor: number;
  /** Auto-animate sun path */
  animateSun: boolean;
}

export type CurrencyCode = 'INR' | 'USD';

export interface EconomicsConfig {
  /** Panel power density in Wp per square meter (default 240 Wp/m²) */
  wattDensityWpPerSqm: number;
  /** Electricity tariff per kWh */
  tariffPerKwh: number;
  /** Battery storage capacity in kWh (0, 5, 10, 15) */
  batteryKwh: number;
  /** Essential home backup load in kW for battery duration estimate */
  backupLoadKw: number;
  /** Apply residential solar subsidy (PM Surya Ghar Muft Bijli Yojana) */
  applySubsidy: boolean;
  /** Display currency */
  currency: CurrencyCode;
}

export interface PanelTelemetry {
  id: string;
  capacityKw: number;
  areaSqm: number;
  shadedFraction: number;
  instantIrradianceFactor: number;
}

export type LengthUnit = 'm' | 'cm' | 'ft';
export type AreaUnit = 'sqm' | 'sqft';

export interface BuildingDimensions {
  /** House width along X-axis in meters */
  houseWidth: number;
  /** House length (depth) along Z-axis in meters */
  houseLength: number;
  /** Rooftop width along X-axis in meters */
  rooftopWidth: number;
  /** Rooftop length (depth) along Z-axis in meters */
  rooftopLength: number;
}

export interface SolarMetrics {
  panelCount: number;
  totalAreaSqm: number;
  rooftopAreaSqm: number;
  usableRooftopAreaSqm: number;
  totalCapacityKw: number;
  orientationFactor: number;
  shadingFactor: number;
  effectiveSunlightHours: number;
  dailyKwh: number;
  monthlyKwh: number;
  annualKwh: number;
  instantOutputKw: number;
  grossCostInr: number;
  subsidyInr: number;
  batteryCostInr: number;
  netInstallationCostInr: number;
  monthlySavingsInr: number;
  annualSavingsInr: number;
  paybackYears: number;
  lifetime25YrSavingsInr: number;
  co2AvoidedTonnesPerYear: number;
  batteryBackupHours: number;
  monthlyForecastKwh: number[];
  panelDetails: Record<string, PanelTelemetry>;
}

export type InteractionMode = 'orbit' | 'place' | 'move';

export type CameraPreset = 'overview' | 'rooftop' | 'south' | 'terrace';

export type GestureType = 'NONE' | 'OPEN_PALM' | 'PINCH' | 'POINT' | 'TWO_HAND_RESIZE';

export interface GestureState {
  enabled: boolean;
  loading: boolean;
  error: string | null;
  activeGesture: GestureType;
  handCount: number;
  /** Normalized cursor position on canvas [0..1, 0..1] */
  cursorX: number;
  cursorY: number;
  /** Progress 0..1 when holding POINT gesture to place a panel */
  pointHoldProgress: number;
  /** Two-hand distance scale ratio for live resize feedback */
  resizeScaleDelta: number | null;
}

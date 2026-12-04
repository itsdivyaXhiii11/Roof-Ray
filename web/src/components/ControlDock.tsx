import { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Grid2x2,
  MousePointer,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  AreaUnit,
  BuildingDimensions,
  CameraPreset,
  EconomicsConfig,
  InteractionMode,
  LengthUnit,
  SeasonType,
  SolarMetrics,
  SolarPanel,
  SunConfig,
} from '../types/solar';
import {
  MAX_BUILDING_DIM_M,
  MIN_BUILDING_DIM_M,
  clampPanelToRoof,
  formatAreaValue,
  metersToUnit,
  unitToMeters,
} from '../utils/solarPhysics';

export type DockTab = 'dimensions' | 'panels' | 'sun' | 'economics' | 'camera';

interface ControlDockProps {
  activeTab: DockTab;
  onChangeTab: (tab: DockTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  dimensions: BuildingDimensions;
  lengthUnit: LengthUnit;
  areaUnit: AreaUnit;
  showDimensions: boolean;
  onChangeLengthUnit: (unit: LengthUnit) => void;
  onChangeAreaUnit: (unit: AreaUnit) => void;
  onToggleShowDimensions: () => void;
  onApplyDimensions: (next: BuildingDimensions) => void;
  interactionMode: InteractionMode;
  onChangeMode: (mode: InteractionMode) => void;
  selectedPanel: SolarPanel | null;
  onUpdatePanel: (id: string, patch: Partial<SolarPanel>) => void;
  onAddPanelCenter: () => void;
  onDuplicatePanel: (id: string) => void;
  onRemovePanel: (id: string) => void;
  onOptimalFill: () => void;
  onClearPanels: () => void;
  sunConfig: SunConfig;
  onChangeSun: (patch: Partial<SunConfig>) => void;
  econConfig: EconomicsConfig;
  onChangeEcon: (patch: Partial<EconomicsConfig>) => void;
  metrics: SolarMetrics;
  onCameraPreset: (preset: CameraPreset) => void;
}

function formatTimeOfDay(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m === 60 ? 0 : m).padStart(2, '0')} ${suffix}`;
}

function formatDraftVal(meters: number, unit: LengthUnit): string {
  const v = metersToUnit(meters, unit);
  if (unit === 'cm') return String(Math.round(v));
  if (unit === 'ft') return v.toFixed(1);
  return v.toFixed(2);
}

export function ControlDock({
  activeTab,
  onChangeTab,
  collapsed,
  onToggleCollapse,
  dimensions,
  lengthUnit,
  areaUnit,
  showDimensions,
  onChangeLengthUnit,
  onChangeAreaUnit,
  onToggleShowDimensions,
  onApplyDimensions,
  interactionMode,
  onChangeMode,
  selectedPanel,
  onUpdatePanel,
  onAddPanelCenter,
  onDuplicatePanel,
  onRemovePanel,
  onOptimalFill,
  onClearPanels,
  sunConfig,
  onChangeSun,
  econConfig,
  onChangeEcon,
  metrics,
  onCameraPreset,
}: ControlDockProps) {
  // Draft dimension inputs in the active length unit
  const [draftInputs, setDraftInputs] = useState(() => ({
    houseLength: formatDraftVal(dimensions.houseLength, lengthUnit),
    houseWidth: formatDraftVal(dimensions.houseWidth, lengthUnit),
    rooftopLength: formatDraftVal(dimensions.rooftopLength, lengthUnit),
    rooftopWidth: formatDraftVal(dimensions.rooftopWidth, lengthUnit),
  }));

  // Automatically convert draft values whenever unit or applied dimensions change
  useEffect(() => {
    setDraftInputs({
      houseLength: formatDraftVal(dimensions.houseLength, lengthUnit),
      houseWidth: formatDraftVal(dimensions.houseWidth, lengthUnit),
      rooftopLength: formatDraftVal(dimensions.rooftopLength, lengthUnit),
      rooftopWidth: formatDraftVal(dimensions.rooftopWidth, lengthUnit),
    });
  }, [dimensions, lengthUnit]);

  const handleUnitSwitch = (newUnit: LengthUnit) => {
    if (newUnit === lengthUnit) return;
    // Convert current typed draft values directly so user edits aren't lost on unit switch
    const parseInCurrent = (str: string, fallbackM: number) => {
      const n = parseFloat(str);
      return Number.isFinite(n) && n > 0 ? unitToMeters(n, lengthUnit) : fallbackM;
    };
    const hlM = parseInCurrent(draftInputs.houseLength, dimensions.houseLength);
    const hwM = parseInCurrent(draftInputs.houseWidth, dimensions.houseWidth);
    const rlM = parseInCurrent(draftInputs.rooftopLength, dimensions.rooftopLength);
    const rwM = parseInCurrent(draftInputs.rooftopWidth, dimensions.rooftopWidth);

    onChangeLengthUnit(newUnit);
    // Automatically pair sq ft when switching to feet for convenience (user can override anytime)
    if (newUnit === 'ft' && areaUnit !== 'sqft') {
      onChangeAreaUnit('sqft');
    } else if (newUnit !== 'ft' && areaUnit === 'sqft') {
      onChangeAreaUnit('sqm');
    }

    setDraftInputs({
      houseLength: formatDraftVal(hlM, newUnit),
      houseWidth: formatDraftVal(hwM, newUnit),
      rooftopLength: formatDraftVal(rlM, newUnit),
      rooftopWidth: formatDraftVal(rwM, newUnit),
    });
  };

  const clampMeters = (rawStr: string, fallbackM: number): number => {
    const parsed = parseFloat(rawStr);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallbackM;
    const m = unitToMeters(parsed, lengthUnit);
    return Number(Math.max(MIN_BUILDING_DIM_M, Math.min(MAX_BUILDING_DIM_M, m)).toFixed(2));
  };

  const draftHouseLengthM = clampMeters(draftInputs.houseLength, dimensions.houseLength);
  const draftHouseWidthM = clampMeters(draftInputs.houseWidth, dimensions.houseWidth);
  const draftRoofLengthM = clampMeters(draftInputs.rooftopLength, dimensions.rooftopLength);
  const draftRoofWidthM = clampMeters(draftInputs.rooftopWidth, dimensions.rooftopWidth);
  const draftRoofAreaSqm = draftRoofLengthM * draftRoofWidthM;

  const handleUpdateModelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextDim: BuildingDimensions = {
      houseLength: draftHouseLengthM,
      houseWidth: draftHouseWidthM,
      rooftopLength: draftRoofLengthM,
      rooftopWidth: draftRoofWidthM,
    };
    onApplyDimensions(nextDim);
  };

  const tabs: { id: DockTab; label: string; icon: typeof Grid2x2 }[] = [
    { id: 'dimensions', label: 'Dimensions', icon: Ruler },
    { id: 'panels', label: 'Panels', icon: Grid2x2 },
    { id: 'sun', label: 'Sun & Roof', icon: Sun },
    { id: 'economics', label: 'System & Battery', icon: BatteryCharging },
    { id: 'camera', label: 'Camera', icon: Camera },
  ];

  const cardinalLabel = (deg: number) => {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  };

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] flex flex-col items-center pointer-events-none">
      {/* Collapse / Expand Toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-lg rounded-b-md border border-slate-700/90 bg-slate-950/95 text-xs font-medium text-slate-200 hover:text-white hover:border-slate-600 shadow-lg transition-colors whitespace-nowrap shrink-0"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
            Show Controls
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
            Hide Controls
          </>
        )}
      </button>

      {/* Main Dock Container (Solid dark surface — no backdrop-filter over WebGL) */}
      {!collapsed && (
        <div className="pointer-events-auto w-full rounded-xl border border-slate-800 bg-slate-950/95 shadow-2xl overflow-hidden">
          {/* Tab Bar */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 overflow-x-auto roofray-scroll">
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-800 text-amber-400 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Mouse/Touch Interaction Mode Switcher */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => onChangeMode('orbit')}
                title="Orbit & click panels"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  interactionMode === 'orbit'
                    ? 'bg-amber-500 text-slate-950 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MousePointer className="w-3 h-3" />
                Select
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('move')}
                title="Drag panels across rooftop"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  interactionMode === 'move'
                    ? 'bg-amber-500 text-slate-950 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Move className="w-3 h-3" />
                Move
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('place')}
                title="Click rooftop to place new solar panels"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  interactionMode === 'place'
                    ? 'bg-sky-400 text-slate-950 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Plus className="w-3 h-3" />
                Place
              </button>
            </div>
          </div>

          {/* Tab Panels */}
          <div className="p-3.5 sm:px-4 sm:py-3.5">
            {activeTab === 'dimensions' && (
              <form onSubmit={handleUpdateModelSubmit} className="space-y-3">
                {/* Top Row: Unit Selection + Rooftop Area Readout + 3D Labels Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-400">Units:</span>
                    <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                      {(
                        [
                          { id: 'cm', label: 'cm' },
                          { id: 'm', label: 'metres' },
                          { id: 'ft', label: 'feet' },
                        ] as { id: LengthUnit; label: string }[]
                      ).map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleUnitSwitch(u.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                            lengthUnit === u.id
                              ? 'bg-amber-500 text-slate-950 font-medium'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {u.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                      {(
                        [
                          { id: 'sqm', label: 'm²' },
                          { id: 'sqft', label: 'sq ft' },
                        ] as { id: AreaUnit; label: string }[]
                      ).map((au) => (
                        <button
                          key={au.id}
                          type="button"
                          onClick={() => onChangeAreaUnit(au.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                            areaUnit === au.id
                              ? 'bg-sky-500 text-slate-950 font-medium'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {au.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={onToggleShowDimensions}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                        showDimensions
                          ? 'border-sky-500/50 bg-sky-500/10 text-sky-300'
                          : 'border-slate-800 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {showDimensions ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                      3D Labels
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-400">
                      Rooftop Area:{' '}
                      <strong className="font-mono-tabular text-emerald-400">
                        {formatAreaValue(draftRoofAreaSqm, areaUnit)}
                      </strong>
                    </span>
                    <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400 hidden sm:inline">
                      Usable:{' '}
                      <strong className="font-mono-tabular text-slate-200">
                        {formatAreaValue(metrics.usableRooftopAreaSqm, areaUnit)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Bottom Row: 4 Editable Inputs + Update Model Button */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-400 block">
                      House Length ({lengthUnit})
                    </span>
                    <input
                      type="number"
                      step="any"
                      min={Number(metersToUnit(MIN_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      max={Number(metersToUnit(MAX_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      value={draftInputs.houseLength}
                      onChange={(e) =>
                        setDraftInputs((prev) => ({ ...prev, houseLength: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-400"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-400 block">
                      House Width ({lengthUnit})
                    </span>
                    <input
                      type="number"
                      step="any"
                      min={Number(metersToUnit(MIN_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      max={Number(metersToUnit(MAX_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      value={draftInputs.houseWidth}
                      onChange={(e) =>
                        setDraftInputs((prev) => ({ ...prev, houseWidth: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-400"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-400 block">
                      Rooftop Length ({lengthUnit})
                    </span>
                    <input
                      type="number"
                      step="any"
                      min={Number(metersToUnit(MIN_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      max={Number(metersToUnit(MAX_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      value={draftInputs.rooftopLength}
                      onChange={(e) =>
                        setDraftInputs((prev) => ({ ...prev, rooftopLength: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-400 block">
                      Rooftop Width ({lengthUnit})
                    </span>
                    <input
                      type="number"
                      step="any"
                      min={Number(metersToUnit(MIN_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      max={Number(metersToUnit(MAX_BUILDING_DIM_M, lengthUnit).toFixed(2))}
                      value={draftInputs.rooftopWidth}
                      onChange={(e) =>
                        setDraftInputs((prev) => ({ ...prev, rooftopWidth: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                  </label>

                  <button
                    type="submit"
                    className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-medium transition-colors whitespace-nowrap h-[30px]"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Update Model
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'panels' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onAddPanelCenter}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Panel
                    </button>
                    <button
                      type="button"
                      onClick={onOptimalFill}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                      Optimal Roof Layout
                    </button>
                    <button
                      type="button"
                      onClick={onClearPanels}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900/60 hover:text-rose-400 text-slate-400 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Clear Roof
                    </button>
                  </div>

                  <div className="text-xs text-slate-400">
                    {selectedPanel ? (
                      <span>
                        Editing <strong className="text-amber-400">{selectedPanel.label}</strong> ·{' '}
                        <span className="font-mono-tabular text-slate-200">
                          {Math.round(
                            ((selectedPanel.width *
                              selectedPanel.length *
                              econConfig.wattDensityWpPerSqm) /
                              1000) *
                              1000
                          )}{' '}
                          Wp
                        </span>
                      </span>
                    ) : (
                      <span>Click any blue panel on the roof to edit, move, or resize</span>
                    )}
                  </div>
                </div>

                {selectedPanel && (
                  <div className="pt-2.5 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-6 gap-3 items-end">
                    <label className="space-y-1 block">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Width</span>
                        <span className="font-mono-tabular text-slate-200">
                          {selectedPanel.width.toFixed(2)}m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.75}
                        max={2.8}
                        step={0.05}
                        value={selectedPanel.width}
                        onChange={(e) => {
                          const w = parseFloat(e.target.value);
                          const clamped = clampPanelToRoof(
                            selectedPanel.x,
                            selectedPanel.z,
                            w,
                            selectedPanel.length,
                            dimensions
                          );
                          onUpdatePanel(selectedPanel.id, { width: w, ...clamped });
                        }}
                        className="w-full roofray-slider"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Length</span>
                        <span className="font-mono-tabular text-slate-200">
                          {selectedPanel.length.toFixed(2)}m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1.0}
                        max={3.0}
                        step={0.05}
                        value={selectedPanel.length}
                        onChange={(e) => {
                          const l = parseFloat(e.target.value);
                          const clamped = clampPanelToRoof(
                            selectedPanel.x,
                            selectedPanel.z,
                            selectedPanel.width,
                            l,
                            dimensions
                          );
                          onUpdatePanel(selectedPanel.id, { length: l, ...clamped });
                        }}
                        className="w-full roofray-slider"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Tilt Angle</span>
                        <span className="font-mono-tabular text-slate-200">
                          {selectedPanel.tiltDeg}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        step={1}
                        value={selectedPanel.tiltDeg}
                        onChange={(e) =>
                          onUpdatePanel(selectedPanel.id, { tiltDeg: parseInt(e.target.value, 10) })
                        }
                        className="w-full roofray-slider"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Yaw Rotate</span>
                        <span className="font-mono-tabular text-slate-200">
                          {selectedPanel.azimuthOffsetDeg}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={5}
                        value={selectedPanel.azimuthOffsetDeg}
                        onChange={(e) =>
                          onUpdatePanel(selectedPanel.id, {
                            azimuthOffsetDeg: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full roofray-slider"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => onDuplicatePanel(selectedPanel.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicate
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemovePanel(selectedPanel.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-300 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sun' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Sunlight Time</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-amber-400 font-medium">
                        {formatTimeOfDay(sunConfig.timeOfDay)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeSun({ animateSun: !sunConfig.animateSun })}
                        aria-label={sunConfig.animateSun ? 'Pause sun cycle' : 'Play sun cycle'}
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        {sunConfig.animateSun ? (
                          <Pause className="w-3 h-3" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={6.25}
                    max={18.25}
                    step={0.1}
                    value={sunConfig.timeOfDay}
                    onChange={(e) =>
                      onChangeSun({ timeOfDay: parseFloat(e.target.value), animateSun: false })
                    }
                    className="w-full roofray-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Compass className="w-3 h-3 text-sky-400" />
                      Roof Faces
                    </span>
                    <span className="font-mono-tabular text-slate-200">
                      {sunConfig.roofDirectionDeg}° ({cardinalLabel(sunConfig.roofDirectionDeg)})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={355}
                    step={5}
                    value={sunConfig.roofDirectionDeg}
                    onChange={(e) =>
                      onChangeSun({ roofDirectionDeg: parseInt(e.target.value, 10) })
                    }
                    className="w-full roofray-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Peak Sun Hours</span>
                    <span className="font-mono-tabular text-slate-200">
                      {sunConfig.sunlightHours.toFixed(1)} hrs/day
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3.5}
                    max={7.0}
                    step={0.1}
                    value={sunConfig.sunlightHours}
                    onChange={(e) => onChangeSun({ sunlightHours: parseFloat(e.target.value) })}
                    className="w-full roofray-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Performance Factor</span>
                    <span className="font-mono-tabular text-slate-200">
                      {Math.round(sunConfig.performanceFactor * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.65}
                      max={0.92}
                      step={0.01}
                      value={sunConfig.performanceFactor}
                      onChange={(e) =>
                        onChangeSun({ performanceFactor: parseFloat(e.target.value) })
                      }
                      className="flex-1 roofray-slider"
                    />
                    <select
                      aria-label="Season"
                      value={sunConfig.season}
                      onChange={(e) => onChangeSun({ season: e.target.value as SeasonType })}
                      className="px-2 py-1 rounded-md bg-slate-900 border border-slate-700 text-xs text-slate-200"
                    >
                      <option value="summer">Summer</option>
                      <option value="equinox">Equinox</option>
                      <option value="winter">Winter</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'economics' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Panel Rating</span>
                    <span className="font-mono-tabular text-slate-200">
                      {econConfig.wattDensityWpPerSqm} Wp/m²
                    </span>
                  </div>
                  <input
                    type="range"
                    min={190}
                    max={275}
                    step={5}
                    value={econConfig.wattDensityWpPerSqm}
                    onChange={(e) =>
                      onChangeEcon({ wattDensityWpPerSqm: parseInt(e.target.value, 10) })
                    }
                    className="w-full roofray-slider"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Grid Tariff</span>
                    <span className="font-mono-tabular text-slate-200">
                      {econConfig.currency === 'USD' ? '$' : '₹'}
                      {econConfig.tariffPerKwh.toFixed(2)}/kWh
                    </span>
                  </div>
                  <input
                    type="range"
                    min={econConfig.currency === 'USD' ? 0.08 : 4}
                    max={econConfig.currency === 'USD' ? 0.4 : 15}
                    step={econConfig.currency === 'USD' ? 0.01 : 0.25}
                    value={econConfig.tariffPerKwh}
                    onChange={(e) => onChangeEcon({ tariffPerKwh: parseFloat(e.target.value) })}
                    className="w-full roofray-slider"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Battery Storage</span>
                    <span className="font-mono-tabular text-sky-300">
                      {econConfig.batteryKwh > 0
                        ? `${metrics.batteryBackupHours.toFixed(1)}h backup`
                        : 'Grid-Tied'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-lg">
                    {[0, 5, 10, 15].map((kwh) => (
                      <button
                        key={kwh}
                        type="button"
                        onClick={() => onChangeEcon({ batteryKwh: kwh })}
                        className={`py-1 rounded text-[11px] font-medium transition-colors ${
                          econConfig.batteryKwh === kwh
                            ? 'bg-sky-500 text-slate-950 font-medium'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {kwh === 0 ? 'None' : `${kwh}kWh`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeEcon({ applySubsidy: !econConfig.applySubsidy })}
                    className={`flex-1 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      econConfig.applySubsidy
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    Subsidy: {econConfig.applySubsidy ? 'On' : 'Off'}
                  </button>

                  <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 shrink-0">
                    {(['INR', 'USD'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() =>
                          onChangeEcon({
                            currency: code,
                            tariffPerKwh: code === 'USD' ? 0.14 : 7.5,
                          })
                        }
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                          econConfig.currency === code
                            ? 'bg-slate-700 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {code === 'INR' ? '₹ INR' : '$ USD'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'camera' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'overview', label: 'Villa Overview' },
                      { id: 'rooftop', label: 'Top-Down Rooftop' },
                      { id: 'south', label: 'South Elevation' },
                      { id: 'terrace', label: 'Terrace Close-Up' },
                    ] as { id: CameraPreset; label: string }[]
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onCameraPreset(preset.id)}
                      className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-amber-500/60 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-slate-400">
                  Drag to orbit · Scroll/pinch to zoom · Right-drag to pan
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { BatteryCharging, IndianRupee, Leaf, Ruler, Sun, Trash2, X, Zap } from 'lucide-react';
import type {
  AreaUnit,
  BuildingDimensions,
  EconomicsConfig,
  LengthUnit,
  SolarMetrics,
  SolarPanel,
  SunConfig,
} from '../types/solar';
import { formatAreaValue, formatCurrency, formatLengthValue } from '../utils/solarPhysics';

interface AnalyticsDrawerProps {
  open: boolean;
  onClose: () => void;
  panels: SolarPanel[];
  selectedPanelId: string | null;
  onSelectPanel: (id: string) => void;
  onRemovePanel: (id: string) => void;
  dimensions: BuildingDimensions;
  lengthUnit: LengthUnit;
  areaUnit: AreaUnit;
  metrics: SolarMetrics;
  sunConfig: SunConfig;
  econConfig: EconomicsConfig;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function AnalyticsDrawer({
  open,
  onClose,
  panels,
  selectedPanelId,
  onSelectPanel,
  onRemovePanel,
  dimensions,
  lengthUnit,
  areaUnit,
  metrics,
  sunConfig,
  econConfig,
}: AnalyticsDrawerProps) {
  if (!open) return null;

  const maxMonthly = Math.max(1, ...metrics.monthlyForecastKwh);
  const cur = econConfig.currency;

  return (
    <aside
      aria-label="Solar Generation and Financial Analytics"
      className="fixed top-14 right-0 bottom-0 z-30 w-full sm:w-[420px] bg-slate-950/96 border-l border-slate-800 flex flex-col shadow-2xl"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-100">
            Solar &amp; Financial Analysis
          </h2>
          <p className="text-xs text-slate-400">
            {metrics.panelCount} panels · {metrics.totalCapacityKw.toFixed(2)} kWp DC · Roof{' '}
            {formatAreaValue(metrics.rooftopAreaSqm, areaUnit)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close analytics drawer"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto roofray-scroll p-5 space-y-6">
        {/* House & Rooftop Dimensions Summary */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-sky-400" />
              Building &amp; Rooftop Dimensions
            </h3>
            <span className="font-mono-tabular text-xs text-emerald-400">
              {formatAreaValue(metrics.rooftopAreaSqm, areaUnit)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
              <div className="text-[11px] text-slate-400">House Footprint (L × W)</div>
              <div className="font-mono-tabular font-medium text-amber-300 mt-0.5">
                {formatLengthValue(dimensions.houseLength, lengthUnit)} ×{' '}
                {formatLengthValue(dimensions.houseWidth, lengthUnit)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
              <div className="text-[11px] text-slate-400">Rooftop Slab (L × W)</div>
              <div className="font-mono-tabular font-medium text-sky-300 mt-0.5">
                {formatLengthValue(dimensions.rooftopLength, lengthUnit)} ×{' '}
                {formatLengthValue(dimensions.rooftopWidth, lengthUnit)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
              <div className="text-[11px] text-slate-400">Usable Solar Area</div>
              <div className="font-mono-tabular font-medium text-slate-100 mt-0.5">
                {formatAreaValue(metrics.usableRooftopAreaSqm, areaUnit)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
              <div className="text-[11px] text-slate-400">Panel Array Coverage</div>
              <div className="font-mono-tabular font-medium text-slate-100 mt-0.5">
                {formatAreaValue(metrics.totalAreaSqm, areaUnit)}
              </div>
            </div>
          </div>
        </section>

        <div className="h-px bg-slate-800" />

        {/* Energy Generation Summary */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              Estimated Solar Generation
            </h3>
            <span className="font-mono-tabular text-xs text-amber-400">
              Live: {metrics.instantOutputKw.toFixed(2)} kW
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] text-slate-400">Daily Avg</div>
              <div className="font-mono-tabular text-sm font-medium text-slate-100 mt-0.5">
                {metrics.dailyKwh.toFixed(1)}
                <span className="text-[11px] font-normal text-slate-400 ml-1">kWh</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] text-slate-400">Monthly</div>
              <div className="font-mono-tabular text-sm font-medium text-slate-100 mt-0.5">
                {Math.round(metrics.monthlyKwh)}
                <span className="text-[11px] font-normal text-slate-400 ml-1">kWh</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] text-slate-400">Annual</div>
              <div className="font-mono-tabular text-sm font-medium text-amber-400 mt-0.5">
                {(metrics.annualKwh / 1000).toFixed(2)}
                <span className="text-[11px] font-normal text-slate-400 ml-1">MWh</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs pt-1 text-slate-400">
            <div className="flex justify-between">
              <span>Sunlight Hours</span>
              <span className="font-mono-tabular text-slate-200">
                {metrics.effectiveSunlightHours.toFixed(1)} hrs/day
              </span>
            </div>
            <div className="flex justify-between">
              <span>Performance Factor</span>
              <span className="font-mono-tabular text-slate-200">
                {(sunConfig.performanceFactor * 100).toFixed(0)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span>Orientation Efficiency</span>
              <span className="font-mono-tabular text-slate-200">
                {(metrics.orientationFactor * 100).toFixed(0)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span>Clear-Sky Factor</span>
              <span className="font-mono-tabular text-slate-200">
                {(metrics.shadingFactor * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        </section>

        <div className="h-px bg-slate-800" />

        {/* Monthly Generation Curve */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium text-slate-300">Monthly Yield Forecast (kWh)</h3>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Leaf className="w-3 h-3 text-emerald-400" />
              {metrics.co2AvoidedTonnesPerYear.toFixed(1)} t CO₂/yr avoided
            </span>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="flex items-end justify-between gap-1.5 h-24 pt-2">
              {metrics.monthlyForecastKwh.map((kwh, idx) => {
                const heightPct = Math.max(8, Math.round((kwh / maxMonthly) * 100));
                return (
                  <div key={MONTHS[idx]} className="flex-1 flex flex-col items-center gap-1 group">
                    <div className="relative w-full flex-1 flex items-end">
                      <div
                        title={`${MONTHS[idx]}: ${kwh} kWh`}
                        style={{ height: `${heightPct}%` }}
                        className="w-full rounded-t bg-amber-500/80 group-hover:bg-amber-400 transition-colors"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">{MONTHS[idx]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <div className="h-px bg-slate-800" />

        {/* Cost, Savings & Payback */}
        <section className="space-y-3">
          <h3 className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-400" />
            Installation Cost &amp; Payback
          </h3>

          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Solar Array &amp; Installation</span>
              <span className="font-mono-tabular">
                {formatCurrency(metrics.grossCostInr - metrics.batteryCostInr, cur)}
              </span>
            </div>
            {metrics.batteryCostInr > 0 && (
              <div className="flex justify-between text-slate-300">
                <span>LiFePO₄ Battery ({econConfig.batteryKwh} kWh)</span>
                <span className="font-mono-tabular">
                  {formatCurrency(metrics.batteryCostInr, cur)}
                </span>
              </div>
            )}
            {metrics.subsidyInr > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>PM Surya Ghar Subsidy</span>
                <span className="font-mono-tabular">
                  −{formatCurrency(metrics.subsidyInr, cur)}
                </span>
              </div>
            )}
            <div className="h-px bg-slate-800 my-1" />
            <div className="flex justify-between text-sm font-medium text-slate-100">
              <span>Net System Cost</span>
              <span className="font-mono-tabular">
                {formatCurrency(metrics.netInstallationCostInr, cur)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] text-slate-400">Annual Savings</div>
              <div className="font-mono-tabular text-sm font-medium text-emerald-400 mt-0.5">
                {formatCurrency(metrics.annualSavingsInr, cur)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {formatCurrency(metrics.monthlySavingsInr, cur)} / mo
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] text-slate-400">Payback Period</div>
              <div className="font-mono-tabular text-sm font-medium text-slate-100 mt-0.5">
                {metrics.paybackYears > 0 ? `${metrics.paybackYears.toFixed(1)} yrs` : '—'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                25-yr net: {formatCurrency(metrics.lifetime25YrSavingsInr, cur)}
              </div>
            </div>
          </div>

          {/* Battery Storage Status */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <BatteryCharging
                className={`w-4 h-4 ${econConfig.batteryKwh > 0 ? 'text-sky-400' : 'text-slate-500'}`}
              />
              <div>
                <div className="font-medium text-slate-200">
                  {econConfig.batteryKwh > 0
                    ? `${econConfig.batteryKwh} kWh Hybrid Storage`
                    : 'On-Grid Net Metering (No Battery)'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {econConfig.batteryKwh > 0
                    ? `~${metrics.batteryBackupHours.toFixed(1)} hrs backup at ${econConfig.backupLoadKw} kW load`
                    : 'Exports surplus daytime power to utility grid'}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="h-px bg-slate-800" />

        {/* Individual Panel Telemetry List */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-sky-400" />
            Placed Panels ({panels.length})
          </h3>

          {panels.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              No panels on rooftop. Use Place Mode, + Add Panel, or the Point gesture to place panels.
            </p>
          ) : (
            <div className="space-y-1.5">
              {panels.map((p) => {
                const detail = metrics.panelDetails[p.id];
                const isSel = p.id === selectedPanelId;
                const shadedPct = Math.round((detail?.shadedFraction ?? 0) * 100);

                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                      isSel
                        ? 'border-amber-500/80 bg-amber-500/10 text-slate-100'
                        : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPanel(p.id)}
                      className="flex-1 text-left flex items-center justify-between pr-2"
                    >
                      <div>
                        <span className="font-medium text-slate-100">{p.label}</span>
                        <span className="text-slate-400 ml-2 font-mono-tabular">
                          {p.width.toFixed(2)}×{p.length.toFixed(2)}m · {p.tiltDeg}°
                        </span>
                      </div>
                      <div className="font-mono-tabular text-right">
                        <span className="text-sky-300">
                          {((detail?.capacityKw ?? 0) * 1000).toFixed(0)} Wp
                        </span>
                        {shadedPct > 10 && (
                          <span className="text-amber-400 ml-1.5">({shadedPct}% shade)</span>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePanel(p.id)}
                      aria-label={`Remove ${p.label}`}
                      className="p-1.5 text-slate-400 hover:text-rose-400 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}

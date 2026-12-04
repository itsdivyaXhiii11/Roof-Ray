import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Hand, ImageUp } from 'lucide-react';
import { AnalyticsDrawer } from './components/AnalyticsDrawer';
import { ControlDock, type DockTab } from './components/ControlDock';
import { HandGestureTracker } from './components/HandGestureTracker';
import { EmbedModal, GestureGuideModal } from './components/Modals';
import { SolarViewport, type SolarViewportHandle } from './components/SolarViewport';
import type {
  AreaUnit,
  BuildingDimensions,
  CameraPreset,
  EconomicsConfig,
  GestureState,
  InteractionMode,
  LengthUnit,
  SolarPanel,
  SunConfig,
} from './types/solar';
import {
  DEFAULT_DIMENSIONS,
  calculateSolarMetrics,
  clampPanelToRoof,
  createInitialPanels,
  createOptimalLayout,
  formatAreaValue,
  formatCurrency,
  reconcilePanelsToRoof,
} from './utils/solarPhysics';

export default function Solar3DApp() {
  const viewportRef = useRef<SolarViewportHandle | null>(null);

  const [dimensions, setDimensions] = useState<BuildingDimensions>(DEFAULT_DIMENSIONS);
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>('m');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sqm');
  const [showDimensions, setShowDimensions] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('dimensions');

  const [panels, setPanels] = useState<SolarPanel[]>(() => createInitialPanels());
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>('panel-1');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('orbit');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [gestureModalOpen, setGestureModalOpen] = useState(false);
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [handTrackingEnabled, setHandTrackingEnabled] = useState(false);

  const [, setGestureState] = useState<GestureState>({
    enabled: false,
    loading: false,
    error: null,
    activeGesture: 'NONE',
    handCount: 0,
    cursorX: 0.5,
    cursorY: 0.5,
    pointHoldProgress: 0,
    resizeScaleDelta: null,
  });

  // ── Image Upload State ──
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageUpload = useCallback((file: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setUploadedImage(dataUrl);
      setShowUploadModal(false);
      // Notify viewport to apply texture
      viewportRef.current?.applyHouseTexture(dataUrl);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleRemoveImage = useCallback(() => {
    setUploadedImage(null);
    viewportRef.current?.removeHouseTexture();
  }, []);

  const [sunConfig, setSunConfig] = useState<SunConfig>({
    timeOfDay: 11.2,
    season: 'equinox',
    roofDirectionDeg: 180,
    sunlightHours: 5.5,
    performanceFactor: 0.82,
    animateSun: false,
  });

  const [econConfig, setEconConfig] = useState<EconomicsConfig>({
    wattDensityWpPerSqm: 240,
    tariffPerKwh: 7.5,
    batteryKwh: 5,
    backupLoadKw: 1.5,
    applySubsidy: true,
    currency: 'INR',
  });

  const nextPanelCounter = useRef(panels.length + 1);

  const metrics = useMemo(
    () => calculateSolarMetrics(panels, sunConfig, econConfig, dimensions),
    [panels, sunConfig, econConfig, dimensions]
  );

  const selectedPanel = useMemo(
    () => panels.find((p) => p.id === selectedPanelId) ?? null,
    [panels, selectedPanelId]
  );

  // Animate solar day cycle smoothly when Play is enabled
  useEffect(() => {
    if (!sunConfig.animateSun) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setSunConfig((prev) => {
        if (!prev.animateSun) return prev;
        let nextTime = prev.timeOfDay + dt * 1.4;
        if (nextTime > 18.25) nextTime = 6.25;
        return { ...prev, timeOfDay: nextTime };
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [sunConfig.animateSun]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedPanelId) {
        setPanels((prev) => prev.filter((p) => p.id !== selectedPanelId));
        setSelectedPanelId(null);
      } else if (e.key === 'Escape') {
        if (interactionMode === 'place') setInteractionMode('orbit');
        else setSelectedPanelId(null);
      } else if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPanelId, interactionMode]);

  const handleUpdatePanel = useCallback((id: string, patch: Partial<SolarPanel>) => {
    setPanels((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const handleAddPanelAt = useCallback(
    (x: number, z: number) => {
      const num = nextPanelCounter.current++;
      const clamped = clampPanelToRoof(x, z, 1.15, 2.0, dimensions);
      const newPanel: SolarPanel = {
        id: `panel-${Date.now()}-${num}`,
        label: `P${num}`,
        x: clamped.x,
        z: clamped.z,
        width: 1.15,
        length: 2.0,
        tiltDeg: 20,
        azimuthOffsetDeg: 0,
      };
      setPanels((prev) => [...prev, newPanel]);
      setSelectedPanelId(newPanel.id);
    },
    [dimensions]
  );

  const handleAddPanelCenter = useCallback(() => {
    const offset = ((panels.length % 5) - 2) * 0.65;
    handleAddPanelAt(1.6 + offset, 2.4);
  }, [panels.length, handleAddPanelAt]);

  const handleDuplicatePanel = useCallback(
    (id: string) => {
      const src = panels.find((p) => p.id === id);
      if (!src) return;
      const num = nextPanelCounter.current++;
      const clamped = clampPanelToRoof(src.x + 1.35, src.z, src.width, src.length, dimensions);
      const copy: SolarPanel = {
        ...src,
        id: `panel-${Date.now()}-${num}`,
        label: `P${num}`,
        x: clamped.x,
        z: clamped.z,
      };
      setPanels((prev) => [...prev, copy]);
      setSelectedPanelId(copy.id);
    },
    [panels, dimensions]
  );

  const handleRemovePanel = useCallback(
    (id: string) => {
      setPanels((prev) => prev.filter((p) => p.id !== id));
      if (selectedPanelId === id) setSelectedPanelId(null);
    },
    [selectedPanelId]
  );

  const handleOptimalFill = useCallback(() => {
    const optimal = createOptimalLayout(dimensions);
    nextPanelCounter.current = optimal.length + 1;
    setPanels(optimal);
    setSelectedPanelId(optimal[0]?.id ?? null);
  }, [dimensions]);

  const handleClearPanels = useCallback(() => {
    setPanels([]);
    setSelectedPanelId(null);
  }, []);

  const handleApplyDimensions = useCallback(
    (nextDim: BuildingDimensions) => {
      setDimensions(nextDim);
      setPanels((prev) => {
        const reconciled = reconcilePanelsToRoof(prev, nextDim);
        if (selectedPanelId && !reconciled.some((p) => p.id === selectedPanelId)) {
          setSelectedPanelId(reconciled[0]?.id ?? null);
        }
        return reconciled;
      });
    },
    [selectedPanelId]
  );

  const handleChangeLengthUnit = useCallback((unit: LengthUnit) => {
    setLengthUnit(unit);
    setAreaUnit(unit === 'ft' ? 'sqft' : 'sqm');
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    viewportRef.current?.applyCameraPreset(preset);
  }, []);

  // Two-hand gesture resizing for the selected panel (or last panel if none selected)
  const handleTwoHandResize = useCallback(
    (scaleRatio: number) => {
      setPanels((prev) => {
        if (prev.length === 0) return prev;
        const targetId = selectedPanelId ?? prev[prev.length - 1].id;
        if (!selectedPanelId) {
          setSelectedPanelId(targetId);
        }
        return prev.map((p) => {
          if (p.id !== targetId) return p;
          const newW = Number(Math.max(0.75, Math.min(2.8, p.width * scaleRatio)).toFixed(2));
          const newL = Number(Math.max(1.0, Math.min(3.0, p.length * scaleRatio)).toFixed(2));
          const clamped = clampPanelToRoof(p.x, p.z, newW, newL, dimensions);
          return { ...p, width: newW, length: newL, x: clamped.x, z: clamped.z };
        });
      });
    },
    [selectedPanelId, dimensions]
  );

  const cur = econConfig.currency;

  return (
    <div className="solar3d-container">
      {/* Full-Viewport 3D Scene */}
      <SolarViewport
        ref={viewportRef}
        panels={panels}
        selectedPanelId={selectedPanelId}
        dimensions={dimensions}
        lengthUnit={lengthUnit}
        areaUnit={areaUnit}
        showDimensions={showDimensions}
        sunConfig={sunConfig}
        metrics={metrics}
        interactionMode={interactionMode}
        onSelectPanel={setSelectedPanelId}
        onUpdatePanel={handleUpdatePanel}
        onAddPanelAt={handleAddPanelAt}
      />

      {/* 3D App Header Bar - minimal, no nav since SiteHeader handles that */}
      <header className="solar3d-header">
        <div className="solar3d-header-left">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleCameraPreset('overview');
            }}
            className="solar3d-brand"
          >
            🏠 3D Visualiser
          </a>
          <nav className="solar3d-header-nav">
            <button
              type="button"
              onClick={() => handleCameraPreset('rooftop')}
              className="solar3d-header-btn"
            >
              Rooftop View
            </button>
            <button
              type="button"
              onClick={() => setAnalyticsOpen((o) => !o)}
              className={`solar3d-header-btn ${analyticsOpen ? 'active' : ''}`}
            >
              Solar Analytics
            </button>
            <button
              type="button"
              onClick={() => setGestureModalOpen(true)}
              className="solar3d-header-btn"
            >
              Hand Gestures
            </button>
          </nav>
        </div>

        <div className="solar3d-header-right">
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className={`solar3d-upload-btn-header ${uploadedImage ? 'active' : ''}`}
            title="Upload your home photo as texture on the 3D house"
          >
            <ImageUp className="w-4 h-4" />
            <span>{uploadedImage ? '📸 Photo Applied' : '📸 Upload Photo'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAnalyticsOpen((o) => !o)}
            className="solar3d-header-btn mobile-only"
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
            <span>Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => setHandTrackingEnabled((v) => !v)}
            className={`solar3d-hand-btn ${handTrackingEnabled ? 'active' : ''}`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>{handTrackingEnabled ? 'Stop Hand Tracking' : 'Hand Tracking'}</span>
          </button>
        </div>
      </header>

      {/* Live Solar Telemetry Strip */}
      <button
        type="button"
        onClick={() => setAnalyticsOpen(true)}
        className="solar3d-telemetry"
      >
        <div className="solar3d-telemetry-inner">
          <span className="solar3d-telemetry-item sky">
            Roof {formatAreaValue(metrics.rooftopAreaSqm, areaUnit)}
          </span>
          <span className="solar3d-sep" aria-hidden="true">·</span>
          <span className="solar3d-telemetry-item amber">
            {metrics.totalCapacityKw.toFixed(2)} kWp
          </span>
          <span className="solar3d-sep" aria-hidden="true">·</span>
          <span className="solar3d-telemetry-item white">
            {metrics.dailyKwh.toFixed(1)} kWh/day
          </span>
          <span className="solar3d-sep hide-sm" aria-hidden="true">·</span>
          <span className="solar3d-telemetry-item green hide-sm">
            {formatCurrency(metrics.annualSavingsInr, cur)}/yr
          </span>
          <span className="solar3d-sep hide-md" aria-hidden="true">·</span>
          <span className="solar3d-telemetry-item dim hide-md">
            {metrics.paybackYears > 0 ? `${metrics.paybackYears.toFixed(1)} yr payback` : 'No panels'}
          </span>
        </div>
      </button>

      {/* MediaPipe Webcam Hand Tracker */}
      <HandGestureTracker
        enabled={handTrackingEnabled}
        onToggle={() => setHandTrackingEnabled(false)}
        onGestureStateChange={setGestureState}
        onOrbitDelta={(yaw, pitch) => viewportRef.current?.gestureOrbitDelta(yaw, pitch)}
        onPinchUpdate={(x, y, pinching) =>
          viewportRef.current?.gesturePinchUpdate(x, y, pinching)
        }
        onPointUpdate={(x, y, place) => viewportRef.current?.gesturePointUpdate(x, y, place)}
        onTwoHandResize={handleTwoHandResize}
        onClearCursor={() => viewportRef.current?.gestureClearCursor()}
      />

      {/* Collapsible Bottom Control Dock */}
      <ControlDock
        activeTab={dockTab}
        onChangeTab={setDockTab}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        dimensions={dimensions}
        lengthUnit={lengthUnit}
        areaUnit={areaUnit}
        showDimensions={showDimensions}
        onChangeLengthUnit={handleChangeLengthUnit}
        onChangeAreaUnit={setAreaUnit}
        onToggleShowDimensions={() => setShowDimensions((v) => !v)}
        onApplyDimensions={handleApplyDimensions}
        interactionMode={interactionMode}
        onChangeMode={setInteractionMode}
        selectedPanel={selectedPanel}
        onUpdatePanel={handleUpdatePanel}
        onAddPanelCenter={handleAddPanelCenter}
        onDuplicatePanel={handleDuplicatePanel}
        onRemovePanel={handleRemovePanel}
        onOptimalFill={handleOptimalFill}
        onClearPanels={handleClearPanels}
        sunConfig={sunConfig}
        onChangeSun={(patch) => setSunConfig((prev) => ({ ...prev, ...patch }))}
        econConfig={econConfig}
        onChangeEcon={(patch) => setEconConfig((prev) => ({ ...prev, ...patch }))}
        metrics={metrics}
        onCameraPreset={handleCameraPreset}
      />

      {/* Slide-Over Analytics & Financial Breakdown Drawer */}
      <AnalyticsDrawer
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        panels={panels}
        selectedPanelId={selectedPanelId}
        onSelectPanel={setSelectedPanelId}
        onRemovePanel={handleRemovePanel}
        dimensions={dimensions}
        lengthUnit={lengthUnit}
        areaUnit={areaUnit}
        metrics={metrics}
        sunConfig={sunConfig}
        econConfig={econConfig}
      />

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          if (e.target.files?.[0]) handleImageUpload(e.target.files[0]);
        }}
        style={{ display: 'none' }}
      />

      {/* Upload Photo Modal */}
      {showUploadModal && (
        <div
          className="solar3d-modal-overlay"
          onClick={() => setShowUploadModal(false)}
        >
          <div className="solar3d-upload-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="solar3d-modal-close"
              onClick={() => setShowUploadModal(false)}
            >
              ×
            </button>
            <h3 className="solar3d-upload-title">
              {uploadedImage ? '📸 Update Home Photo' : '📸 Upload Your Home Photo'}
            </h3>
            <p className="solar3d-upload-desc">
              Upload a photo of your house and we'll apply it as a texture on the 3D model.
              <br />
              <small>Best results with front-facing photos in good lighting.</small>
            </p>

            {uploadedImage && (
              <div className="solar3d-upload-preview-wrap">
                <img src={uploadedImage} alt="Your home" className="solar3d-upload-preview" />
                <button
                  className="solar3d-upload-remove"
                  onClick={() => {
                    handleRemoveImage();
                    setShowUploadModal(false);
                  }}
                >
                  🗑️ Remove Photo
                </button>
              </div>
            )}

            <div className="solar3d-upload-buttons">
              <button
                className="solar3d-upload-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadedImage ? '🔄 Choose Different Photo' : '📁 Choose Photo'}
              </button>
              {!uploadedImage && (
                <button
                  className="solar3d-upload-btn solar3d-upload-btn-secondary"
                  onClick={() => setShowUploadModal(false)}
                >
                  Not Now
                </button>
              )}
            </div>

            <p className="solar3d-upload-tip">
              💡 Tip: After uploading, use the <strong>Dimensions</strong> panel to match your house size.
            </p>
          </div>
        </div>
      )}

      {/* Modals */}
      <GestureGuideModal
        open={gestureModalOpen}
        onClose={() => setGestureModalOpen(false)}
        handTrackingEnabled={handTrackingEnabled}
        onEnableHandTracking={() => setHandTrackingEnabled(true)}
      />
      <EmbedModal open={embedModalOpen} onClose={() => setEmbedModalOpen(false)} />
    </div>
  );
}

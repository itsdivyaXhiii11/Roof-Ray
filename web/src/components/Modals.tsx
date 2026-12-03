import { useState } from 'react';
import { Check, Code2, Copy, Expand, Hand, MousePointerClick, Move, Sparkles, X } from 'lucide-react';

interface GestureGuideModalProps {
  open: boolean;
  onClose: () => void;
  handTrackingEnabled: boolean;
  onEnableHandTracking: () => void;
}

export function GestureGuideModal({
  open,
  onClose,
  handTrackingEnabled,
  onEnableHandTracking,
}: GestureGuideModalProps) {
  if (!open) return null;

  const gestures = [
    {
      icon: Hand,
      title: 'Open Palm · Rotate House',
      gesture: 'Show 1 open hand and move left, right, up, or down.',
      mouse: 'Left-click & drag anywhere on the 3D scene.',
    },
    {
      icon: Move,
      title: 'Pinch · Select & Move Panel',
      gesture: 'Pinch thumb + index finger over a blue panel to select and drag it across the terrace.',
      mouse: 'Click a panel to select it, then drag it across the roof.',
    },
    {
      icon: MousePointerClick,
      title: 'Point · Place New Panel',
      gesture: 'Extend only your index finger, aim at the roof, and hold steady for 0.75s to place.',
      mouse: 'Switch to Place mode in the dock and click anywhere on the terrace.',
    },
    {
      icon: Expand,
      title: 'Two-Hand Move · Resize Panel',
      gesture: 'Show 2 hands and move them apart or closer together to scale the selected panel.',
      mouse: 'Drag the yellow corner handles on a selected panel or use Width/Length sliders.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-slate-950 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Hand Gesture &amp; Touch Controls
            </h2>
            <p className="text-xs text-slate-400">
              MediaPipe runs locally in your browser with mouse and touch always available.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gesture guide"
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {gestures.map((g) => {
            const Icon = g.icon;
            return (
              <div
                key={g.title}
                className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2 text-amber-400">
                  <Icon className="w-4 h-4 shrink-0" />
                  <h3 className="text-xs font-medium text-slate-100">{g.title}</h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <span className="text-slate-400 font-medium">Webcam:</span> {g.gesture}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <span className="text-slate-300 font-medium">Mouse/Touch:</span> {g.mouse}
                </p>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-800 flex items-center justify-end gap-3 bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg transition-colors"
          >
            Close
          </button>
          {!handTrackingEnabled && (
            <button
              type="button"
              onClick={() => {
                onEnableHandTracking();
                onClose();
              }}
              className="px-3 py-1.5 text-xs font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Start Hand Tracking
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface EmbedModalProps {
  open: boolean;
  onClose: () => void;
}

export function EmbedModal({ open, onClose }: EmbedModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://roofray.app';
  const iframeCode = `<iframe
  src="${baseUrl}/?embed=1"
  title="RoofRay 3D Solar Configurator"
  width="100%"
  height="680"
  allow="camera; fullscreen"
  style="border: 0; border-radius: 12px; overflow: hidden;"
></iframe>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(iframeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-950 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Embed RoofRay into Your Website
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close embed dialog"
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-300">
          <p className="leading-relaxed text-slate-400">
            Add <code className="text-amber-300 font-mono">?embed=1</code> to launch RoofRay in a
            streamlined responsive widget mode. Include{' '}
            <code className="text-slate-200 font-mono">allow=&quot;camera&quot;</code> to enable
            MediaPipe hand tracking inside the host page.
          </p>

          <div className="relative rounded-lg border border-slate-800 bg-slate-900 p-3.5">
            <pre className="font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre">
              {iframeCode}
            </pre>
            <button
              type="button"
              onClick={handleCopy}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Snippet' : 'Copy HTML Snippet'}
            </button>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-1">
            <div className="font-medium text-slate-200">Host Website Sync (postMessage)</div>
            <p className="text-[11px] text-slate-400">
              Whenever panels, battery size, or system economics change, RoofRay dispatches a{' '}
              <code className="text-slate-200 font-mono">roofray:estimate</code> message to{' '}
              <code className="text-slate-200 font-mono">window.parent</code> with live kWp, annual
              kWh, net cost, and payback years.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

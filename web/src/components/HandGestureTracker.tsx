import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';
import { Camera, CameraOff, Hand, Minimize2, Maximize2 } from 'lucide-react';
import type { GestureState, GestureType } from '../types/solar';

interface HandGestureTrackerProps {
  enabled: boolean;
  onToggle: () => void;
  onGestureStateChange: (state: GestureState) => void;
  onOrbitDelta: (deltaYawRad: number, deltaPitchRad: number) => void;
  onPinchUpdate: (normX: number, normY: number, isPinching: boolean) => void;
  onPointUpdate: (normX: number, normY: number, triggerPlace: boolean) => void;
  onTwoHandResize: (scaleRatio: number) => void;
  onClearCursor: () => void;
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerExtended(lm: NormalizedLandmark[], tipIdx: number, pipIdx: number): boolean {
  return dist2D(lm[0], lm[tipIdx]) > dist2D(lm[0], lm[pipIdx]) * 1.12;
}

function classifySingleHand(lm: NormalizedLandmark[]): GestureType {
  const palmSize = Math.max(0.06, dist2D(lm[0], lm[9]));
  const pinchDist = dist2D(lm[4], lm[8]) / palmSize;

  if (pinchDist < 0.36) {
    return 'PINCH';
  }

  const indexExt = isFingerExtended(lm, 8, 6);
  const middleExt = isFingerExtended(lm, 12, 10);
  const ringExt = isFingerExtended(lm, 16, 14);
  const pinkyExt = isFingerExtended(lm, 20, 18);

  const extCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;

  if (indexExt && !middleExt && !ringExt && !pinkyExt) {
    return 'POINT';
  }

  if (extCount >= 4) {
    return 'OPEN_PALM';
  }

  return 'NONE';
}

const GESTURE_LABELS: Record<GestureType, string> = {
  NONE: 'Show hand to camera',
  OPEN_PALM: 'Open Palm · Rotate house',
  PINCH: 'Pinch · Select & move panel',
  POINT: 'Point · Hold steady to place',
  TWO_HAND_RESIZE: 'Two Hands · Resize panel',
};

export function HandGestureTracker({
  enabled,
  onToggle,
  onGestureStateChange,
  onOrbitDelta,
  onPinchUpdate,
  onPointUpdate,
  onTwoHandResize,
  onClearCursor,
}: HandGestureTrackerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [localState, setLocalState] = useState<GestureState>({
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

  const callbacksRef = useRef({
    onGestureStateChange,
    onOrbitDelta,
    onPinchUpdate,
    onPointUpdate,
    onTwoHandResize,
    onClearCursor,
  });
  callbacksRef.current = {
    onGestureStateChange,
    onOrbitDelta,
    onPinchUpdate,
    onPointUpdate,
    onTwoHandResize,
    onClearCursor,
  };

  useEffect(() => {
    if (!enabled) {
      const reset: GestureState = {
        enabled: false,
        loading: false,
        error: null,
        activeGesture: 'NONE',
        handCount: 0,
        cursorX: 0.5,
        cursorY: 0.5,
        pointHoldProgress: 0,
        resizeScaleDelta: null,
      };
      setLocalState(reset);
      callbacksRef.current.onGestureStateChange(reset);
      callbacksRef.current.onClearCursor();
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let stream: MediaStream | null = null;
    let landmarker: HandLandmarker | null = null;

    // Smoothing & gesture state machines
    let smoothX = 0.5;
    let smoothY = 0.5;
    let prevPalmX: number | null = null;
    let prevPalmY: number | null = null;
    let prevTwoHandSpan: number | null = null;
    let pointStartTime: number | null = null;
    let pointAnchorX = 0.5;
    let pointAnchorY = 0.5;
    let pointCooldownUntil = 0;
    let lastVideoTime = -1;
    let lastUiSync = 0;

    const updateStatus = (patch: Partial<GestureState>) => {
      setLocalState((prev) => {
        const next = { ...prev, ...patch };
        callbacksRef.current.onGestureStateChange(next);
        return next;
      });
    };

    async function init() {
      updateStatus({ enabled: true, loading: true, error: null });

      if (!navigator.mediaDevices?.getUserMedia) {
        updateStatus({
          loading: false,
          error: 'Camera access is not supported in this browser.',
        });
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false,
        });
      } catch {
        if (!cancelled) {
          updateStatus({
            loading: false,
            error: 'Camera permission denied or no webcam found. Mouse & touch remain active.',
          });
        }
        return;
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }

      try {
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
      } catch {
        // Fallback to CPU delegate if GPU delegate fails
        try {
          const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/hand_landmarker.task',
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
          });
        } catch {
          if (!cancelled) {
            updateStatus({
              loading: false,
              error: 'Failed to load MediaPipe hand tracking model.',
            });
          }
          return;
        }
      }

      if (cancelled) {
        landmarker.close();
        return;
      }

      updateStatus({ loading: false, error: null });

      const loop = (now: number) => {
        if (cancelled) return;
        const vid = videoRef.current;
        const overlay = canvasRef.current;

        if (vid && vid.readyState >= 2 && landmarker && vid.currentTime !== lastVideoTime) {
          lastVideoTime = vid.currentTime;
          const result = landmarker.detectForVideo(vid, now);
          const hands = result.landmarks || [];

          // Draw skeleton landmarks on mirrored PIP canvas
          if (overlay) {
            const ctx = overlay.getContext('2d');
            if (ctx) {
              if (overlay.width !== vid.videoWidth || overlay.height !== vid.videoHeight) {
                overlay.width = vid.videoWidth || 320;
                overlay.height = vid.videoHeight || 240;
              }
              ctx.clearRect(0, 0, overlay.width, overlay.height);
              ctx.save();
              ctx.scale(-1, 1);
              ctx.translate(-overlay.width, 0);

              for (const lm of hands) {
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
                ctx.lineWidth = 2;
                for (const [a, b] of HAND_CONNECTIONS) {
                  ctx.beginPath();
                  ctx.moveTo(lm[a].x * overlay.width, lm[a].y * overlay.height);
                  ctx.lineTo(lm[b].x * overlay.width, lm[b].y * overlay.height);
                  ctx.stroke();
                }
                ctx.fillStyle = '#38bdf8';
                for (const pt of lm) {
                  ctx.beginPath();
                  ctx.arc(pt.x * overlay.width, pt.y * overlay.height, 3, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
              ctx.restore();
            }
          }

          let activeGesture: GestureType = 'NONE';
          let pointHoldProgress = 0;
          let resizeScaleDelta: number | null = null;

          if (hands.length === 2) {
            // TWO-HAND MOVEMENT TO RESIZE SELECTED PANEL
            activeGesture = 'TWO_HAND_RESIZE';
            prevPalmX = null;
            prevPalmY = null;
            pointStartTime = null;
            callbacksRef.current.onPinchUpdate(smoothX, smoothY, false);

            const span = dist2D(hands[0][9], hands[1][9]);
            if (prevTwoHandSpan !== null && prevTwoHandSpan > 0.04) {
              const ratio = span / prevTwoHandSpan;
              if (Math.abs(ratio - 1) > 0.008 && Math.abs(ratio - 1) < 0.25) {
                callbacksRef.current.onTwoHandResize(ratio);
                resizeScaleDelta = ratio;
              }
            }
            prevTwoHandSpan = prevTwoHandSpan === null ? span : prevTwoHandSpan * 0.6 + span * 0.4;
          } else if (hands.length === 1) {
            prevTwoHandSpan = null;
            const lm = hands[0];
            activeGesture = classifySingleHand(lm);

            // Mirrored screen-normalized coordinates (clamp slight margin for comfortable corner reach)
            const rawX = 1 - lm[8].x;
            const rawY = lm[8].y;
            const mappedX = Math.max(0.02, Math.min(0.98, (rawX - 0.12) / 0.76));
            const mappedY = Math.max(0.02, Math.min(0.98, (rawY - 0.12) / 0.76));
            smoothX = smoothX * 0.65 + mappedX * 0.35;
            smoothY = smoothY * 0.65 + mappedY * 0.35;

            if (activeGesture === 'OPEN_PALM') {
              pointStartTime = null;
              callbacksRef.current.onPinchUpdate(smoothX, smoothY, false);
              const palmX = 1 - lm[9].x;
              const palmY = lm[9].y;
              if (prevPalmX !== null && prevPalmY !== null) {
                const dx = palmX - prevPalmX;
                const dy = palmY - prevPalmY;
                if (Math.hypot(dx, dy) > 0.002) {
                  callbacksRef.current.onOrbitDelta(dx * 3.8, dy * 2.4);
                }
              }
              prevPalmX = palmX;
              prevPalmY = palmY;
            } else if (activeGesture === 'PINCH') {
              prevPalmX = null;
              prevPalmY = null;
              pointStartTime = null;
              const midX = 1 - (lm[4].x + lm[8].x) / 2;
              const midY = (lm[4].y + lm[8].y) / 2;
              const pMappedX = Math.max(0.02, Math.min(0.98, (midX - 0.12) / 0.76));
              const pMappedY = Math.max(0.02, Math.min(0.98, (midY - 0.12) / 0.76));
              smoothX = smoothX * 0.6 + pMappedX * 0.4;
              smoothY = smoothY * 0.6 + pMappedY * 0.4;
              callbacksRef.current.onPinchUpdate(smoothX, smoothY, true);
            } else if (activeGesture === 'POINT') {
              prevPalmX = null;
              prevPalmY = null;
              callbacksRef.current.onPinchUpdate(smoothX, smoothY, false);

              let triggerPlace = false;
              if (now > pointCooldownUntil) {
                if (pointStartTime === null) {
                  pointStartTime = now;
                  pointAnchorX = smoothX;
                  pointAnchorY = smoothY;
                } else if (Math.hypot(smoothX - pointAnchorX, smoothY - pointAnchorY) > 0.065) {
                  // Reset hold timer if finger moved significantly
                  pointStartTime = now;
                  pointAnchorX = smoothX;
                  pointAnchorY = smoothY;
                } else {
                  const elapsed = now - pointStartTime;
                  pointHoldProgress = Math.min(1, elapsed / 750);
                  if (elapsed >= 750) {
                    triggerPlace = true;
                    pointStartTime = null;
                    pointCooldownUntil = now + 1000;
                    pointHoldProgress = 0;
                  }
                }
              }
              callbacksRef.current.onPointUpdate(smoothX, smoothY, triggerPlace);
            } else {
              prevPalmX = null;
              prevPalmY = null;
              pointStartTime = null;
              callbacksRef.current.onPinchUpdate(smoothX, smoothY, false);
            }
          } else {
            prevPalmX = null;
            prevPalmY = null;
            prevTwoHandSpan = null;
            pointStartTime = null;
            callbacksRef.current.onClearCursor();
          }

          if (now - lastUiSync > 50) {
            lastUiSync = now;
            updateStatus({
              activeGesture,
              handCount: hands.length,
              cursorX: smoothX,
              cursorY: smoothY,
              pointHoldProgress,
              resizeScaleDelta,
            });
          }
        }

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    }

    init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (landmarker) {
        landmarker.close();
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      {/* Screen-space gesture cursor for Pinch / Point aiming */}
      {localState.handCount === 1 &&
        (localState.activeGesture === 'PINCH' || localState.activeGesture === 'POINT') && (
          <div
            className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${localState.cursorX * 100}%`,
              top: `${localState.cursorY * 100}%`,
            }}
          >
            <div
              className={`relative flex items-center justify-center w-9 h-9 rounded-full border-2 transition-colors ${
                localState.activeGesture === 'PINCH'
                  ? 'border-amber-400 bg-amber-400/20'
                  : 'border-sky-400 bg-sky-400/20'
              }`}
            >
              {localState.activeGesture === 'POINT' && localState.pointHoldProgress > 0 && (
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="3"
                    strokeDasharray={`${localState.pointHoldProgress * 94.2} 94.2`}
                  />
                </svg>
              )}
              <div
                className={`w-2 h-2 rounded-full ${
                  localState.activeGesture === 'PINCH' ? 'bg-amber-300' : 'bg-sky-300'
                }`}
              />
            </div>
          </div>
        )}

      {/* Compact PIP Webcam Preview (Solid surface over WebGL, no backdrop-filter) */}
      <div className="fixed top-16 left-4 z-20 w-56 sm:w-64 rounded-xl border border-slate-700/80 bg-slate-950/95 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Hand className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-xs font-medium text-slate-200 truncate">
              {localState.loading
                ? 'Initializing MediaPipe...'
                : localState.error
                  ? 'Camera Unavailable'
                  : GESTURE_LABELS[localState.activeGesture]}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized((m) => !m)}
              aria-label={minimized ? 'Expand camera preview' : 'Minimize camera preview'}
              className="p-1 text-slate-400 hover:text-white rounded transition-colors"
            >
              {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Turn off hand tracking"
              className="p-1 text-slate-400 hover:text-rose-400 rounded transition-colors"
            >
              <CameraOff className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {!minimized && (
          <div className="relative aspect-[4/3] bg-slate-900">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover -scale-x-100"
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            {localState.loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 text-center p-3">
                <Camera className="w-5 h-5 text-amber-400 mb-1.5" />
                <p className="text-xs text-slate-300">Loading hand model...</p>
              </div>
            )}
            {localState.error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/92 text-center p-3">
                <CameraOff className="w-5 h-5 text-rose-400 mb-1.5" />
                <p className="text-[11px] leading-relaxed text-slate-300">{localState.error}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

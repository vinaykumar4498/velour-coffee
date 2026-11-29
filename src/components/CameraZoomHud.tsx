import { Eye, EyeOff, Minus, Orbit, Plus, RotateCcw, ScrollText } from 'lucide-react';
import { CHAPTERS } from '../data/coffeeData';
import { useExperienceStore } from '../store/useExperienceStore';

export function CameraZoomHud() {
  const mode = useExperienceStore((s) => s.mode);
  const setMode = useExperienceStore((s) => s.setMode);
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const zoomFactor = useExperienceStore((s) => s.zoomFactor);
  const setZoomFactor = useExperienceStore((s) => s.setZoomFactor);
  const adjustZoom = useExperienceStore((s) => s.adjustZoom);
  const liveFocalMm = useExperienceStore((s) => s.liveFocalMm);
  const liveZoomReadout = useExperienceStore((s) => s.liveZoomReadout);
  const jumpToChapter = useExperienceStore((s) => s.jumpToChapter);
  const resetView = useExperienceStore((s) => s.resetView);
  const showHotspots = useExperienceStore((s) => s.showHotspots);
  const toggleHotspots = useExperienceStore((s) => s.toggleHotspots);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 sm:bottom-5 z-30 flex flex-col items-center gap-2 px-3">
      {/* Subtle interaction hint in Free Inspect mode */}
      {mode === 'inspect' && (
        <div className="pointer-events-auto rounded-full border border-[#D4A373]/25 bg-[#0D0806]/80 px-3.5 py-1 text-[10px] tracking-[0.16em] uppercase text-[#D4A373] backdrop-blur-md">
          Drag to Orbit · Wheel / Pinch to Zoom · Click 01–04 Pins to Focus
        </div>
      )}

      {/* Floating Glassmorphic Camera & Zoom Control Bar */}
      <div
        className="pointer-events-auto espresso-glass flex w-full max-w-4xl flex-col gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:rounded-full sm:px-5 sm:py-2.5"
        role="region"
        aria-label="Camera and Zoom Controls"
      >
        {/* Mode Switcher */}
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          <div className="inline-flex items-center rounded-full border border-[#D4A373]/20 bg-[#0D0806]/75 p-0.5">
            <button
              type="button"
              onClick={() => setMode('scroll')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase transition-all cursor-pointer ${
                mode === 'scroll'
                  ? 'bg-[#D4A373] text-[#0D0806] shadow-sm'
                  : 'text-[#F5EFE6]/70 hover:text-[#F5EFE6]'
              }`}
            >
              <ScrollText className="h-3 w-3" />
              <span>Scroll Journey</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('inspect')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase transition-all cursor-pointer ${
                mode === 'inspect'
                  ? 'bg-[#D4A373] text-[#0D0806] shadow-sm'
                  : 'text-[#F5EFE6]/70 hover:text-[#F5EFE6]'
              }`}
            >
              <Orbit className="h-3 w-3" />
              <span>Free Inspect</span>
            </button>
          </div>

          {/* Mobile pins & reset quick buttons */}
          <div className="flex items-center gap-1.5 sm:hidden">
            <button
              type="button"
              onClick={toggleHotspots}
              aria-label={showHotspots ? 'Hide 3D hotspot pins' : 'Show 3D hotspot pins'}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#1E120D]/80 text-[#D4A373]"
            >
              {showHotspots ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset camera view"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#1E120D]/80 text-[#F5EFE6]/80"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Precision Zoom Slider + Live Telemetry */}
        <div className="flex items-center gap-2 sm:flex-1 sm:max-w-xs">
          <button
            type="button"
            onClick={() => adjustZoom(-0.25)}
            aria-label="Zoom out"
            disabled={zoomFactor <= 1.0}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#0D0806]/70 text-[#F5EFE6] transition hover:border-[#D4A373] disabled:opacity-35 cursor-pointer"
          >
            <Minus className="h-3 w-3" />
          </button>

          <div className="flex flex-1 flex-col gap-0.5">
            <div className="flex items-center justify-between text-[10px] tabular-nums tracking-[0.12em] uppercase">
              <span className="text-[#D4A373] font-semibold">{liveFocalMm}mm</span>
              <span className="text-[#F5EFE6]/70">{liveZoomReadout.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={1.0}
              max={3.5}
              step={0.05}
              value={zoomFactor}
              onChange={(e) => setZoomFactor(parseFloat(e.target.value))}
              aria-label="Precision optical zoom slider"
              className="velour-slider w-full"
            />
          </div>

          <button
            type="button"
            onClick={() => adjustZoom(0.25)}
            aria-label="Zoom in"
            disabled={zoomFactor >= 3.5}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#0D0806]/70 text-[#F5EFE6] transition hover:border-[#D4A373] disabled:opacity-35 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>

        {/* Chapter Jump Pills & Utilities */}
        <div className="flex items-center justify-between gap-1.5 sm:justify-end">
          <div className="flex items-center gap-1 overflow-x-auto">
            {CHAPTERS.map((chap) => {
              const isCurrent = activeChapter === chap.id;
              return (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => jumpToChapter(chap.id)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] uppercase transition-all cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'border border-[#D4A373]/70 bg-[#D4A373]/20 text-[#F5EFE6]'
                      : 'border border-transparent text-[#F5EFE6]/60 hover:border-[#D4A373]/30 hover:text-[#F5EFE6]'
                  }`}
                >
                  {chap.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 pl-1 border-l border-[#D4A373]/20">
            <button
              type="button"
              onClick={toggleHotspots}
              title={showHotspots ? 'Hide 3D hotspot pins' : 'Show 3D hotspot pins'}
              aria-label={showHotspots ? 'Hide 3D hotspot pins' : 'Show 3D hotspot pins'}
              className={`flex h-7 w-7 items-center justify-center rounded-full border transition cursor-pointer ${
                showHotspots
                  ? 'border-[#D4A373]/40 bg-[#D4A373]/12 text-[#D4A373]'
                  : 'border-[#D4A373]/20 bg-[#0D0806]/60 text-[#F5EFE6]/45'
              }`}
            >
              {showHotspots ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={resetView}
              title="Reset camera view"
              aria-label="Reset camera view"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#0D0806]/65 text-[#F5EFE6]/80 transition hover:border-[#D4A373] hover:text-[#F5EFE6] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

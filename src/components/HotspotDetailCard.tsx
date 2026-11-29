import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { HOTSPOTS } from '../data/coffeeData';
import { useExperienceStore } from '../store/useExperienceStore';

export function HotspotDetailCard() {
  const activeHotspot = useExperienceStore((s) => s.activeHotspot);
  const selectHotspot = useExperienceStore((s) => s.selectHotspot);

  useEffect(() => {
    if (!activeHotspot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        selectHotspot(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHotspot, selectHotspot]);

  if (!activeHotspot) return null;

  const idx = HOTSPOTS.findIndex((h) => h.id === activeHotspot);
  const spot = HOTSPOTS[idx];
  if (!spot) return null;

  const prevSpot = HOTSPOTS[(idx - 1 + HOTSPOTS.length) % HOTSPOTS.length];
  const nextSpot = HOTSPOTS[(idx + 1) % HOTSPOTS.length];

  return (
    <aside
      aria-label={spot.title}
      className="espresso-glass fixed right-4 bottom-32 sm:right-8 sm:bottom-24 z-35 w-[calc(100vw-2rem)] max-w-sm rounded-2xl p-5 text-[#F5EFE6] transition-all duration-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#D4A373]">
            {spot.eyebrow}
          </p>
          <h3 className="font-editorial mt-1 text-2xl font-semibold leading-tight text-[#F5EFE6]">
            {spot.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => selectHotspot(null)}
          aria-label="Close detail card"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#0D0806]/70 text-[#F5EFE6]/75 transition hover:border-[#D4A373] hover:text-[#F5EFE6] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-[#B87333]/35 bg-[#B87333]/12 px-3 py-1 text-[11px] font-medium text-[#E5B887]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#D4A373]" />
        {spot.metric}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#F5EFE6]/80">
        {spot.description}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#D4A373]/15 pt-3.5">
        {spot.specs.map((spec) => (
          <div key={spec.label} className="rounded-lg bg-[#0D0806]/55 px-2.5 py-2">
            <p className="text-[9px] tracking-[0.14em] uppercase text-[#F5EFE6]/50">
              {spec.label}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#F5EFE6]">{spec.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#D4A373]/15 pt-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => selectHotspot(prevSpot.id)}
            aria-label="Previous hotspot"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#0D0806]/60 text-[#F5EFE6]/80 hover:border-[#D4A373] cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => selectHotspot(nextSpot.id)}
            aria-label="Next hotspot"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4A373]/25 bg-[#0D0806]/60 text-[#F5EFE6]/80 hover:border-[#D4A373] cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <span className="ml-1 text-[10px] tracking-[0.14em] text-[#F5EFE6]/50">
            0{idx + 1} / 0{HOTSPOTS.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => selectHotspot(null)}
          className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#D4A373] hover:text-[#F5EFE6] cursor-pointer"
        >
          Resume View
        </button>
      </div>
    </aside>
  );
}

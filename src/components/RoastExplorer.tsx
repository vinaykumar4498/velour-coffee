import { Flame } from 'lucide-react';
import { ROAST_ANCHORS } from '../data/coffeeData';
import { useExperienceStore } from '../store/useExperienceStore';

function lerpNumber(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

export function RoastExplorer() {
  const roastLevel = useExperienceStore((s) => s.roastLevel);
  const setRoastLevel = useExperienceStore((s) => s.setRoastLevel);

  // Interpolate sensory telemetry cleanly between Light -> Medium -> Dark anchors
  const lower = roastLevel <= 0.5 ? ROAST_ANCHORS[0] : ROAST_ANCHORS[1];
  const upper = roastLevel <= 0.5 ? ROAST_ANCHORS[1] : ROAST_ANCHORS[2];
  const localT = roastLevel <= 0.5 ? roastLevel * 2 : (roastLevel - 0.5) * 2;
  const closest =
    roastLevel < 0.28 ? ROAST_ANCHORS[0] : roastLevel < 0.74 ? ROAST_ANCHORS[1] : ROAST_ANCHORS[2];

  const metrics = {
    acidity: lerpNumber(lower.metrics.acidity, upper.metrics.acidity, localT),
    body: lerpNumber(lower.metrics.body, upper.metrics.body, localT),
    sweetness: lerpNumber(lower.metrics.sweetness, upper.metrics.sweetness, localT),
    roast: lerpNumber(lower.metrics.roast, upper.metrics.roast, localT),
  };

  return (
    <div className="espresso-glass pointer-events-auto rounded-3xl p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#D4A373]">
          <Flame className="h-3.5 w-3.5" />
          <span>Interactive Roast Explorer</span>
        </div>
        <span className="rounded-full border border-[#D4A373]/30 bg-[#0D0806]/65 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.12em] text-[#F5EFE6]/80">
          {closest.drumTemp}
        </span>
      </div>

      <h3 className="font-editorial mt-3 text-3xl font-semibold text-[#F5EFE6]">
        {closest.label}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[#F5EFE6]/75">
        {closest.summary}
      </p>

      {/* Roast Curve Slider */}
      <div className="mt-5">
        <div className="flex items-center justify-between text-[10px] tracking-[0.16em] uppercase text-[#F5EFE6]/60 mb-2">
          <span>Light Nordic</span>
          <span>Medium City+</span>
          <span>Espresso Dark</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={roastLevel}
          onChange={(e) => setRoastLevel(parseFloat(e.target.value))}
          aria-label="Roast degree slider updating 3D bean color and glossiness"
          className="velour-slider w-full"
        />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {ROAST_ANCHORS.map((anchor) => {
            const active = closest.id === anchor.id;
            return (
              <button
                key={anchor.id}
                type="button"
                onClick={() => setRoastLevel(anchor.value)}
                className={`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#D4A373] bg-[#D4A373]/15 text-[#F5EFE6]'
                    : 'border-[#D4A373]/15 bg-[#0D0806]/50 text-[#F5EFE6]/60 hover:border-[#D4A373]/45 hover:text-[#F5EFE6]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: anchor.beanColor }}
                  />
                  <span className="text-[10px] font-semibold tracking-[0.08em] uppercase">
                    {anchor.id}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-[#D4A373]/85 truncate">
                  {anchor.sublabel}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tasting Notes */}
      <div className="mt-5 flex flex-wrap gap-1.5">
        {closest.notes.map((note) => (
          <span
            key={note}
            className="rounded-full border border-[#D4A373]/25 bg-[#1E120D]/80 px-3 py-1 text-[11px] text-[#F5EFE6]"
          >
            {note}
          </span>
        ))}
      </div>

      {/* Sensory Telemetry Bars */}
      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[#D4A373]/15 pt-4">
        {[
          { label: 'Acidity', value: metrics.acidity },
          { label: 'Body', value: metrics.body },
          { label: 'Sweetness', value: metrics.sweetness },
          { label: 'Roast Depth', value: metrics.roast },
        ].map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-[10px] tracking-[0.14em] uppercase text-[#F5EFE6]/65">
              <span>{item.label}</span>
              <span className="tabular-nums text-[#D4A373]">{item.value}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0D0806]/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B87333] to-[#D4A373] transition-all duration-200"
                style={{ width: `${item.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[#F5EFE6]/55">
        <span>Agtron: {closest.agtron}</span>
        <span>Dev Time: {closest.devTime}</span>
      </div>
    </div>
  );
}

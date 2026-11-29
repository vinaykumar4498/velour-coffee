import { Html } from '@react-three/drei';
import { HOTSPOTS } from '../data/coffeeData';
import { useExperienceStore } from '../store/useExperienceStore';

export function Hotspots3D() {
  const showHotspots = useExperienceStore((s) => s.showHotspots);
  const activeHotspot = useExperienceStore((s) => s.activeHotspot);
  const selectHotspot = useExperienceStore((s) => s.selectHotspot);

  if (!showHotspots) return null;

  return (
    <group name="interactive-hotspots">
      {HOTSPOTS.map((spot, idx) => {
        const isActive = activeHotspot === spot.id;
        return (
          <Html
            key={spot.id}
            position={spot.anchor}
            center
            zIndexRange={[30, 0]}
          >
            <div className="group relative flex items-center justify-center">
              <button
                type="button"
                aria-label={`Inspect ${spot.title}`}
                aria-pressed={isActive}
                onClick={(e) => {
                  e.stopPropagation();
                  selectHotspot(isActive ? null : spot.id);
                }}
                className={`relative flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A373] ${
                  isActive
                    ? 'scale-115 border-[#F5EFE6] bg-[#D4A373] text-[#0D0806] shadow-[0_0_24px_rgba(212,163,115,0.85)]'
                    : 'border-[#D4A373]/65 bg-[#120A07]/80 text-[#F5EFE6] backdrop-blur-md hover:scale-110 hover:border-[#F5EFE6] hover:bg-[#D4A373]/25'
                }`}
              >
                {!isActive && (
                  <span className="hotspot-ring pointer-events-none absolute inset-0 rounded-full border border-[#D4A373]/75" />
                )}
                <span className="text-[10px] font-semibold tracking-tight">
                  0{idx + 1}
                </span>
              </button>

              {/* Compact hover label */}
              <div
                className={`pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-[#D4A373]/30 bg-[#120A07]/90 px-2.5 py-1 text-[10px] tracking-[0.14em] uppercase text-[#F5EFE6] backdrop-blur-md transition-all duration-200 ${
                  isActive
                    ? 'opacity-100 translate-x-0 border-[#D4A373]/70'
                    : 'opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0'
                }`}
              >
                {spot.title}
              </div>
            </div>
          </Html>
        );
      })}
    </group>
  );
}

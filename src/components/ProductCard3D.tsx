import { useRef, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { BlendProduct, GrindOption } from '../types/coffee';
import { useExperienceStore } from '../store/useExperienceStore';

const GRIND_OPTIONS: GrindOption[] = ['Whole Bean', 'Espresso', 'Pour Over'];

interface ProductCard3DProps {
  product: BlendProduct;
}

export function ProductCard3D({ product }: ProductCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [selectedGrind, setSelectedGrind] = useState<GrindOption>('Whole Bean');
  const [addedFlash, setAddedFlash] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  const addToCart = useExperienceStore((s) => s.addToCart);
  const setCartOpen = useExperienceStore((s) => s.setCartOpen);
  const setRoastLevel = useExperienceStore((s) => s.setRoastLevel);
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const ry = (nx - 0.5) * 13;
    const rx = (0.5 - ny) * 11;
    setTilt({
      rx,
      ry,
      gx: nx * 100,
      gy: ny * 100,
      hovering: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  };

  const handleAdd = () => {
    addToCart(product.id, selectedGrind);
    setRoastLevel(product.roastValue);
    setAddedFlash(true);
    setTimeout(() => setAddedFlash(false), 1250);
  };

  return (
    <div
      style={{ perspective: '1100px' }}
      className="pointer-events-auto"
    >
      <article
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          transform: reducedMotion
            ? 'none'
            : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(${tilt.hovering ? '6px' : '0px'})`,
          transition: tilt.hovering
            ? 'transform 110ms ease-out, border-color 250ms ease'
            : 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1), border-color 250ms ease',
        }}
        className="espresso-glass relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 sm:p-6 hover:border-[#D4A373]/45"
      >
        {/* Dynamic specular glare tracking cursor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.hovering && !reducedMotion ? 0.36 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(245, 239, 230, 0.35), rgba(212, 163, 115, 0.14) 28%, transparent 65%)`,
          }}
        />

        <div>
          {/* Procedural Luxury Coffee Bag Foil Artwork */}
          <div className="relative mb-5 flex items-center justify-center rounded-2xl border border-[#D4A373]/15 bg-gradient-to-b from-[#170E0A] to-[#0B0605] py-5 px-4 overflow-hidden">
            <div
              className="pointer-events-none absolute -top-10 h-32 w-32 rounded-full blur-2xl opacity-35"
              style={{ backgroundColor: product.accentColor }}
            />
            <svg
              viewBox="0 0 180 210"
              className="relative h-44 w-auto drop-shadow-[0_18px_24px_rgba(0,0,0,0.85)]"
              aria-label={`${product.name} artisanal coffee bag`}
            >
              <defs>
                <linearGradient id={`foil-${product.id}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2B1C16" />
                  <stop offset="48%" stopColor={product.bagTone} />
                  <stop offset="100%" stopColor="#090504" />
                </linearGradient>
                <linearGradient id={`sheen-${product.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
                  <stop offset="35%" stopColor="rgba(255,255,255,0.02)" />
                  <stop offset="100%" stopColor="rgba(0,0,0,0.28)" />
                </linearGradient>
              </defs>

              {/* Bag body with side gusset silhouette */}
              <path
                d="M34 16 L146 16 L154 44 L151 188 Q151 196 142 196 L38 196 Q29 196 29 188 L26 44 Z"
                fill={`url(#foil-${product.id})`}
                stroke="rgba(212,163,115,0.28)"
                strokeWidth="1.2"
              />
              <path
                d="M34 16 L146 16 L154 44 L151 188 Q151 196 142 196 L38 196 Q29 196 29 188 L26 44 Z"
                fill={`url(#sheen-${product.id})`}
              />

              {/* Top crimped heat seal */}
              <rect x="33" y="16" width="114" height="12" rx="2" fill="#120A07" opacity="0.85" />
              <line x1="34" y1="22" x2="146" y2="22" stroke="#D4A373" strokeOpacity="0.35" strokeWidth="0.8" />

              {/* One-way CO2 degassing valve */}
              <circle cx="90" cy="48" r="5.2" fill="#0B0604" stroke={product.accentColor} strokeWidth="0.9" strokeOpacity="0.7" />
              <circle cx="90" cy="48" r="1.6" fill={product.accentColor} opacity="0.7" />

              {/* Embossed Editorial Front Label */}
              <rect
                x="44"
                y="68"
                width="92"
                height="108"
                rx="4"
                fill="#100907"
                stroke={product.accentColor}
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <rect
                x="48"
                y="72"
                width="84"
                height="100"
                rx="2"
                fill="none"
                stroke={product.accentColor}
                strokeOpacity="0.2"
                strokeWidth="0.6"
              />

              <text
                x="90"
                y="88"
                textAnchor="middle"
                fill={product.accentColor}
                fontSize="6.5"
                letterSpacing="2.2"
                fontFamily="sans-serif"
              >
                VÉLOUR ROASTERY
              </text>
              <line x1="60" y1="95" x2="120" y2="95" stroke={product.accentColor} strokeOpacity="0.35" strokeWidth="0.6" />

              <text
                x="90"
                y="116"
                textAnchor="middle"
                fill="#F5EFE6"
                fontSize="12"
                fontWeight="600"
                fontFamily="Georgia, serif"
              >
                {product.code}
              </text>
              <text
                x="90"
                y="132"
                textAnchor="middle"
                fill="#F5EFE6"
                fontSize="8.5"
                opacity="0.9"
                fontFamily="Georgia, serif"
              >
                {product.name.split(' ').slice(0, 2).join(' ')}
              </text>

              <rect x="60" y="144" width="60" height="12" rx="6" fill={product.accentColor} fillOpacity="0.16" />
              <text
                x="90"
                y="152.5"
                textAnchor="middle"
                fill={product.accentColor}
                fontSize="5.8"
                letterSpacing="1.2"
                fontFamily="sans-serif"
              >
                {product.roastLevel.toUpperCase()}
              </text>

              <text
                x="90"
                y="168"
                textAnchor="middle"
                fill="#F5EFE6"
                fillOpacity="0.55"
                fontSize="5.5"
                letterSpacing="1.4"
                fontFamily="sans-serif"
              >
                WHOLE LOT · {product.weight}
              </text>
            </svg>

            <span className="absolute top-3 left-3 rounded-full border border-[#D4A373]/25 bg-[#0D0806]/75 px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.18em] uppercase text-[#D4A373]">
              {product.code}
            </span>
            <span className="absolute top-3 right-3 text-[10px] tracking-[0.14em] uppercase text-[#F5EFE6]/60">
              {product.weight}
            </span>
          </div>

          {/* Origin & Product Title */}
          <p className="text-[10px] font-medium tracking-[0.18em] uppercase text-[#D4A373]">
            {product.origin}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <h3 className="font-editorial text-2xl font-semibold text-[#F5EFE6]">
              {product.name}
            </h3>
            <span className="text-base font-semibold text-[#D4A373] tabular-nums">
              ${product.price}
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#F5EFE6]/72">
            {product.description}
          </p>

          {/* Tasting Notes */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.notes.map((note) => (
              <span
                key={note}
                className="rounded-full border border-[#D4A373]/20 bg-[#0D0806]/55 px-2.5 py-0.5 text-[10px] text-[#F5EFE6]/85"
              >
                {note}
              </span>
            ))}
          </div>
        </div>

        {/* Grind Selector & Add to Bag */}
        <div className="mt-5 border-t border-[#D4A373]/15 pt-4">
          <div className="flex items-center justify-between text-[10px] tracking-[0.16em] uppercase text-[#F5EFE6]/55 mb-2">
            <span>Grind Calibration</span>
            <span>{product.elevation}</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {GRIND_OPTIONS.map((grind) => {
              const active = selectedGrind === grind;
              return (
                <button
                  key={grind}
                  type="button"
                  onClick={() => setSelectedGrind(grind)}
                  className={`rounded-lg border py-1.5 px-1 text-[10px] font-medium transition-all cursor-pointer ${
                    active
                      ? 'border-[#D4A373] bg-[#D4A373]/20 text-[#F5EFE6]'
                      : 'border-[#D4A373]/15 bg-[#0D0806]/55 text-[#F5EFE6]/60 hover:border-[#D4A373]/40'
                  }`}
                >
                  {grind}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleAdd}
              className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 px-4 text-xs font-semibold tracking-[0.14em] uppercase transition-all cursor-pointer ${
                addedFlash
                  ? 'bg-[#D4A373] text-[#0D0806]'
                  : 'border border-[#D4A373]/60 bg-[#D4A373]/15 text-[#F5EFE6] hover:bg-[#D4A373] hover:text-[#0D0806]'
              }`}
            >
              {addedFlash ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add to Bag · ${product.price}</span>
                </>
              )}
            </button>

            {addedFlash && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="rounded-full border border-[#D4A373]/40 bg-[#0D0806]/75 px-3 py-2.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#D4A373] hover:text-[#F5EFE6] cursor-pointer"
              >
                View
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

import { useEffect } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { SIGNATURE_BLENDS } from '../data/coffeeData';
import { useExperienceStore } from '../store/useExperienceStore';

const FREE_SHIPPING_THRESHOLD = 60;

export function CartDrawer() {
  const cart = useExperienceStore((s) => s.cart);
  const cartOpen = useExperienceStore((s) => s.cartOpen);
  const setCartOpen = useExperienceStore((s) => s.setCartOpen);
  const updateCartQty = useExperienceStore((s) => s.updateCartQty);
  const removeFromCart = useExperienceStore((s) => s.removeFromCart);
  const orderPlaced = useExperienceStore((s) => s.orderPlaced);
  const placeDemoOrder = useExperienceStore((s) => s.placeDemoOrder);
  const resetOrderPlaced = useExperienceStore((s) => s.resetOrderPlaced);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const detailedItems = cart
    .map((item) => {
      const product = SIGNATURE_BLENDS.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = detailedItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={() => setCartOpen(false)}
      />

      {/* Slide-out Panel */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#D4A373]/25 bg-[#120A07]/95 backdrop-blur-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D4A373]/15 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4.5 w-4.5 text-[#D4A373]" />
            <h2 className="font-editorial text-2xl font-semibold text-[#F5EFE6]">
              Roastery Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D4A373]/25 text-[#F5EFE6]/75 hover:border-[#D4A373] hover:text-[#F5EFE6] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Complimentary Roast Shipping Meter */}
        <div className="border-b border-[#D4A373]/12 bg-[#0D0806]/55 px-6 py-3.5">
          <div className="flex items-center justify-between text-[11px] text-[#F5EFE6]/80">
            <span>
              {remainingForFree === 0
                ? 'Complimentary express roast courier unlocked'
                : `Add $${remainingForFree} for complimentary express courier`}
            </span>
            <span className="font-semibold text-[#D4A373] tabular-nums">
              {Math.round(progressPct)}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1E120D]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#B87333] to-[#D4A373] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart Body */}
        <div className="velour-scroll flex-1 overflow-y-auto px-6 py-5">
          {orderPlaced ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-10">
              <CheckCircle2 className="h-12 w-12 text-[#D4A373]" />
              <h3 className="font-editorial mt-4 text-3xl font-semibold text-[#F5EFE6]">
                Roast Batch Reserved
              </h3>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#F5EFE6]/75">
                Your micro-lot allocation is scheduled for tomorrow morning&apos;s cast-iron drum roast and nitrogen-sealed dispatch.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetOrderPlaced();
                  setCartOpen(false);
                }}
                className="mt-6 rounded-full border border-[#D4A373] bg-[#D4A373]/15 px-6 py-2.5 text-xs font-semibold tracking-[0.16em] uppercase text-[#F5EFE6] hover:bg-[#D4A373] hover:text-[#0D0806] cursor-pointer"
              >
                Continue Exploring
              </button>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <p className="font-editorial text-2xl text-[#F5EFE6]/80">
                Your bag is currently empty
              </p>
              <p className="mt-2 max-w-xs text-xs text-[#F5EFE6]/55">
                Explore our single-origin micro-lots and select a calibrated grind profile to begin.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {detailedItems.map(({ product, grind, quantity }) => (
                <li
                  key={`${product.id}-${grind}`}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-[#D4A373]/15 bg-[#1B100C]/80 p-4"
                >
                  <div className="flex gap-3.5">
                    <div
                      className="flex h-14 w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-[#D4A373]/30 text-[9px] font-semibold tracking-wider text-[#D4A373]"
                      style={{ backgroundColor: product.bagTone }}
                    >
                      <span>{product.code.replace('LOT ', '#')}</span>
                    </div>
                    <div>
                      <p className="text-[10px] tracking-[0.16em] uppercase text-[#D4A373]">
                        {product.origin}
                      </p>
                      <h4 className="font-editorial text-lg font-semibold text-[#F5EFE6]">
                        {product.name}
                      </h4>
                      <p className="mt-0.5 text-[11px] text-[#F5EFE6]/65">
                        {grind} · {product.weight}
                      </p>

                      <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#D4A373]/25 bg-[#0D0806]/70 px-2 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, grind, -1)}
                          aria-label={`Decrease ${product.name} quantity`}
                          className="p-1 text-[#F5EFE6]/75 hover:text-[#D4A373] cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center text-xs font-semibold tabular-nums text-[#F5EFE6]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, grind, 1)}
                          aria-label={`Increase ${product.name} quantity`}
                          className="p-1 text-[#F5EFE6]/75 hover:text-[#D4A373] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between self-stretch">
                    <span className="text-sm font-semibold tabular-nums text-[#F5EFE6]">
                      ${product.price * quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id, grind)}
                      aria-label={`Remove ${product.name} from bag`}
                      className="text-[#F5EFE6]/45 transition hover:text-[#D4A373] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Checkout */}
        {detailedItems.length > 0 && !orderPlaced && (
          <div className="border-t border-[#D4A373]/18 bg-[#0D0806]/90 px-6 py-5">
            <div className="flex items-center justify-between text-xs text-[#F5EFE6]/70">
              <span>Courier Shipping</span>
              <span>{remainingForFree === 0 ? 'Complimentary' : '$7'}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xs font-medium tracking-[0.16em] uppercase text-[#F5EFE6]/85">
                Subtotal
              </span>
              <span className="font-editorial text-3xl font-semibold tabular-nums text-[#D4A373]">
                ${subtotal + (remainingForFree === 0 ? 0 : 7)}
              </span>
            </div>

            <button
              type="button"
              onClick={placeDemoOrder}
              className="mt-4 w-full rounded-full bg-gradient-to-r from-[#B87333] via-[#D4A373] to-[#C68B53] py-3.5 text-xs font-bold tracking-[0.18em] uppercase text-[#0D0806] shadow-[0_12px_30px_rgba(212,163,115,0.28)] transition hover:brightness-110 cursor-pointer"
            >
              Reserve Roast Allocation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { Compass, Orbit, ShoppingBag } from 'lucide-react';
import { useExperienceStore } from '../store/useExperienceStore';

interface TopNavProps {
  onNavigateSection: (sectionId: string, progress: number) => void;
}

const NAV_LINKS = [
  { label: 'Story', id: 'story', progress: 0.0 },
  { label: 'Origins', id: 'origins', progress: 0.4 },
  { label: 'Brew Guide', id: 'brew-guide', progress: 0.68 },
  { label: 'Shop', id: 'shop', progress: 0.94 },
];

export function TopNav({ onNavigateSection }: TopNavProps) {
  const mode = useExperienceStore((s) => s.mode);
  const setMode = useExperienceStore((s) => s.setMode);
  const cart = useExperienceStore((s) => s.cart);
  const setCartOpen = useExperienceStore((s) => s.setCartOpen);
  const scrollProgressUi = useExperienceStore((s) => s.scrollProgressUi);

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const isScrolled = scrollProgressUi > 0.03;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
        isScrolled || mode === 'inspect'
          ? 'bg-[#0D0806]/72 backdrop-blur-xl border-b border-[#D4A373]/12'
          : 'bg-gradient-to-b from-[#0D0806]/85 via-[#0D0806]/35 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-8">
        {/* Brand Mark */}
        <a
          href="#story"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('story', 0);
          }}
          className="group flex items-center gap-3 focus:outline-none"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#D4A373]/35 bg-[#1E120D]/80 transition-colors group-hover:border-[#D4A373]">
            <svg
              viewBox="0 0 32 32"
              className="h-5 w-5 text-[#D4A373]"
              fill="none"
              aria-hidden="true"
            >
              <ellipse
                cx="16"
                cy="16"
                rx="8.5"
                ry="11.5"
                transform="rotate(-24 16 16)"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="M12.2 6.8C15.8 11.5 16.2 20.5 19.8 25.2"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-editorial text-xl font-semibold tracking-[0.18em] text-[#F5EFE6]">
              VÉLOUR
            </span>
            <span className="text-[9px] font-medium tracking-[0.34em] uppercase text-[#D4A373]/85">
              Roastery
            </span>
          </div>
        </a>

        {/* Desktop Chapter Links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary chapters">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection(link.id, link.progress);
              }}
              className="relative py-1 text-xs font-medium tracking-[0.2em] uppercase text-[#F5EFE6]/75 transition-colors hover:text-[#D4A373]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Actions: Free Inspect Quick Toggle & Cart Badge */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMode(mode === 'scroll' ? 'inspect' : 'scroll')}
            aria-pressed={mode === 'inspect'}
            className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] font-medium tracking-[0.14em] uppercase transition-all cursor-pointer ${
              mode === 'inspect'
                ? 'border-[#D4A373] bg-[#D4A373]/18 text-[#F5EFE6] shadow-[0_0_24px_rgba(212,163,115,0.28)]'
                : 'border-[#D4A373]/30 bg-[#1E120D]/65 text-[#F5EFE6]/85 hover:border-[#D4A373]/70 hover:text-[#F5EFE6]'
            }`}
          >
            {mode === 'inspect' ? (
              <>
                <Compass className="h-3.5 w-3.5 text-[#D4A373]" />
                <span className="hidden sm:inline">Scroll Journey</span>
                <span className="sm:hidden">Story</span>
              </>
            ) : (
              <>
                <Orbit className="h-3.5 w-3.5 text-[#D4A373]" />
                <span>Free Inspect</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag with ${totalItems} items`}
            className="relative flex items-center gap-2 rounded-full border border-[#D4A373]/30 bg-[#1E120D]/70 px-3.5 py-2 text-xs font-medium text-[#F5EFE6] transition-all hover:border-[#D4A373] hover:bg-[#2A1912] cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#D4A373]" />
            <span className="hidden sm:inline tracking-[0.12em] uppercase text-[11px]">Bag</span>
            <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#D4A373] px-1 text-[10px] font-bold text-[#0D0806]">
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

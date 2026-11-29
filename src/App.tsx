import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowDown, ArrowRight, Flame, Orbit, Sparkles, Thermometer } from 'lucide-react';
import { CoffeeCanvas } from './three/CoffeeCanvas';
import { TopNav } from './components/TopNav';
import { CameraZoomHud } from './components/CameraZoomHud';
import { HotspotDetailCard } from './components/HotspotDetailCard';
import { RoastExplorer } from './components/RoastExplorer';
import { ProductCard3D } from './components/ProductCard3D';
import { CartDrawer } from './components/CartDrawer';
import { BREW_METHODS, CHAPTERS, SIGNATURE_BLENDS } from './data/coffeeData';
import { sceneTelemetryRef, useExperienceStore } from './store/useExperienceStore';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const mode = useExperienceStore((s) => s.mode);
  const setMode = useExperienceStore((s) => s.setMode);
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const scrollProgressUi = useExperienceStore((s) => s.scrollProgressUi);
  const liveFocalMm = useExperienceStore((s) => s.liveFocalMm);
  const activeBrewMethod = useExperienceStore((s) => s.activeBrewMethod);
  const setActiveBrewMethod = useExperienceStore((s) => s.setActiveBrewMethod);
  const requestScrollToProgress = useExperienceStore((s) => s.requestScrollToProgress);
  const scrollRequest = useExperienceStore((s) => s.scrollRequest);
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);
  const setReducedMotion = useExperienceStore((s) => s.setReducedMotion);

  // Respect prefers-reduced-motion accessibility preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [setReducedMotion]);

  // Initialize Lenis silky inertia scroll + GSAP ScrollTrigger camera telemetry
  useEffect(() => {
    const lenis = new Lenis({
      duration: reducedMotion ? 0.01 : 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !reducedMotion,
      touchMultiplier: 1.15,
    });
    lenisRef.current = lenis;

    const updateProgressFromWindow = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      sceneTelemetryRef.scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    lenis.on('scroll', () => {
      ScrollTrigger.update();
      updateProgressFromWindow();
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          sceneTelemetryRef.scrollProgress = self.progress;
        },
      });

      if (!reducedMotion) {
        gsap.from('.hero-kinetic', {
          y: 26,
          opacity: 0,
          duration: 1.05,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }
    }, containerRef);

    updateProgressFromWindow();

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Lock page scroll seamlessly in Free Inspect mode so OrbitControls wheel never fights scroll
  useEffect(() => {
    const lenis = lenisRef.current;
    if (mode === 'inspect') {
      lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      lenis?.start();
      ScrollTrigger.refresh();
    }

    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [mode]);

  // Escape key exits Free Inspect mode back to Scroll Journey if no hotspot modal is open
  useEffect(() => {
    if (mode !== 'inspect') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !useExperienceStore.getState().activeHotspot) {
        setMode('scroll');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, setMode]);

  // Execute smooth scroll jumps from HUD Chapter Pills, Top Nav, and Hero CTAs
  useEffect(() => {
    if (!scrollRequest) return;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const targetY = scrollRequest.progress * maxScroll;

    if (lenisRef.current) {
      lenisRef.current.start();
      lenisRef.current.scrollTo(targetY, {
        immediate: reducedMotion,
        duration: reducedMotion ? 0 : 1.35,
      });
    } else {
      window.scrollTo({ top: targetY, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [scrollRequest, reducedMotion]);

  const handleNavigateSection = (sectionId: string, progress: number) => {
    if (sectionId === 'shop') {
      const el = document.getElementById('shop');
      if (el && lenisRef.current) {
        setMode('scroll');
        lenisRef.current.start();
        lenisRef.current.scrollTo(el, {
          offset: -40,
          immediate: reducedMotion,
          duration: reducedMotion ? 0 : 1.35,
        });
        return;
      }
    }
    requestScrollToProgress(progress);
  };

  const currentChapterMeta =
    CHAPTERS.find((c) => c.id === activeChapter) ?? CHAPTERS[0];
  const currentBrewSpec =
    BREW_METHODS.find((m) => m.id === activeBrewMethod) ?? BREW_METHODS[0];

  return (
    <div
      ref={containerRef}
      id="scroll-journey-root"
      className="relative min-h-screen bg-[#0D0806] text-[#F5EFE6]"
    >
      {/* Fixed Interactive 3D WebGL Stage */}
      <CoffeeCanvas />

      {/* Subtle atmospheric film grain */}
      <div
        aria-hidden="true"
        className="velour-grain pointer-events-none fixed inset-0 z-5 opacity-45"
      />

      {/* Minimal Top Navigation */}
      <TopNav onNavigateSection={handleNavigateSection} />

      {/* Editorial Scroll Journey Overlay (passes clicks through empty canvas regions) */}
      <main
        className={`relative z-10 pointer-events-none transition-opacity duration-500 ${
          mode === 'inspect' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* CHAPTER 1 (0–25%): WIDE HERO */}
        <section
          id="story"
          className="relative mx-auto flex min-h-[115vh] max-w-7xl flex-col justify-between px-4 pt-28 pb-24 sm:px-8"
        >
          <div className="max-w-xl pt-6 sm:pt-12">
            <div className="hero-kinetic pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-[#D4A373]/30 bg-[#1E120D]/70 px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.24em] uppercase text-[#D4A373] backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              <span>Single-Estate Cast-Iron Micro-Lots</span>
            </div>

            <h1 className="hero-kinetic font-editorial mt-6 text-5xl font-semibold leading-[0.95] tracking-tight text-[#F5EFE6] sm:text-7xl lg:text-[5.25rem]">
              Sculpted by Fire.
              <span className="block italic font-normal text-[#D4A373]">
                Suspended in Crema.
              </span>
            </h1>

            <p className="hero-kinetic mt-5 max-w-md text-sm leading-relaxed text-[#F5EFE6]/78 sm:text-base">
              An architectural study in slow-drum roasting and 9-bar extraction. Scroll to glide from roasted seed anatomy down into golden tiger-striped crema—or take manual camera orbit at any depth.
            </p>

            <div className="hero-kinetic pointer-events-auto mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => requestScrollToProgress(0.4)}
                className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#B87333] via-[#D4A373] to-[#C68B53] px-6 py-3.5 text-xs font-bold tracking-[0.18em] uppercase text-[#0D0806] shadow-[0_14px_32px_rgba(212,163,115,0.28)] transition hover:brightness-110 cursor-pointer"
              >
                <span>Explore the Roast</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => setMode('inspect')}
                className="inline-flex items-center gap-2 rounded-full border border-[#D4A373]/40 bg-[#1E120D]/65 px-5 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-[#F5EFE6] backdrop-blur-md transition hover:border-[#D4A373] hover:bg-[#2A1912] cursor-pointer"
              >
                <Orbit className="h-3.5 w-3.5 text-[#D4A373]" />
                <span>Take Camera Control</span>
              </button>
            </div>
          </div>

          {/* Telemetry & Scroll Indicator */}
          <div className="hero-kinetic flex items-end justify-between gap-4 pb-12 sm:pb-16">
            <div className="espresso-glass pointer-events-auto inline-flex items-center gap-4 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[#D4A373]">
                <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                <span>Scroll Journey</span>
              </div>
              <span className="h-4 w-px bg-[#D4A373]/25" />
              <div className="text-[11px] tabular-nums tracking-[0.14em] uppercase text-[#F5EFE6]/85">
                {String(Math.round(scrollProgressUi * 100)).padStart(2, '0')}% · {liveFocalMm}mm
              </div>
            </div>

            <div className="hidden md:block text-right">
              <p className="text-[10px] tracking-[0.22em] uppercase text-[#D4A373]">
                Chapter 01 · {currentChapterMeta.shortTitle}
              </p>
              <p className="mt-1 text-xs text-[#F5EFE6]/65">
                Click glowing 01–04 beacons on the 3D specimen to inspect telemetry
              </p>
            </div>
          </div>
        </section>

        {/* CHAPTER 2 (25–55%): MACRO ZOOM — THE ROAST & ORIGIN EXPLORER */}
        <section
          id="origins"
          className="relative mx-auto flex min-h-[135vh] max-w-7xl items-center px-4 py-24 sm:px-8"
        >
          <div className="w-full lg:ml-auto lg:w-[460px]">
            <div className="mb-4 px-1">
              <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#D4A373]">
                Chapter 02 · Macro Zoom 25–55%
              </p>
              <h2 className="font-editorial mt-2 text-4xl font-semibold leading-tight text-[#F5EFE6] sm:text-5xl">
                Cellular Maillard
                <span className="block italic font-normal text-[#D4A373]">
                  &amp; Seam Chemistry
                </span>
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[#F5EFE6]/75 sm:text-sm">
                Adjust the drum roast degree below to inspect how caramelization transforms bean albedo, lipid micro-gloss, and crema richness in real time on the 3D specimen.
              </p>
            </div>

            <RoastExplorer />
          </div>
        </section>

        {/* CHAPTER 3 (55–80%): EXTREME CLOSE-UP — EXTRACTION & CREMA */}
        <section
          id="brew-guide"
          className="relative mx-auto flex min-h-[130vh] max-w-7xl items-center px-4 py-24 sm:px-8"
        >
          <div className="w-full lg:w-[445px]">
            <div className="mb-4 px-1">
              <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#D4A373]">
                Chapter 03 · Extraction Close-Up 55–80%
              </p>
              <h2 className="font-editorial mt-2 text-4xl font-semibold leading-tight text-[#F5EFE6] sm:text-5xl">
                9-Bar Emulsion
                <span className="block italic font-normal text-[#D4A373]">
                  Over Basalt Lip
                </span>
              </h2>
            </div>

            <div className="espresso-glass pointer-events-auto rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#D4A373]">
                  <Thermometer className="h-3.5 w-3.5" />
                  <span>Precision Brew Calibration</span>
                </div>
                <span className="text-[10px] tracking-[0.14em] uppercase text-[#F5EFE6]/60">
                  {currentBrewSpec.tds}
                </span>
              </div>

              {/* Brew method selector pills */}
              <div className="mt-4 grid grid-cols-3 gap-1.5">
                {BREW_METHODS.map((method) => {
                  const active = method.id === activeBrewMethod;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setActiveBrewMethod(method.id)}
                      className={`rounded-xl border px-2.5 py-2 text-[10px] font-semibold tracking-[0.1em] uppercase transition-all cursor-pointer ${
                        active
                          ? 'border-[#D4A373] bg-[#D4A373]/20 text-[#F5EFE6]'
                          : 'border-[#D4A373]/15 bg-[#0D0806]/55 text-[#F5EFE6]/60 hover:border-[#D4A373]/45 hover:text-[#F5EFE6]'
                      }`}
                    >
                      {method.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>

              <h3 className="font-editorial mt-5 text-3xl font-semibold text-[#F5EFE6]">
                {currentBrewSpec.name}
              </h3>
              <p className="text-xs text-[#D4A373]">{currentBrewSpec.tagline}</p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Dry Dose', value: currentBrewSpec.dose },
                  { label: 'Target Yield', value: currentBrewSpec.yield },
                  { label: 'Water Temp', value: currentBrewSpec.temperature },
                  { label: 'Extraction Time', value: currentBrewSpec.duration },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[#D4A373]/15 bg-[#0D0806]/60 px-3.5 py-2.5"
                  >
                    <p className="text-[9px] tracking-[0.16em] uppercase text-[#F5EFE6]/55">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#F5EFE6]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-[#B87333]/25 bg-[#B87333]/10 p-3.5">
                <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#D4A373]">
                  {currentBrewSpec.pressureOrRatio}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#F5EFE6]/82">
                  {currentBrewSpec.ritualNote}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 4 (80–100%): PULL-BACK SHOWCASE & SIGNATURE BLENDS GRID */}
        <section
          id="shop"
          className="relative mx-auto max-w-7xl px-4 pt-36 pb-40 sm:px-8 sm:pt-48 sm:pb-36"
        >
          {/* Editorial Header beside pulled-back 3D ritual view */}
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.24em] uppercase text-[#D4A373]">
              <Flame className="h-3.5 w-3.5" />
              <span>Chapter 04 · Seasonal Micro-Lot Releases</span>
            </div>
            <h2 className="font-editorial mt-3 text-4xl font-semibold leading-tight text-[#F5EFE6] sm:text-6xl">
              Signature Blends
              <span className="block italic font-normal text-[#D4A373]">
                Roasted to Order
              </span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#F5EFE6]/78">
              Each nitrogen-flushed foil lot is roasted in 12kg cast-iron drums every Tuesday and Friday. Select your extraction calibration below.
            </p>
          </div>

          {/* 3D Tilt Product Cards Grid */}
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {SIGNATURE_BLENDS.map((blend) => (
              <ProductCard3D key={blend.id} product={blend} />
            ))}
          </div>

          {/* Editorial Footer */}
          <footer className="pointer-events-auto mt-20 flex flex-col items-start justify-between gap-6 border-t border-[#D4A373]/18 pt-8 sm:flex-row sm:items-center">
            <div>
              <p className="font-editorial text-2xl font-semibold tracking-[0.14em] text-[#F5EFE6]">
                VÉLOUR ROASTERY
              </p>
              <p className="mt-1 text-xs text-[#F5EFE6]/55">
                Small-Batch Cast-Iron Drum Roasters · Direct-Trade High-Altitude Lots
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => requestScrollToProgress(0)}
                className="rounded-full border border-[#D4A373]/30 bg-[#1E120D]/70 px-4 py-2 text-[11px] font-medium tracking-[0.16em] uppercase text-[#D4A373] transition hover:border-[#D4A373] hover:text-[#F5EFE6] cursor-pointer"
              >
                Return to Top
              </button>
              <button
                type="button"
                onClick={() => setMode('inspect')}
                className="rounded-full border border-[#D4A373]/30 bg-[#1E120D]/70 px-4 py-2 text-[11px] font-medium tracking-[0.16em] uppercase text-[#F5EFE6]/80 transition hover:border-[#D4A373] hover:text-[#F5EFE6] cursor-pointer"
              >
                Inspect 3D Vessel
              </button>
            </div>
          </footer>
        </section>
      </main>

      {/* Active 3D Hotspot Frosted Glass Detail Card */}
      <HotspotDetailCard />

      {/* Dual-Mode Camera & Precision Zoom Control HUD */}
      <CameraZoomHud />

      {/* Slide-out Shopping Bag Drawer */}
      <CartDrawer />
    </div>
  );
}

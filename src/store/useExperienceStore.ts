import { create } from 'zustand';
import type {
  BrewMethodId,
  CameraMode,
  CartItem,
  ChapterId,
  GrindOption,
  HotspotId,
} from '../types/coffee';

export interface SceneTelemetry {
  scrollProgress: number;
  currentFov: number;
  effectiveFocalMm: number;
  effectiveZoom: number;
  pointerX: number;
  pointerY: number;
}

export const sceneTelemetryRef: SceneTelemetry = {
  scrollProgress: 0,
  currentFov: 44,
  effectiveFocalMm: 28,
  effectiveZoom: 1.0,
  pointerX: 0,
  pointerY: 0,
};

interface ExperienceState {
  mode: CameraMode;
  activeChapter: ChapterId;
  zoomFactor: number;
  liveFocalMm: number;
  liveZoomReadout: number;
  scrollProgressUi: number;
  activeHotspot: HotspotId | null;
  showHotspots: boolean;
  roastLevel: number;
  activeBrewMethod: BrewMethodId;
  cart: CartItem[];
  cartOpen: boolean;
  orderPlaced: boolean;
  reducedMotion: boolean;
  resetNonce: number;
  scrollRequest: { progress: number; nonce: number } | null;
  inspectChapterRequest: { chapterId: ChapterId; nonce: number } | null;

  setMode: (mode: CameraMode) => void;
  setActiveChapter: (chapter: ChapterId) => void;
  setZoomFactor: (zoom: number) => void;
  adjustZoom: (delta: number) => void;
  setLiveTelemetryUi: (focalMm: number, zoomReadout: number, scrollProgress: number) => void;
  selectHotspot: (id: HotspotId | null) => void;
  toggleHotspots: () => void;
  setRoastLevel: (val: number) => void;
  setActiveBrewMethod: (method: BrewMethodId) => void;
  requestScrollToProgress: (progress: number) => void;
  jumpToChapter: (chapterId: ChapterId) => void;
  resetView: () => void;
  setReducedMotion: (reduced: boolean) => void;

  addToCart: (productId: string, grind: GrindOption) => void;
  updateCartQty: (productId: string, grind: GrindOption, delta: number) => void;
  removeFromCart: (productId: string, grind: GrindOption) => void;
  setCartOpen: (open: boolean) => void;
  placeDemoOrder: () => void;
  resetOrderPlaced: () => void;
}

const clampZoom = (z: number) => Math.min(3.5, Math.max(1.0, Number(z.toFixed(2))));

export const useExperienceStore = create<ExperienceState>((set, get) => ({
  mode: 'scroll',
  activeChapter: 'overview',
  zoomFactor: 1.0,
  liveFocalMm: 28,
  liveZoomReadout: 1.0,
  scrollProgressUi: 0,
  activeHotspot: null,
  showHotspots: true,
  roastLevel: 0.62,
  activeBrewMethod: 'espresso',
  cart: [
    { productId: 'nocturne-velvet', grind: 'Espresso', quantity: 1 },
  ],
  cartOpen: false,
  orderPlaced: false,
  reducedMotion: false,
  resetNonce: 0,
  scrollRequest: null,
  inspectChapterRequest: null,

  setMode: (mode) =>
    set(() => ({
      mode,
      activeHotspot: null,
    })),

  setActiveChapter: (activeChapter) =>
    set((state) => (state.activeChapter === activeChapter ? state : { activeChapter })),

  setZoomFactor: (zoom) =>
    set(() => ({
      zoomFactor: clampZoom(zoom),
    })),

  adjustZoom: (delta) =>
    set((state) => ({
      zoomFactor: clampZoom(state.zoomFactor + delta),
    })),

  setLiveTelemetryUi: (liveFocalMm, liveZoomReadout, scrollProgressUi) =>
    set((state) => {
      if (
        Math.abs(state.liveFocalMm - liveFocalMm) < 1 &&
        Math.abs(state.liveZoomReadout - liveZoomReadout) < 0.05 &&
        Math.abs(state.scrollProgressUi - scrollProgressUi) < 0.005
      ) {
        return state;
      }
      return { liveFocalMm, liveZoomReadout, scrollProgressUi };
    }),

  selectHotspot: (id) =>
    set(() => ({
      activeHotspot: id,
    })),

  toggleHotspots: () =>
    set((state) => ({
      showHotspots: !state.showHotspots,
      activeHotspot: !state.showHotspots ? state.activeHotspot : null,
    })),

  setRoastLevel: (roastLevel) =>
    set(() => ({
      roastLevel: Math.min(1, Math.max(0, roastLevel)),
    })),

  setActiveBrewMethod: (activeBrewMethod) => set(() => ({ activeBrewMethod })),

  requestScrollToProgress: (progress) =>
    set((state) => ({
      mode: 'scroll',
      activeHotspot: null,
      scrollRequest: {
        progress: Math.min(1, Math.max(0, progress)),
        nonce: (state.scrollRequest?.nonce ?? 0) + 1,
      },
    })),

  jumpToChapter: (chapterId) => {
    const { mode } = get();
    const targetMap: Record<ChapterId, number> = {
      overview: 0.0,
      beans: 0.4,
      crema: 0.68,
      cup: 0.94,
    };

    if (mode === 'inspect') {
      set((state) => ({
        activeChapter: chapterId,
        activeHotspot: null,
        inspectChapterRequest: {
          chapterId,
          nonce: (state.inspectChapterRequest?.nonce ?? 0) + 1,
        },
      }));
    } else {
      set((state) => ({
        activeChapter: chapterId,
        activeHotspot: null,
        scrollRequest: {
          progress: targetMap[chapterId],
          nonce: (state.scrollRequest?.nonce ?? 0) + 1,
        },
      }));
    }
  },

  resetView: () =>
    set((state) => ({
      zoomFactor: 1.0,
      activeHotspot: null,
      resetNonce: state.resetNonce + 1,
      inspectChapterRequest:
        state.mode === 'inspect'
          ? {
              chapterId: 'overview',
              nonce: (state.inspectChapterRequest?.nonce ?? 0) + 1,
            }
          : state.inspectChapterRequest,
    })),

  setReducedMotion: (reducedMotion) => set(() => ({ reducedMotion })),

  addToCart: (productId, grind) =>
    set((state) => {
      const existing = state.cart.find(
        (item) => item.productId === productId && item.grind === grind,
      );
      if (existing) {
        return {
          orderPlaced: false,
          cart: state.cart.map((item) =>
            item.productId === productId && item.grind === grind
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          ),
        };
      }
      return {
        orderPlaced: false,
        cart: [...state.cart, { productId, grind, quantity: 1 }],
      };
    }),

  updateCartQty: (productId, grind, delta) =>
    set((state) => ({
      cart: state.cart
        .map((item) =>
          item.productId === productId && item.grind === grind
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    })),

  removeFromCart: (productId, grind) =>
    set((state) => ({
      cart: state.cart.filter(
        (item) => !(item.productId === productId && item.grind === grind),
      ),
    })),

  setCartOpen: (cartOpen) => set(() => ({ cartOpen })),

  placeDemoOrder: () =>
    set(() => ({
      orderPlaced: true,
      cart: [],
    })),

  resetOrderPlaced: () => set(() => ({ orderPlaced: false })),
}));

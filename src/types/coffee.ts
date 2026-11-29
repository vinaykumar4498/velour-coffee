export type CameraMode = 'scroll' | 'inspect';

export type ChapterId = 'overview' | 'beans' | 'crema' | 'cup';

export type HotspotId = 'origin' | 'roast' | 'crema' | 'vessel';

export type GrindOption = 'Whole Bean' | 'Espresso' | 'Pour Over';

export type BrewMethodId = 'espresso' | 'v60' | 'siphon';

export interface ChapterConfig {
  id: ChapterId;
  label: string;
  shortTitle: string;
  subtitle: string;
  range: [number, number];
  targetProgress: number;
  inspectPosition: [number, number, number];
  inspectTarget: [number, number, number];
  inspectFov: number;
  focalLabel: string;
}

export interface HotspotConfig {
  id: HotspotId;
  title: string;
  eyebrow: string;
  metric: string;
  description: string;
  specs: Array<{ label: string; value: string }>;
  anchor: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  cameraFov: number;
}

export interface RoastAnchor {
  id: 'light' | 'medium' | 'dark';
  label: string;
  sublabel: string;
  value: number;
  agtron: string;
  drumTemp: string;
  devTime: string;
  notes: string[];
  summary: string;
  beanColor: string;
  roughness: number;
  clearcoat: number;
  cremaTint: string;
  metrics: {
    acidity: number;
    body: number;
    sweetness: number;
    roast: number;
  };
}

export interface BlendProduct {
  id: string;
  code: string;
  name: string;
  origin: string;
  elevation: string;
  process: string;
  varietal: string;
  roastLevel: 'Light-Medium' | 'Medium' | 'Medium-Dark' | 'Espresso Dark';
  roastValue: number;
  price: number;
  weight: string;
  notes: string[];
  description: string;
  accentColor: string;
  bagTone: string;
}

export interface CartItem {
  productId: string;
  grind: GrindOption;
  quantity: number;
}

export interface BrewMethodSpec {
  id: BrewMethodId;
  name: string;
  tagline: string;
  dose: string;
  yield: string;
  temperature: string;
  duration: string;
  pressureOrRatio: string;
  tds: string;
  ritualNote: string;
}

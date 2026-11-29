import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface StonewareTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface CoffeeBeanTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

let cachedStoneware: StonewareTextureSet | null = null;
let cachedBean: CoffeeBeanTextureSet | null = null;
let cachedSteam: THREE.CanvasTexture | null = null;
let cachedHalo: THREE.CanvasTexture | null = null;

export function getStonewareTextures(): StonewareTextureSet {
  if (cachedStoneware) return cachedStoneware;

  const size = 512;
  const rand = mulberry32(4109);

  // Diffuse basalt stoneware glaze with fine mineral grog flecks
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d')!;

  dCtx.fillStyle = '#171210';
  dCtx.fillRect(0, 0, size, size);

  // Subtle horizontal wheel-thrown glaze bands
  for (let y = 0; y < size; y += 2) {
    const band = Math.sin(y * 0.14) * 4 + (rand() - 0.5) * 6;
    const v = Math.max(12, Math.min(34, Math.round(21 + band)));
    dCtx.fillStyle = `rgba(${v + 3}, ${v}, ${v - 2}, 0.25)`;
    dCtx.fillRect(0, y, size, 2);
  }

  // Fine mineral stoneware speckles
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.5 + rand() * 1.4;
    const warm = rand() > 0.72;
    dCtx.fillStyle = warm
      ? `rgba(110, 79, 58, ${0.08 + rand() * 0.14})`
      : `rgba(8, 5, 4, ${0.22 + rand() * 0.35})`;
    dCtx.beginPath();
    dCtx.arc(x, y, r, 0, Math.PI * 2);
    dCtx.fill();
  }

  // Roughness & bump maps for matte ceramic tactile texture
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const ridge = Math.sin(y * 0.22) * 14 + (rand() - 0.5) * 10;
    const rv = Math.max(145, Math.min(225, Math.round(182 + ridge * 0.8)));
    const bv = Math.max(96, Math.min(165, Math.round(128 + ridge)));
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, size, 2);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 2);
  }

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.3;
    const dark = rand() > 0.45;
    const bv = dark ? 95 : 155;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();

    const rv = dark ? 215 : 152;
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 1);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);

  cachedStoneware = { map, roughnessMap, bumpMap };
  return cachedStoneware;
}

export function getCoffeeBeanTextures(): CoffeeBeanTextureSet {
  if (cachedBean) return cachedBean;

  const size = 512;
  const rand = mulberry32(9201);

  // Neutral-warm base albedo multiplied by runtime roast color
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d')!;
  dCtx.fillStyle = '#e7d9cc';
  dCtx.fillRect(0, 0, size, size);

  // Organic roast mottling patches
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 6 + rand() * 26;
    const ry = 4 + rand() * 18;
    const shade = 195 + Math.round((rand() - 0.5) * 44);
    dCtx.fillStyle = `rgba(${shade}, ${Math.round(shade * 0.9)}, ${Math.round(shade * 0.8)}, 0.14)`;
    dCtx.beginPath();
    dCtx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    dCtx.fill();
  }

  // Cellular micro-texture for bump & roughness
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#828282';
  bCtx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#bcbcbc';
  rCtx.fillRect(0, 0, size, size);

  // Fine bean cellular pores & roasted fissures
  for (let i = 0; i < 5500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.9;
    const pit = rand() > 0.38;
    const bv = pit ? 86 : 164;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();

    const rv = pit ? 230 : 148;
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Subtle longitudinal striation lines
  bCtx.strokeStyle = 'rgba(105, 105, 105, 0.22)';
  bCtx.lineWidth = 1;
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.quadraticCurveTo(x + (rand() - 0.5) * 18, y + 25, x + (rand() - 0.5) * 12, y + 54);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  cachedBean = { map, bumpMap, roughnessMap };
  return cachedBean;
}

export function getSteamWispTexture(): THREE.CanvasTexture {
  if (cachedSteam) return cachedSteam;

  const size = 256;
  const rand = mulberry32(3017);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Soft overlapping vapor lobes centered inside safe boundary
  for (let i = 0; i < 22; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = rand() * 34;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist * 1.15;
    const radius = 38 + rand() * 52;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    const alpha = 0.06 + rand() * 0.08;
    grad.addColorStop(0, `rgba(245, 232, 214, ${alpha})`);
    grad.addColorStop(0.55, `rgba(225, 198, 168, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(225, 198, 168, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft radial edge falloff mask so borders never clip
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.48);
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.6, 'rgba(255,255,255,0.65)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedSteam = texture;
  return texture;
}

export function getHaloGlowTexture(): THREE.CanvasTexture {
  if (cachedHalo) return cachedHalo;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(212, 163, 115, 0.75)');
  grad.addColorStop(0.32, 'rgba(184, 115, 51, 0.34)');
  grad.addColorStop(0.7, 'rgba(60, 30, 16, 0.08)');
  grad.addColorStop(1, 'rgba(13, 8, 6, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedHalo = texture;
  return texture;
}

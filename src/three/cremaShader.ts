import * as THREE from 'three';

export const cremaVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;

  void main() {
    vUv = uv;
    vec2 centered = uv * 2.0 - 1.0;
    float r = length(centered);

    // Subtle slow surface convection wave damped completely at ceramic rim
    float rimMask = smoothstep(1.0, 0.25, r);
    float waveA = sin(centered.x * 7.5 + uTime * 1.15) * cos(centered.y * 6.5 - uTime * 0.9);
    float waveB = sin(r * 11.0 - uTime * 1.4);
    float disp = (waveA * 0.0045 + waveB * 0.0025) * rimMask;

    vec3 displaced = position + normal * disp;
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const cremaFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uRoastLevel;
  uniform vec3 uKeyLightDir;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      val += amp * noise2D(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return val;
  }

  // Micro-bubble Voronoi shimmer
  float microBubbles(vec2 p) {
    vec2 n = floor(p);
    vec2 f = fract(p);
    float minDist = 1.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = vec2(hash21(n + g), hash21(n + g + 17.3));
        o = 0.5 + 0.38 * sin(uTime * 0.45 + 6.2831 * o);
        vec2 r = g + o - f;
        float d = dot(r, r);
        minDist = min(minDist, d);
      }
    }
    return sqrt(minDist);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Gentle espresso convective vortex swirl
    float swirl = angle + (1.0 - smoothstep(0.0, 1.0, r)) * 1.9 + sin(uTime * 0.18 + r * 3.0) * 0.25;
    vec2 swirlUv = vec2(cos(swirl), sin(swirl)) * r;

    vec2 q = vec2(
      fbm(swirlUv * 2.7 + vec2(uTime * 0.04, -uTime * 0.03)),
      fbm(swirlUv * 2.9 + vec2(-uTime * 0.03, uTime * 0.05) + 4.3)
    );
    float swirlPattern = fbm(swirlUv * 3.4 + 2.2 * q + vec2(0.0, uTime * 0.035));

    // Authentic tiger-striping veins
    float stripeWave = sin((swirlPattern * 7.5 + r * 4.2 - uTime * 0.14) * 3.14159);
    float tigerMask = smoothstep(-0.25, 0.72, stripeWave);
    float darkVein = smoothstep(0.55, 0.92, fbm(swirlUv * 6.8 + q * 2.5));

    // Palette tuned by roast level (light amber -> deep mahogany tiger-crema)
    vec3 espressoHeart = mix(vec3(0.14, 0.055, 0.025), vec3(0.065, 0.022, 0.01), uRoastLevel);
    vec3 roastedUmber = mix(vec3(0.38, 0.17, 0.065), vec3(0.24, 0.10, 0.038), uRoastLevel);
    vec3 copperFoam = mix(vec3(0.76, 0.45, 0.21), vec3(0.64, 0.36, 0.15), uRoastLevel);
    vec3 cremaGold = mix(vec3(0.91, 0.72, 0.46), vec3(0.83, 0.62, 0.39), uRoastLevel);
    vec3 creamHighlight = vec3(0.96, 0.85, 0.69);

    vec3 col = mix(roastedUmber, copperFoam, smoothstep(0.22, 0.68, swirlPattern));
    col = mix(col, cremaGold, tigerMask * 0.78);
    col = mix(col, espressoHeart, darkVein * (0.58 + uRoastLevel * 0.25));

    // Center darker espresso rosette core & fine outer crema ring
    float centerDeep = smoothstep(0.42, 0.02, r) * 0.38 * (1.0 - tigerMask * 0.5);
    col = mix(col, espressoHeart, centerDeep);

    // Fine foam micro-bubbles & specular glints
    float bubbleCell = microBubbles(swirlUv * 38.0 + q * 3.0);
    float bubbleEdge = smoothstep(0.24, 0.08, bubbleCell);
    col = mix(col, creamHighlight, bubbleEdge * 0.22);

    // Pseudo normal perturbation from FBM & bubble rim for studio lighting shimmer
    vec2 eps = vec2(0.015, 0.0);
    float hC = swirlPattern;
    float hX = fbm((swirlUv + eps.xy) * 3.4 + 2.2 * q);
    float hY = fbm((swirlUv + eps.yx) * 3.4 + 2.2 * q);
    vec3 bumpN = normalize(vNormalWorld + vec3((hC - hX) * 1.4, 0.0, (hC - hY) * 1.4));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 lightDir = normalize(uKeyLightDir);
    vec3 halfVec = normalize(lightDir + viewDir);

    float specBroad = pow(max(dot(bumpN, halfVec), 0.0), 28.0) * 0.24;
    float bubbleSpec = pow(max(dot(bumpN, halfVec), 0.0), 84.0) * bubbleEdge * 0.95;
    float fresnel = pow(1.0 - max(dot(viewDir, vNormalWorld), 0.0), 3.0);

    col += vec3(1.0, 0.84, 0.64) * (specBroad + bubbleSpec);
    col += vec3(0.83, 0.64, 0.45) * fresnel * 0.16;

    // Warm meniscus shadow hugging the ceramic wall
    float meniscus = smoothstep(0.84, 1.0, r);
    col = mix(col, espressoHeart * 0.82, meniscus * 0.55);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createCremaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: cremaVertexShader,
    fragmentShader: cremaFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uRoastLevel: { value: 0.62 },
      uKeyLightDir: { value: new THREE.Vector3(2.8, 4.6, 2.4).normalize() },
    },
  });
}

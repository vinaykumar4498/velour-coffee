import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getHaloGlowTexture, getSteamWispTexture } from './proceduralTextures';
import { sceneTelemetryRef, useExperienceStore } from '../store/useExperienceStore';

interface SteamPuff {
  phase: number;
  speed: number;
  xOffset: number;
  zOffset: number;
  scaleBase: number;
  swirlAmp: number;
}

const STEAM_PUFFS: SteamPuff[] = Array.from({ length: 12 }, (_, i) => ({
  phase: i / 12,
  speed: 0.16 + (i % 3) * 0.035,
  xOffset: Math.sin(i * 1.9) * 0.11,
  zOffset: Math.cos(i * 2.3) * 0.11,
  scaleBase: 0.36 + (i % 4) * 0.08,
  swirlAmp: 0.07 + (i % 3) * 0.03,
}));

const MOTE_COUNT = 190;

export function VolumetricAtmosphere() {
  const steamTex = useMemo(() => getSteamWispTexture(), []);
  const haloTex = useMemo(() => getHaloGlowTexture(), []);
  const steamRefs = useRef<(THREE.Sprite | null)[]>([]);
  const pointsRef = useRef<THREE.Points | null>(null);

  const { moteGeo, moteBasePositions, moteSeeds, moteShaderMat } = useMemo(() => {
    const positions = new Float32Array(MOTE_COUNT * 3);
    const basePos = new Float32Array(MOTE_COUNT * 3);
    const seeds = new Float32Array(MOTE_COUNT);
    const scales = new Float32Array(MOTE_COUNT);

    for (let i = 0; i < MOTE_COUNT; i++) {
      const r = 1.1 + ((i * 73) % 100) * 0.048;
      const theta = i * 2.39996;
      const x = Math.cos(theta) * r;
      const y = -0.7 + ((i * 37) % 100) * 0.034;
      const z = Math.sin(theta) * r * 0.9;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      basePos[i * 3] = x;
      basePos[i * 3 + 1] = y;
      basePos[i * 3 + 2] = z;

      seeds[i] = i * 1.37;
      scales[i] = 0.65 + (i % 5) * 0.32;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aScale;
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(-mvPosition.z, 0.5);
          gl_PointSize = (24.0 * aScale * uPixelRatio) / dist;
          float twinkle = 0.45 + 0.55 * sin(uTime * 1.2 + aSeed);
          vAlpha = twinkle * smoothstep(9.5, 1.2, dist) * 0.58;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.04, d);
          glow = pow(glow, 1.7);
          vec3 col = mix(vec3(0.72, 0.45, 0.20), vec3(0.92, 0.76, 0.55), glow);
          gl_FragColor = vec4(col, glow * vAlpha);
        }
      `,
    });

    return {
      moteGeo: geo,
      moteBasePositions: basePos,
      moteSeeds: seeds,
      moteShaderMat: mat,
    };
  }, []);

  useEffect(() => {
    return () => {
      moteGeo.dispose();
      moteShaderMat.dispose();
    };
  }, [moteGeo, moteShaderMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const { reducedMotion } = useExperienceStore.getState();

    // Update rising steam wisps over the hot espresso crema
    STEAM_PUFFS.forEach((puff, idx) => {
      const sprite = steamRefs.current[idx];
      if (!sprite) return;

      const mat = sprite.material as THREE.SpriteMaterial;
      if (reducedMotion) {
        sprite.position.set(puff.xOffset, 0.72 + idx * 0.07, puff.zOffset);
        sprite.scale.setScalar(puff.scaleBase * 1.1);
        mat.opacity = 0.065;
        return;
      }

      const life = (t * puff.speed + puff.phase) % 1;
      const y = 0.58 + life * 1.38;
      const swayX =
        puff.xOffset + Math.sin(t * 0.9 + puff.phase * 6.28 + life * 3.1) * puff.swirlAmp * (0.4 + life);
      const swayZ =
        puff.zOffset + Math.cos(t * 0.75 + puff.phase * 6.28 + life * 2.5) * puff.swirlAmp * (0.4 + life);

      sprite.position.set(swayX, y, swayZ);
      const scale = puff.scaleBase * (0.65 + life * 1.65);
      sprite.scale.set(scale, scale * 1.25, 1);

      // Fade smoothly in at espresso surface and dissipate upward
      const fadeIn = THREE.MathUtils.smoothstep(life, 0.0, 0.18);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(life, 0.45, 1.0);
      mat.opacity = fadeIn * fadeOut * 0.16;
      mat.rotation = t * 0.08 * (idx % 2 === 0 ? 1 : -1) + puff.phase * 3.14;
    });

    // Update golden floating dust motes with gentle drift & parallax
    moteShaderMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    if (!reducedMotion) {
      moteShaderMat.uniforms.uTime.value = t;
      const attr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const px = sceneTelemetryRef.pointerX * 0.16;
      const py = sceneTelemetryRef.pointerY * 0.12;

      for (let i = 0; i < MOTE_COUNT; i++) {
        const i3 = i * 3;
        const seed = moteSeeds[i];
        arr[i3] = moteBasePositions[i3] + Math.sin(t * 0.25 + seed) * 0.18 + px;
        arr[i3 + 1] =
          moteBasePositions[i3 + 1] + ((t * 0.06 + seed * 0.15) % 1.4) - 0.5 + py;
        arr[i3 + 2] = moteBasePositions[i3 + 2] + Math.cos(t * 0.22 + seed) * 0.18;
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group name="volumetric-atmosphere">
      {/* Rising volumetric espresso steam */}
      {STEAM_PUFFS.map((puff, idx) => (
        <sprite
          key={idx}
          ref={(el) => {
            steamRefs.current[idx] = el;
          }}
          position={[puff.xOffset, 0.7 + idx * 0.08, puff.zOffset]}
          scale={[puff.scaleBase, puff.scaleBase * 1.2, 1]}
        >
          <spriteMaterial
            map={steamTex}
            transparent
            depthWrite={false}
            opacity={0.12}
            color="#F5E6D3"
          />
        </sprite>
      ))}

      {/* Golden chiaroscuro dust motes */}
      <points ref={pointsRef} geometry={moteGeo} material={moteShaderMat} />

      {/* Warm floor ambient pool beneath the basalt saucer */}
      <mesh position={[0, -0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 5.4]} />
        <meshBasicMaterial
          map={haloTex}
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Soft chiaroscuro backdrop glow behind vessel */}
      <sprite position={[0, 0.9, -2.8]} scale={[7.2, 6.2, 1]}>
        <spriteMaterial
          map={haloTex}
          transparent
          opacity={0.28}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

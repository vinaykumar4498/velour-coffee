import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { getCoffeeBeanTextures } from './proceduralTextures';
import { HERO_FLAVOR_TAGS, ROAST_ANCHORS } from '../data/coffeeData';
import { sceneTelemetryRef, useExperienceStore } from '../store/useExperienceStore';

function createCoffeeBeanGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 52, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    let x = v.x * 0.78;
    let y = v.y * 0.62;
    let z = v.z * 1.16;

    if (y > 0) {
      y *= 0.56;
    } else {
      y *= 0.92;
    }

    // S-curve center crease running along the longitudinal z-axis
    const seamCenterX = Math.sin(z * 2.15) * 0.068;
    const distFromSeam = Math.abs(x - seamCenterX);
    const poleFade = Math.max(0, 1 - Math.pow(Math.abs(z) / 1.12, 2.35));

    const groove = Math.exp(-Math.pow(distFromSeam / 0.095, 2)) * 0.255 * poleFade;
    const lipRidge = Math.exp(-Math.pow((distFromSeam - 0.145) / 0.085, 2)) * 0.044 * poleFade;
    const topWeight = THREE.MathUtils.smoothstep(y, -0.06, 0.14);

    y += (lipRidge - groove) * topWeight;
    x += Math.sin(x * 3.4 + z * 2.5) * 0.011;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

interface HeroBeanSpec {
  id: string;
  basePos: [number, number, number];
  baseRot: [number, number, number];
  scale: number;
  phase: number;
}

const HERO_BEANS: HeroBeanSpec[] = [
  {
    id: 'hero-origin',
    basePos: [-1.72, 1.06, 1.14],
    baseRot: [0.85, 0.42, -0.35],
    scale: 0.275,
    phase: 0.0,
  },
  {
    id: 'hero-roast',
    basePos: [-1.34, 0.78, 1.28],
    baseRot: [1.05, -0.38, 0.62],
    scale: 0.255,
    phase: 1.4,
  },
  {
    id: 'hero-c',
    basePos: [-1.62, 0.64, 0.92],
    baseRot: [0.65, 0.95, 0.28],
    scale: 0.225,
    phase: 2.6,
  },
  {
    id: 'hero-d',
    basePos: [-1.18, 1.16, 1.42],
    baseRot: [0.92, -0.78, -0.45],
    scale: 0.195,
    phase: 3.9,
  },
  {
    id: 'hero-e',
    basePos: [-1.92, 0.84, 1.38],
    baseRot: [0.74, 0.22, 0.85],
    scale: 0.205,
    phase: 5.1,
  },
  {
    id: 'hero-f',
    basePos: [-1.45, 1.34, 0.96],
    baseRot: [1.18, 0.55, -0.18],
    scale: 0.185,
    phase: 4.3,
  },
];

interface OrbitBeanSpec {
  id: number;
  radius: number;
  angle: number;
  height: number;
  zBias: number;
  scale: number;
  orbitSpeed: number;
  rotSpeed: [number, number, number];
  initRot: [number, number, number];
  phase: number;
}

function generateOrbitField(): OrbitBeanSpec[] {
  const items: OrbitBeanSpec[] = [];
  for (let i = 0; i < 28; i++) {
    const t = i / 28;
    const angle = i * 2.39996 + 0.6;
    const isForeground = i % 5 === 0;
    const isFarBg = i % 3 === 0;
    const radius = isForeground
      ? 2.55 + (i % 3) * 0.45
      : isFarBg
        ? 3.5 + (i % 4) * 0.55
        : 2.15 + (i % 5) * 0.36;
    const height = -0.3 + Math.sin(i * 1.7) * 1.35 + (isFarBg ? 0.55 : 0.15);
    const zBias = isForeground ? 1.1 : isFarBg ? -1.4 : 0;

    items.push({
      id: i,
      radius,
      angle,
      height,
      zBias,
      scale: isForeground
        ? 0.13 + (i % 2) * 0.03
        : isFarBg
          ? 0.095 + (i % 3) * 0.02
          : 0.115 + t * 0.035,
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.045 + (i % 4) * 0.015),
      rotSpeed: [
        0.18 + (i % 3) * 0.08,
        0.22 + (i % 4) * 0.07,
        0.12 + (i % 2) * 0.06,
      ],
      initRot: [i * 0.7, i * 1.1, i * 0.5],
      phase: i * 0.9,
    });
  }
  return items;
}

const tempColorLight = new THREE.Color(ROAST_ANCHORS[0].beanColor);
const tempColorMed = new THREE.Color(ROAST_ANCHORS[1].beanColor);
const tempColorDark = new THREE.Color(ROAST_ANCHORS[2].beanColor);
const targetColor = new THREE.Color();
const tempVec = new THREE.Vector3();
const pointerWorld = new THREE.Vector3();

export function CoffeeBeansField() {
  const beanGeometry = useMemo(() => createCoffeeBeanGeometry(), []);
  const beanTextures = useMemo(() => getCoffeeBeanTextures(), []);
  const orbitSpecs = useMemo(() => generateOrbitField(), []);

  const beanMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: beanTextures.map,
        bumpMap: beanTextures.bumpMap,
        bumpScale: 0.018,
        roughnessMap: beanTextures.roughnessMap,
        color: new THREE.Color(ROAST_ANCHORS[1].beanColor),
        roughness: 0.38,
        metalness: 0.04,
        clearcoat: 0.42,
        clearcoatRoughness: 0.24,
        sheen: 0.25,
        sheenColor: new THREE.Color('#D4A373'),
        sheenRoughness: 0.65,
      }),
    [beanTextures],
  );

  const heroMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const orbitMeshRefs = useRef<(THREE.Mesh | null)[]>([]);

  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const mode = useExperienceStore((s) => s.mode);
  const showHotspots = useExperienceStore((s) => s.showHotspots);

  useEffect(() => {
    return () => {
      beanGeometry.dispose();
      beanMaterial.dispose();
    };
  }, [beanGeometry, beanMaterial]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { roastLevel, reducedMotion } = useExperienceStore.getState();

    // Real-time roast profile interpolation (Light -> Medium -> Espresso Dark)
    if (roastLevel <= 0.5) {
      const k = roastLevel * 2;
      targetColor.copy(tempColorLight).lerp(tempColorMed, k);
      beanMaterial.roughness = THREE.MathUtils.lerp(
        ROAST_ANCHORS[0].roughness,
        ROAST_ANCHORS[1].roughness,
        k,
      );
      beanMaterial.clearcoat = THREE.MathUtils.lerp(
        ROAST_ANCHORS[0].clearcoat,
        ROAST_ANCHORS[1].clearcoat,
        k,
      );
    } else {
      const k = (roastLevel - 0.5) * 2;
      targetColor.copy(tempColorMed).lerp(tempColorDark, k);
      beanMaterial.roughness = THREE.MathUtils.lerp(
        ROAST_ANCHORS[1].roughness,
        ROAST_ANCHORS[2].roughness,
        k,
      );
      beanMaterial.clearcoat = THREE.MathUtils.lerp(
        ROAST_ANCHORS[1].clearcoat,
        ROAST_ANCHORS[2].clearcoat,
        k,
      );
    }
    beanMaterial.color.lerp(targetColor, 0.14);

    const px = sceneTelemetryRef.pointerX;
    const py = sceneTelemetryRef.pointerY;
    pointerWorld.set(px * 3.2, py * 2.2 + 0.6, 1.4);

    HERO_BEANS.forEach((spec, idx) => {
      const mesh = heroMeshRefs.current[idx];
      if (!mesh) return;

      if (reducedMotion) {
        mesh.position.set(spec.basePos[0], spec.basePos[1], spec.basePos[2]);
        mesh.rotation.set(spec.baseRot[0], spec.baseRot[1], spec.baseRot[2]);
        return;
      }

      const floatY = Math.sin(t * 0.72 + spec.phase) * 0.028;
      const floatX = Math.cos(t * 0.54 + spec.phase) * 0.015;
      mesh.position.set(
        spec.basePos[0] + floatX + px * 0.03,
        spec.basePos[1] + floatY + py * 0.02,
        spec.basePos[2],
      );
      mesh.rotation.set(
        spec.baseRot[0] + Math.sin(t * 0.35 + spec.phase) * 0.08,
        spec.baseRot[1] + Math.cos(t * 0.28 + spec.phase) * 0.11,
        spec.baseRot[2] + Math.sin(t * 0.22 + spec.phase) * 0.05,
      );
    });

    orbitSpecs.forEach((spec, idx) => {
      const mesh = orbitMeshRefs.current[idx];
      if (!mesh) return;

      const curAngle = reducedMotion ? spec.angle : spec.angle + t * spec.orbitSpeed;
      const baseX = Math.cos(curAngle) * spec.radius;
      const baseZ = Math.sin(curAngle) * spec.radius * 0.85 + spec.zBias;
      const baseY =
        spec.height + (reducedMotion ? 0 : Math.sin(t * 0.55 + spec.phase) * 0.14);

      const parallaxDepth = THREE.MathUtils.clamp((baseZ + 3.5) / 6.5, 0.15, 1.15);
      let tx = baseX + px * 0.18 * parallaxDepth;
      let ty = baseY + py * 0.14 * parallaxDepth;
      let tz = baseZ;

      if (!reducedMotion) {
        tempVec.set(tx, ty, tz);
        const dist = tempVec.distanceTo(pointerWorld);
        if (dist < 1.35 && dist > 0.001) {
          const push = (1.35 - dist) * 0.24;
          tempVec.sub(pointerWorld).normalize().multiplyScalar(push);
          tx += tempVec.x;
          ty += tempVec.y;
          tz += tempVec.z * 0.4;
        }
      }

      mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, tx, 0.08);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, ty, 0.08);
      mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, tz, 0.08);

      if (!reducedMotion) {
        mesh.rotation.x += spec.rotSpeed[0] * dt * 0.55;
        mesh.rotation.y += spec.rotSpeed[1] * dt * 0.55;
        mesh.rotation.z += spec.rotSpeed[2] * dt * 0.55;
      }
    });
  });

  const showFlavorCallouts = showHotspots && activeChapter === 'beans' && mode === 'scroll';

  return (
    <group name="coffee-beans-field">
      {HERO_BEANS.map((spec, idx) => (
        <mesh
          key={spec.id}
          ref={(el) => {
            heroMeshRefs.current[idx] = el;
          }}
          geometry={beanGeometry}
          material={beanMaterial}
          position={spec.basePos}
          rotation={spec.baseRot}
          scale={spec.scale}
          castShadow
          receiveShadow
        />
      ))}

      {orbitSpecs.map((spec, idx) => {
        const x = Math.cos(spec.angle) * spec.radius;
        const z = Math.sin(spec.angle) * spec.radius * 0.85 + spec.zBias;
        return (
          <mesh
            key={spec.id}
            ref={(el) => {
              orbitMeshRefs.current[idx] = el;
            }}
            geometry={beanGeometry}
            material={beanMaterial}
            position={[x, spec.height, z]}
            rotation={spec.initRot}
            scale={spec.scale}
            castShadow
          />
        );
      })}

      {HERO_FLAVOR_TAGS.map((tag) => (
        <Html
          key={tag.id}
          position={tag.position}
          center
          distanceFactor={5.2}
          style={{
            pointerEvents: 'none',
            transition: 'opacity 380ms ease, transform 380ms ease',
            opacity: showFlavorCallouts ? 1 : 0,
            transform: showFlavorCallouts
              ? 'translateY(0px) scale(1)'
              : 'translateY(6px) scale(0.95)',
          }}
        >
          <div className="whitespace-nowrap rounded-full border border-[#D4A373]/40 bg-[#140B08]/85 px-3 py-1.5 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4A373]" />
              <span className="text-[11px] font-medium tracking-[0.06em] text-[#F5EFE6]">
                {tag.label}
              </span>
            </div>
            <p className="pl-3.5 text-[9px] tracking-[0.14em] uppercase text-[#D4A373]/80">
              {tag.detail}
            </p>
          </div>
        </Html>
      ))}
    </group>
  );
}

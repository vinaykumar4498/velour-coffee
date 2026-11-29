import { type ComponentRef, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CHAPTERS, HOTSPOTS } from '../data/coffeeData';
import { sceneTelemetryRef, useExperienceStore } from '../store/useExperienceStore';
import type { ChapterId } from '../types/coffee';

function getChapterFromProgress(progress: number): ChapterId {
  if (progress < 0.25) return 'overview';
  if (progress < 0.55) return 'beans';
  if (progress < 0.8) return 'crema';
  return 'cup';
}

function getBaseFovForProgress(p: number): number {
  if (p <= 0.4) {
    return THREE.MathUtils.lerp(45, 34, p / 0.4);
  }
  if (p <= 0.68) {
    return THREE.MathUtils.lerp(34, 28, (p - 0.4) / 0.28);
  }
  return THREE.MathUtils.lerp(28, 40, (p - 0.68) / 0.32);
}

const MIN_DISTANCE = 1.02;
const MAX_DISTANCE = 8.6;

export function CameraRig() {
  const { camera, size } = useThree();
  const perspectiveCam = camera as THREE.PerspectiveCamera;
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);

  const mode = useExperienceStore((s) => s.mode);
  const activeHotspot = useExperienceStore((s) => s.activeHotspot);
  const inspectChapterRequest = useExperienceStore((s) => s.inspectChapterRequest);
  const resetNonce = useExperienceStore((s) => s.resetNonce);

  const { positionCurve, targetCurve } = useMemo(() => {
    const posCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 1.85, 5.95), // 0% Wide hero
        new THREE.Vector3(0.32, 1.68, 4.75), // ~14% Hero drift
        new THREE.Vector3(-0.62, 1.4, 2.95), // ~28% Entering beans macro
        new THREE.Vector3(-0.88, 1.3, 2.34), // ~42% Hero cluster macro
        new THREE.Vector3(-0.22, 1.56, 1.45), // ~55% Gliding over cup rim
        new THREE.Vector3(0.14, 1.58, 0.86), // ~68% Extreme close-up crema
        new THREE.Vector3(0.42, 1.45, 1.18), // ~78% Crema hover exit
        new THREE.Vector3(1.55, 1.66, 3.65), // ~90% Pull-back
        new THREE.Vector3(2.22, 1.72, 4.45), // 100% Showcase
      ],
      false,
      'catmullrom',
      0.5,
    );

    const lookCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 0.42, 0.0),
        new THREE.Vector3(0.0, 0.45, 0.0),
        new THREE.Vector3(-1.18, 0.84, 0.92),
        new THREE.Vector3(-1.52, 0.94, 1.18),
        new THREE.Vector3(-0.44, 0.72, 0.42),
        new THREE.Vector3(0.0, 0.53, 0.0),
        new THREE.Vector3(0.0, 0.52, 0.0),
        new THREE.Vector3(0.12, 0.4, 0.0),
        new THREE.Vector3(0.18, 0.36, 0.0),
      ],
      false,
      'catmullrom',
      0.5,
    );

    return { positionCurve: posCurve, targetCurve: lookCurve };
  }, []);

  const currentLookAt = useRef(new THREE.Vector3(0, 0.42, 0));
  const desiredPos = useRef(new THREE.Vector3(0, 1.85, 5.95));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.42, 0));
  const desiredFov = useRef(45);
  const viewDir = useRef(new THREE.Vector3());

  // Smooth tween state for OrbitControls preset/hotspot jumps
  const inspectTween = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
    fov: number;
  }>({
    active: false,
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
    fov: 44,
  });

  const lastUiSync = useRef(0);
  const prevMode = useRef(mode);

  // When switching into Free Inspect mode, seed OrbitControls target seamlessly
  useEffect(() => {
    if (mode === 'inspect' && prevMode.current !== 'inspect') {
      if (controlsRef.current) {
        controlsRef.current.target.copy(currentLookAt.current);
        controlsRef.current.update();
      }
    }
    prevMode.current = mode;
  }, [mode]);

  // Handle chapter jump pills in Free Inspect mode
  useEffect(() => {
    if (!inspectChapterRequest || mode !== 'inspect') return;
    const chapter = CHAPTERS.find((c) => c.id === inspectChapterRequest.chapterId);
    if (!chapter) return;

    inspectTween.current = {
      active: true,
      pos: new THREE.Vector3(...chapter.inspectPosition),
      target: new THREE.Vector3(...chapter.inspectTarget),
      fov: chapter.inspectFov,
    };
  }, [inspectChapterRequest, mode]);

  // Handle Hotspot selection in Inspect mode
  useEffect(() => {
    if (mode !== 'inspect') return;
    if (!activeHotspot) return;
    const spot = HOTSPOTS.find((h) => h.id === activeHotspot);
    if (!spot) return;

    inspectTween.current = {
      active: true,
      pos: new THREE.Vector3(...spot.cameraPosition),
      target: new THREE.Vector3(...spot.cameraTarget),
      fov: spot.cameraFov,
    };
  }, [activeHotspot, mode]);

  // Handle Reset View in both modes
  useEffect(() => {
    if (resetNonce === 0) return;
    if (mode === 'inspect') {
      const overview = CHAPTERS[0];
      inspectTween.current = {
        active: true,
        pos: new THREE.Vector3(...overview.inspectPosition),
        target: new THREE.Vector3(...overview.inspectTarget),
        fov: overview.inspectFov,
      };
    }
  }, [resetNonce, mode]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useExperienceStore.getState();
    const { zoomFactor, reducedMotion, setActiveChapter, setLiveTelemetryUi } = store;

    const dampFactor = reducedMotion ? 18 : 5.6;
    const p = THREE.MathUtils.clamp(sceneTelemetryRef.scrollProgress, 0, 1);

    if (mode === 'scroll') {
      const chapter = getChapterFromProgress(p);
      setActiveChapter(chapter);

      const spot = activeHotspot ? HOTSPOTS.find((h) => h.id === activeHotspot) : null;

      if (spot) {
        desiredPos.current.set(...spot.cameraPosition);
        desiredTarget.current.set(...spot.cameraTarget);
        desiredFov.current = spot.cameraFov / (1 + (zoomFactor - 1) * 0.45);
      } else {
        positionCurve.getPointAt(p, desiredPos.current);
        targetCurve.getPointAt(p, desiredTarget.current);

        // Shift Hero & Showcase slightly right on widescreen desktops so left editorial copy stays unobstructed
        const aspect = size.width / Math.max(1, size.height);
        const wideBias = THREE.MathUtils.clamp((aspect - 1.05) * 0.72, 0, 0.62);
        const heroWeight = 1 - THREE.MathUtils.smoothstep(p, 0.14, 0.34);
        const showcaseWeight = THREE.MathUtils.smoothstep(p, 0.82, 0.98);
        const horizontalBias = -wideBias * (heroWeight * 0.85 + showcaseWeight * 0.5);
        desiredPos.current.x += horizontalBias;
        desiredTarget.current.x += horizontalBias;

        // Apply subtle pointer parallax when not reduced motion
        if (!reducedMotion) {
          desiredPos.current.x += sceneTelemetryRef.pointerX * 0.14;
          desiredPos.current.y += sceneTelemetryRef.pointerY * 0.08;
        }

        // Apply manual precision zoom safely along camera-target ray + FOV narrowing
        const baseFov = getBaseFovForProgress(p);
        const zoomExtra = zoomFactor - 1.0;
        desiredFov.current = THREE.MathUtils.clamp(
          baseFov / (1 + zoomExtra * 0.52),
          14,
          56,
        );

        if (zoomExtra > 0.01) {
          viewDir.current.copy(desiredPos.current).sub(desiredTarget.current);
          const dist = viewDir.current.length();
          const scaledDist = Math.max(0.76, dist * (1 - zoomExtra * 0.14));
          viewDir.current.normalize().multiplyScalar(scaledDist);
          desiredPos.current.copy(desiredTarget.current).add(viewDir.current);
        }
      }

      const alpha = reducedMotion ? 0.35 : 1 - Math.exp(-dampFactor * dt);
      perspectiveCam.position.lerp(desiredPos.current, alpha);
      currentLookAt.current.lerp(desiredTarget.current, alpha);
      perspectiveCam.lookAt(currentLookAt.current);

      perspectiveCam.fov = THREE.MathUtils.lerp(
        perspectiveCam.fov,
        desiredFov.current,
        alpha,
      );
      perspectiveCam.updateProjectionMatrix();

      // Calculate user-facing focal length (24mm -> 85mm)
      const effectiveFocalMm = Math.round(
        THREE.MathUtils.clamp(24 + ((zoomFactor - 1) / 2.5) * 61, 24, 85),
      );
      sceneTelemetryRef.currentFov = perspectiveCam.fov;
      sceneTelemetryRef.effectiveFocalMm = effectiveFocalMm;
      sceneTelemetryRef.effectiveZoom = zoomFactor;

      if (state.clock.elapsedTime - lastUiSync.current > 0.08) {
        lastUiSync.current = state.clock.elapsedTime;
        setLiveTelemetryUi(effectiveFocalMm, zoomFactor, p);
      }
    } else {
      // FREE INSPECT MODE (OrbitControls active)
      const controls = controlsRef.current;
      if (!controls) return;

      // Keep camera safely above the floor & never clip inside cup/saucer
      if (perspectiveCam.position.y < 0.22) {
        perspectiveCam.position.y = 0.22;
      }

      if (inspectTween.current.active) {
        const tweenAlpha = reducedMotion ? 0.45 : 1 - Math.exp(-6.5 * dt);
        perspectiveCam.position.lerp(inspectTween.current.pos, tweenAlpha);
        controls.target.lerp(inspectTween.current.target, tweenAlpha);
        perspectiveCam.fov = THREE.MathUtils.lerp(
          perspectiveCam.fov,
          inspectTween.current.fov / (1 + (zoomFactor - 1) * 0.45),
          tweenAlpha,
        );
        perspectiveCam.updateProjectionMatrix();
        controls.update();

        if (
          perspectiveCam.position.distanceTo(inspectTween.current.pos) < 0.025 &&
          controls.target.distanceTo(inspectTween.current.target) < 0.025
        ) {
          inspectTween.current.active = false;
        }
      } else {
        // Apply HUD precision zoom smoothly via FOV without fighting OrbitControls drag/wheel
        const targetFov = THREE.MathUtils.clamp(44 / (1 + (zoomFactor - 1) * 0.62), 14, 54);
        if (Math.abs(perspectiveCam.fov - targetFov) > 0.05) {
          perspectiveCam.fov = THREE.MathUtils.lerp(perspectiveCam.fov, targetFov, 0.14);
          perspectiveCam.updateProjectionMatrix();
        }
        controls.update();
      }

      currentLookAt.current.copy(controls.target);

      const dist = perspectiveCam.position.distanceTo(controls.target);
      const distNorm = THREE.MathUtils.clamp(1 - (dist - MIN_DISTANCE) / (MAX_DISTANCE - MIN_DISTANCE), 0, 1);
      const fovNorm = THREE.MathUtils.clamp((44 - perspectiveCam.fov) / 28, 0, 1);
      const combined = THREE.MathUtils.clamp(fovNorm * 0.65 + distNorm * 0.35, 0, 1);
      const focalMm = Math.round(24 + combined * 61);
      const zoomReadout = Number((1.0 + combined * 2.5).toFixed(1));

      sceneTelemetryRef.currentFov = perspectiveCam.fov;
      sceneTelemetryRef.effectiveFocalMm = focalMm;
      sceneTelemetryRef.effectiveZoom = zoomReadout;

      if (state.clock.elapsedTime - lastUiSync.current > 0.08) {
        lastUiSync.current = state.clock.elapsedTime;
        setLiveTelemetryUi(focalMm, zoomReadout, p);
      }
    }
  });

  if (mode !== 'inspect') return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.055}
      enablePan={true}
      panSpeed={0.55}
      rotateSpeed={0.72}
      zoomSpeed={0.85}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      minPolarAngle={0.14}
      maxPolarAngle={Math.PI * 0.58}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        inspectTween.current.active = false;
      }}
    />
  );
}

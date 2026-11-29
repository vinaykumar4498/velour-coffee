import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { EspressoCup } from './EspressoCup';
import { CoffeeBeansField } from './CoffeeBeansField';
import { VolumetricAtmosphere } from './VolumetricAtmosphere';
import { CameraRig } from './CameraRig';
import { Hotspots3D } from './Hotspots3D';
import { sceneTelemetryRef, useExperienceStore } from '../store/useExperienceStore';

export function CoffeeCanvas() {
  const mode = useExperienceStore((s) => s.mode);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => {
      setTabHidden(document.hidden);
    };
    const onPointerMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -((e.clientY / window.innerHeight) * 2 - 1);
      sceneTelemetryRef.pointerX = x;
      sceneTelemetryRef.pointerY = y;
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-0 transition-opacity duration-500 ${
        mode === 'inspect' ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-auto'
      }`}
      aria-label="Interactive 3D espresso cup and coffee bean scene"
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        frameloop={tabHidden ? 'never' : 'always'}
        camera={{ fov: 45, near: 0.1, far: 60, position: [0, 1.85, 5.95] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.14,
        }}
      >
        <color attach="background" args={['#0D0806']} />
        <fog attach="fog" args={['#0D0806', 7.2, 18.5]} />

        {/* Studio Chiaroscuro Lighting */}
        <ambientLight intensity={0.24} color="#3D2419" />

        {/* Warm amber key spotlight */}
        <spotLight
          position={[2.9, 4.7, 2.5]}
          angle={0.52}
          penumbra={0.88}
          intensity={42}
          distance={16}
          color="#FFD3A3"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.00025}
        />

        {/* Dramatic copper rim light sculpting bean silhouettes & ceramic edge */}
        <spotLight
          position={[-3.7, 2.5, -2.3]}
          angle={0.68}
          penumbra={0.92}
          intensity={28}
          distance={15}
          color="#E08642"
        />

        {/* Soft espresso bounce fill */}
        <pointLight position={[-2.0, -0.4, 2.2]} intensity={3.5} distance={8} color="#7A4224" />
        <pointLight position={[0.15, 2.1, 0.3]} intensity={2.6} distance={5} color="#FFE0BA" />

        {/* Procedural Studio Reflection Environment (zero external HDR fetch) */}
        <Environment resolution={256} frames={1}>
          <group rotation={[-Math.PI / 4, 0, 0]}>
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#FFE2C2"
              scale={[6, 2.5, 1]}
              position={[0, 4, 2]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={3.2}
              color="#D47E3A"
              scale={[4, 1.8, 1]}
              position={[-4, 2, -2]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="ring"
              intensity={1.5}
              color="#D4A373"
              scale={3.5}
              position={[3.5, 2.5, 1.5]}
              target={[0, 0, 0]}
            />
          </group>
        </Environment>

        {/* Shadow-receiving studio tabletop plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.003, 0]} receiveShadow>
          <planeGeometry args={[16, 16]} />
          <shadowMaterial opacity={0.44} color="#060302" />
        </mesh>

        {/* Core 3D Assets */}
        <EspressoCup />
        <CoffeeBeansField />
        <VolumetricAtmosphere />
        <Hotspots3D />
        <CameraRig />

        {/* Subtle luxury bloom on metallic copper rim & crema highlights */}
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.84}
            luminanceSmoothing={0.28}
            intensity={0.34}
            radius={0.62}
          />
          <Vignette eskil={false} offset={0.22} darkness={0.64} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}

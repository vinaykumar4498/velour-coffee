import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getStonewareTextures } from './proceduralTextures';
import { createCremaMaterial } from './cremaShader';
import { useExperienceStore } from '../store/useExperienceStore';

/**
 * Computes inner cup radius at y=0.53 so the crema liquid disc sits seamlessly
 * against the ceramic cavity wall without gaps or external bleed.
 */
const CREMA_Y = 0.535;
const CREMA_RADIUS = 0.566;

export function EspressoCup() {
  const cremaMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const stoneware = useMemo(() => getStonewareTextures(), []);

  const { cupGeometry, saucerGeometry, handleGeometry, cupRimGeometry, saucerRimGeometry } =
    useMemo(() => {
      // Sculpted espresso demitasse cup lathe profile (outer + beveled lip + inner wall)
      const cupPoints: THREE.Vector2[] = [
        // Bottom foot recess center -> foot ring
        new THREE.Vector2(0.0, 0.072),
        new THREE.Vector2(0.24, 0.072),
        new THREE.Vector2(0.28, 0.055),
        new THREE.Vector2(0.34, 0.055),
        new THREE.Vector2(0.365, 0.088),
        // Graceful convex stoneware belly
        new THREE.Vector2(0.45, 0.17),
        new THREE.Vector2(0.54, 0.29),
        new THREE.Vector2(0.605, 0.43),
        new THREE.Vector2(0.648, 0.58),
        new THREE.Vector2(0.674, 0.695),
        // Beveled outer lip -> rounded rim crest -> inner lip
        new THREE.Vector2(0.668, 0.722),
        new THREE.Vector2(0.638, 0.734),
        new THREE.Vector2(0.605, 0.722),
        // Smooth inner extraction cavity (at y=0.535, r ~= 0.562)
        new THREE.Vector2(0.584, 0.63),
        new THREE.Vector2(0.562, 0.535),
        new THREE.Vector2(0.522, 0.41),
        new THREE.Vector2(0.45, 0.28),
        new THREE.Vector2(0.32, 0.175),
        new THREE.Vector2(0.18, 0.14),
        new THREE.Vector2(0.0, 0.135),
      ];
      const cupGeo = new THREE.LatheGeometry(cupPoints, 96);
      cupGeo.computeVertexNormals();

      // Artisanal saucer with recessed well & flared rim
      const saucerPoints: THREE.Vector2[] = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.48, 0.0),
        new THREE.Vector2(0.56, 0.018),
        new THREE.Vector2(0.86, 0.068),
        new THREE.Vector2(1.12, 0.135),
        new THREE.Vector2(1.215, 0.165),
        new THREE.Vector2(1.23, 0.178),
        new THREE.Vector2(1.205, 0.188),
        new THREE.Vector2(1.09, 0.16),
        new THREE.Vector2(0.82, 0.104),
        new THREE.Vector2(0.52, 0.068),
        // Recessed cup well seat
        new THREE.Vector2(0.41, 0.065),
        new THREE.Vector2(0.36, 0.052),
        new THREE.Vector2(0.0, 0.052),
      ];
      const saucerGeo = new THREE.LatheGeometry(saucerPoints, 96);
      saucerGeo.computeVertexNormals();

      // Ergonomic sculpted ear handle via CatmullRomCurve3
      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.58, 0.57, 0),
        new THREE.Vector3(0.83, 0.61, 0),
        new THREE.Vector3(0.99, 0.50, 0),
        new THREE.Vector3(0.94, 0.34, 0),
        new THREE.Vector3(0.75, 0.25, 0),
        new THREE.Vector3(0.48, 0.22, 0),
      ]);
      const handleGeo = new THREE.TubeGeometry(handleCurve, 56, 0.052, 20, false);
      // Slightly compress Z for a refined flat-strap artisanal handle feel
      handleGeo.scale(1, 1, 0.78);
      handleGeo.computeVertexNormals();

      // Metallic copper-gold rim trim on cup & saucer
      const cupRimGeo = new THREE.TorusGeometry(0.638, 0.011, 18, 96);
      cupRimGeo.rotateX(Math.PI / 2);

      const saucerRimGeo = new THREE.TorusGeometry(1.216, 0.0085, 16, 96);
      saucerRimGeo.rotateX(Math.PI / 2);

      return {
        cupGeometry: cupGeo,
        saucerGeometry: saucerGeo,
        handleGeometry: handleGeo,
        cupRimGeometry: cupRimGeo,
        saucerRimGeometry: saucerRimGeo,
      };
    }, []);

  const cremaMaterial = useMemo(() => createCremaMaterial(), []);
  cremaMatRef.current = cremaMaterial;

  useEffect(() => {
    return () => {
      cupGeometry.dispose();
      saucerGeometry.dispose();
      handleGeometry.dispose();
      cupRimGeometry.dispose();
      saucerRimGeometry.dispose();
      cremaMaterial.dispose();
    };
  }, [
    cupGeometry,
    saucerGeometry,
    handleGeometry,
    cupRimGeometry,
    saucerRimGeometry,
    cremaMaterial,
  ]);

  useFrame((_, delta) => {
    const mat = cremaMatRef.current;
    if (!mat) return;
    const { roastLevel, reducedMotion } = useExperienceStore.getState();
    mat.uniforms.uRoastLevel.value = THREE.MathUtils.lerp(
      mat.uniforms.uRoastLevel.value,
      roastLevel,
      0.08,
    );
    if (!reducedMotion) {
      mat.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  return (
    <group name="espresso-ritual-vessel">
      {/* Matte basalt stoneware saucer */}
      <mesh
        geometry={saucerGeometry}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={stoneware.map}
          roughnessMap={stoneware.roughnessMap}
          bumpMap={stoneware.bumpMap}
          bumpScale={0.0045}
          color="#231c19"
          roughness={0.78}
          metalness={0.08}
        />
      </mesh>

      {/* Saucer copper-gold lip trim */}
      <mesh geometry={saucerRimGeometry} position={[0, 0.182, 0]}>
        <meshStandardMaterial
          color="#D4A373"
          roughness={0.22}
          metalness={0.92}
        />
      </mesh>

      {/* Matte basalt stoneware espresso cup body */}
      <mesh
        geometry={cupGeometry}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={stoneware.map}
          roughnessMap={stoneware.roughnessMap}
          bumpMap={stoneware.bumpMap}
          bumpScale={0.0055}
          color="#221b18"
          roughness={0.74}
          metalness={0.09}
        />
      </mesh>

      {/* Cup ergonomic ear handle */}
      <mesh
        geometry={handleGeometry}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={stoneware.map}
          roughnessMap={stoneware.roughnessMap}
          bumpMap={stoneware.bumpMap}
          bumpScale={0.0045}
          color="#221b18"
          roughness={0.74}
          metalness={0.09}
        />
      </mesh>

      {/* Cup 18k copper-gold beveled rim */}
      <mesh geometry={cupRimGeometry} position={[0, 0.731, 0]}>
        <meshStandardMaterial
          color="#D4A373"
          roughness={0.19}
          metalness={0.94}
        />
      </mesh>

      {/* Inner dark espresso rim meniscus liner beneath crema */}
      <mesh position={[0, CREMA_Y - 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[CREMA_RADIUS - 0.01, 64]} />
        <meshBasicMaterial color="#120703" />
      </mesh>

      {/* Swirling tiger-striped espresso crema surface */}
      <mesh
        position={[0, CREMA_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={cremaMaterial}
        receiveShadow
      >
        <circleGeometry args={[CREMA_RADIUS, 96]} />
      </mesh>
    </group>
  );
}

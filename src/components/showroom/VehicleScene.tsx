"use client";

import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { useEffect, useMemo, useRef, useState } from "react";
import { BufferGeometry, Float32BufferAttribute, DoubleSide } from "three";
import type { OrbitControls as OrbitAPI } from "three-stdlib";
import styles from "./showroom.module.css";

const orbitStart: [number, number, number] = [5.3, 2.65, 5.8];
const orbitSide: [number, number, number] = [0, 2.2, 7.15];
const orbitRear: [number, number, number] = [-5.3, 2.65, 5.8];
type Section = readonly [
  x: number,
  width: number,
  bottom: number,
  shoulder: number,
  top: number,
  roofWidth: number,
];

function shell(sections: readonly Section[]) {
  const data: number[] = [];
  const corners = sections.map(([x, w, bottom, shoulder, top, roof]) => [
    [x, bottom, -w * 0.87],
    [x, shoulder, -w],
    [x, top, -roof],
    [x, top, roof],
    [x, shoulder, w],
    [x, bottom, w * 0.87],
  ]);
  for (let i = 1; i < corners.length; i++) {
    for (let j = 0; j < 6; j++) {
      const next = (j + 1) % 6,
        a = corners[i - 1][j],
        b = corners[i][j],
        c = corners[i][next],
        d = corners[i - 1][next];
      data.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  for (const edges of [corners[0], corners.at(-1)!])
    for (let j = 1; j < edges.length - 1; j++)
      data.push(...edges[0], ...edges[j], ...edges[j + 1]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(data, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function ConceptCar() {
  const body = useMemo(
    () =>
      shell([
        [-2.25, 0.82, 0.52, 0.77, 0.82, 0.62],
        [-2.07, 1.0, 0.44, 0.92, 1.02, 0.8],
        [-1.45, 1.04, 0.43, 1.03, 1.16, 0.93],
        [-0.85, 1.02, 0.43, 1.06, 1.17, 0.88],
        [0.35, 1.02, 0.43, 1.06, 1.13, 0.88],
        [1.3, 1.03, 0.43, 1.02, 1.1, 0.86],
        [2.08, 0.98, 0.49, 0.86, 0.98, 0.8],
        [2.24, 0.86, 0.55, 0.76, 0.83, 0.64],
      ]),
    [],
  );
  const cabin = useMemo(
    () =>
      shell([
        [-1.42, 0.89, 1.02, 1.11, 1.16, 0.76],
        [-0.99, 0.91, 1.04, 1.3, 1.58, 0.69],
        [-0.62, 0.87, 1.06, 1.34, 1.68, 0.72],
        [0.22, 0.86, 1.06, 1.34, 1.65, 0.72],
        [0.59, 0.86, 1.04, 1.24, 1.51, 0.68],
        [1.29, 0.89, 0.99, 1.08, 1.13, 0.74],
      ]),
    [],
  );
  useEffect(
    () => () => {
      body.dispose();
      cabin.dispose();
    },
    [body, cabin],
  );

  return (
    <group>
      <mesh geometry={body}>
        <meshStandardMaterial
          color="#8fa5a1"
          metalness={0.46}
          roughness={0.38}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={cabin}>
        <meshStandardMaterial
          color="#173b38"
          metalness={0.38}
          roughness={0.23}
          side={DoubleSide}
        />
      </mesh>
      {[-1.39, 1.42].flatMap((x) =>
        [-0.98, 0.98].map((z) => (
          <group key={`${x}:${z}`} position={[x, 0.48, z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.48, 0.48, 0.28, 28]} />
              <meshStandardMaterial color="#171d20" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0, Math.sign(z) * 0.15]}>
              <circleGeometry args={[0.36, 25]} />
              <meshStandardMaterial
                color="#bcc6c0"
                metalness={0.55}
                roughness={0.33}
                side={DoubleSide}
              />
            </mesh>
            <mesh position={[0, 0, Math.sign(z) * 0.16]}>
              <ringGeometry args={[0.2, 0.32, 20]} />
              <meshStandardMaterial color="#323c3e" side={DoubleSide} />
            </mesh>
          </group>
        )),
      )}
      {[-0.63, 0.63].map((z) => (
        <group key={z}>
          <mesh position={[2.2, 0.83, z]} rotation={[0, 0, 0.15]}>
            <boxGeometry args={[0.075, 0.08, 0.42]} />
            <meshStandardMaterial
              color="#e0ffee"
              emissive="#b4f0dd"
              emissiveIntensity={1.0}
            />
          </mesh>
          <mesh position={[-2.18, 0.82, z]}>
            <boxGeometry args={[0.073, 0.081, 0.4]} />
            <meshStandardMaterial
              color="#e85152"
              emissive="#e31924"
              emissiveIntensity={0.8}
            />
          </mesh>
          <mesh position={[0.45, 1.26, z * 1.49]}>
            <boxGeometry args={[0.25, 0.11, 0.23]} />
            <meshStandardMaterial color="#687f82" roughness={0.35} />
          </mesh>
        </group>
      ))}
      <mesh position={[2.19, 0.63, 0]}>
        <boxGeometry args={[0.08, 0.19, 1.0]} />
        <meshStandardMaterial color="#242f31" />
      </mesh>
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[3.08, 3.12, 0.15, 64]} />
        <meshStandardMaterial color="#243a36" roughness={0.62} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.17, 0]}>
        <ringGeometry args={[2.96, 2.985, 80]} />
        <meshBasicMaterial color="#90cbb2" side={DoubleSide} />
      </mesh>
    </group>
  );
}

function View({
  view,
  onContextLost,
}: {
  view: [number, number, number];
  onContextLost: () => void;
}) {
  const control = useRef<OrbitAPI>(null);
  const { camera, invalidate, gl } = useThree();
  useFrame(({ gl: renderer }) => {
    const canvas = renderer.domElement;
    if (!canvas.hasAttribute("data-scene-ready")) {
      canvas.setAttribute("data-scene-ready", "true");
    }
  });
  useEffect(() => {
    camera.position.set(...view);
    control.current?.target.set(0, 0.68, 0);
    control.current?.update();
    invalidate();
  }, [camera, invalidate, view]);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onContextLost);
    return () => canvas.removeEventListener("webglcontextlost", onContextLost);
  }, [gl, onContextLost]);
  return (
    <>
      <color attach="background" args={["#13231f"]} />
      <ambientLight intensity={1.15} />
      <hemisphereLight args={["#e2fff1", "#67716e", 1.8]} />
      <directionalLight position={[3, 6, 3]} color="#fff0cf" intensity={2.9} />
      <directionalLight
        position={[-3, 3, -4]}
        color="#71e0cf"
        intensity={2.05}
      />
      <ConceptCar />
      <OrbitControls
        ref={control}
        enablePan={false}
        enableZoom={false}
        enableDamping={false}
        minPolarAngle={0.65}
        maxPolarAngle={1.55}
        rotateSpeed={0.64}
      />
    </>
  );
}
export function VehicleScene({
  reset,
  onContextLost,
}: {
  reset: number;
  onContextLost: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [lowPower] = useState(
    () =>
      matchMedia("(pointer: coarse)").matches ||
      (navigator.hardwareConcurrency || 8) <= 4,
  );
  const [visible, setVisible] = useState(true);
  const [choice, setChoice] = useState({ reset, view: orbitStart });
  const selectedView = choice.reset === reset ? choice.view : orbitStart;
  useEffect(() => {
    const element = stage.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className={styles.canvasWrap} ref={stage}>
      {visible && (
        <div aria-hidden="true" className={styles.canvas}>
          <Canvas
            key={reset}
            camera={{ position: orbitStart, fov: 39 }}
            dpr={lowPower ? [1, 1.15] : [1, 1.5]}
            frameloop="demand"
            gl={{ powerPreference: "low-power", antialias: !lowPower }}
            fallback={null}
          >
            <View view={selectedView} onContextLost={onContextLost} />
          </Canvas>
        </div>
      )}
      <div className={styles.viewButtons} aria-label="3D camera presets">
        {(
          [
            ["Front", orbitStart],
            ["Side", orbitSide],
            ["Rear", orbitRear],
          ] as const
        ).map(([label, view]) => (
          <button
            key={label}
            type="button"
            className="button button-outline"
            aria-pressed={view === selectedView}
            onClick={() => setChoice({ reset, view })}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

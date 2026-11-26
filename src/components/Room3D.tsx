import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer, RoundedBox, ContactShadows, Float } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";

export type Env3D = "rain" | "sakura" | "library" | "night";
/* Illustration palette: fixed scene colours, not UI tokens. */
const CFG: Record<Env3D, { sky: [string, string]; wall: string; floor: string; lamp: number; ambient: number; particle: "rain" | "petal" | "star" | null }> = {
  rain: { sky: ["#8A9BB0", "#B9C3CF"], wall: "#E9DCCB", floor: "#B07A52", lamp: 6, ambient: 0.55, particle: "rain" },
  sakura: { sky: ["#BFE0F5", "#FBE3EE"], wall: "#FBEEF2", floor: "#C99A78", lamp: 3, ambient: 0.8, particle: "petal" },
  library: { sky: ["#F7D9A8", "#F2B98A"], wall: "#8A5E44", floor: "#6E4733", lamp: 8, ambient: 0.5, particle: null },
  night: { sky: ["#141A3A", "#2B2F5E"], wall: "#3A3355", floor: "#4A3A33", lamp: 10, ambient: 0.25, particle: "star" },
};
const BOOKS = ["#F3C6D5", "#CFC0EA", "#C6DCC6", "#EFE0C4", "#E7A9A0", "#CFC0EA", "#F3C6D5"];

function skyTexture(a: string, b: string) {
  const c = document.createElement("canvas"); c.width = 4; c.height = 128;
  const g = c.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function woodTexture(base: string) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + (i % 3) * 0.03})`; g.fillRect(0, i * 16, 256, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function Particles({ kind }: { kind: "rain" | "petal" | "star" }) {
  const n = kind === "star" ? 60 : 120;
  const ref = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => Array.from({ length: n }, () => ({ x: (Math.random() - 0.5) * 3.2, y: Math.random() * 2.2, s: 0.5 + Math.random() })), [n]);
  const m = useMemo(() => new THREE.Object3D(), []);
  useFrame((st, d) => {
    const dt = Math.min(d, 0.05); const t = st.clock.elapsedTime;
    pts.forEach((p, i) => {
      if (kind === "rain") p.y -= dt * 3 * p.s; else if (kind === "petal") { p.y -= dt * 0.35 * p.s; p.x += Math.sin(t + i) * dt * 0.2; }
      if (p.y < 0) p.y = 2.2;
      m.position.set(p.x, p.y - 1.1, 0);
      m.rotation.set(kind === "petal" ? t + i : 0, 0, kind === "petal" ? t * 0.7 + i : 0);
      const tw = kind === "star" ? 0.6 + 0.4 * Math.sin(t * 2 + i) : 1;
      m.scale.set(tw, tw, tw); m.updateMatrix(); ref.current?.setMatrixAt(i, m.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} position={[0, 2.4, -2.92]}>
      {kind === "rain" ? <boxGeometry args={[0.008, 0.12, 0.008]} /> : kind === "petal" ? <circleGeometry args={[0.035, 6]} /> : <sphereGeometry args={[0.015, 6, 6]} />}
      <meshBasicMaterial color={kind === "rain" ? "#DDE6F0" : kind === "petal" ? "#F6B8CF" : "#FFF6D0"} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

function Steam() {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => ref.current?.children.forEach((c, i) => { const k = (s.clock.elapsedTime * 0.5 + i / 3) % 1; c.position.y = k * 0.35; (c as THREE.Mesh).scale.setScalar(0.6 + k); ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - k); }));
  return <group ref={ref} position={[0.75, 0.98, 0.25]}>{[0, 1, 2].map((i) => <mesh key={i}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.3} /></mesh>)}</group>;
}


const SKIN = "#F6D3BE", HAIR = "#4A2E2A", TOP = "#F3B6CC", SKIRT = "#B9A6E0";
/** Low-poly chair and a girl sitting behind the desk, reading and writing. */
function StudyGirl() {
  const body = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (body.current) body.current.position.y = Math.sin(t * 1.6) * 0.006;
    if (hand.current) { hand.current.position.x = 0.16 + Math.sin(t * 3) * 0.03; hand.current.position.z = 0.38 + Math.cos(t * 6) * 0.01; }
    if (head.current) head.current.rotation.set(0.35 + Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.4) * 0.12, 0);
  });
  const M = (c: string) => <meshStandardMaterial flatShading color={c} />;
  return (
    <group position={[0, 0, -0.85]}>
      {/* chair */}
      <RoundedBox args={[0.55, 0.06, 0.5]} radius={0.02} position={[0, 0.48, 0]} castShadow>{M("#C48C61")}</RoundedBox>
      <RoundedBox args={[0.55, 0.55, 0.06]} radius={0.02} position={[0, 0.8, -0.24]} castShadow>{M("#C48C61")}</RoundedBox>
      <RoundedBox args={[0.45, 0.08, 0.4]} radius={0.04} position={[0, 0.54, 0.02]}>{M("#F7D7E5")}</RoundedBox>
      {[[-0.24, -0.21], [0.24, -0.21], [-0.24, 0.21], [0.24, 0.21]].map(([x, z], i) => <mesh key={i} position={[x!, 0.23, z!]} castShadow><boxGeometry args={[0.05, 0.46, 0.05]} />{M("#8C5C3C")}</mesh>)}
      <group ref={body}>
        {/* legs */}
        {[-0.09, 0.09].map((x) => <group key={x}>
          <mesh position={[x, 0.62, 0.17]} castShadow><boxGeometry args={[0.13, 0.12, 0.36]} />{M(SKIRT)}</mesh>
          <mesh position={[x, 0.35, 0.36]} castShadow><cylinderGeometry args={[0.045, 0.04, 0.5, 6]} />{M(SKIN)}</mesh>
          <mesh position={[x, 0.08, 0.4]} castShadow><boxGeometry args={[0.1, 0.07, 0.16]} />{M("#FFF6EE")}</mesh>
        </group>)}
        {/* torso */}
        <mesh position={[0, 0.82, 0.02]} rotation-x={0.12} castShadow><cylinderGeometry args={[0.13, 0.17, 0.42, 7]} />{M(TOP)}</mesh>
        {/* arms reaching to the desk */}
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.17, 0.83, 0.2]} rotation={[1.2, 0, sd * -0.25]} castShadow><cylinderGeometry args={[0.04, 0.035, 0.36, 6]} />{M(TOP)}</mesh>)}
        <mesh position={[-0.15, 0.9, 0.4]}><icosahedronGeometry args={[0.04, 0]} />{M(SKIN)}</mesh>
        <group ref={hand} position={[0.16, 0.9, 0.38]}>
          <mesh><icosahedronGeometry args={[0.04, 0]} />{M(SKIN)}</mesh>
          <mesh position={[0, 0.03, 0.03]} rotation-x={0.6}><cylinderGeometry args={[0.008, 0.008, 0.16, 5]} />{M("#CD7B9C")}</mesh>
        </group>
        {/* head */}
        <group ref={head} position={[0, 1.15, 0.05]}>
          <mesh castShadow><icosahedronGeometry args={[0.15, 1]} />{M(SKIN)}</mesh>
          <mesh position={[0, 0.03, -0.03]} scale={[1.08, 1.05, 1.08]}><icosahedronGeometry args={[0.15, 1]} />{M(HAIR)}</mesh>
          <mesh position={[0, 0.17, -0.06]} castShadow><icosahedronGeometry args={[0.08, 0]} />{M(HAIR)}</mesh>
          <mesh position={[0, 0.235, -0.07]}><torusGeometry args={[0.04, 0.012, 4, 8]} />{M("#F3B6CC")}</mesh>
          {/* face (cut out from the hair front) */}
          <mesh position={[0, -0.02, 0.09]}><icosahedronGeometry args={[0.1, 1]} />{M(SKIN)}</mesh>
          {[-0.05, 0.05].map((x) => <mesh key={x} position={[x, -0.01, 0.185]}><sphereGeometry args={[0.016, 6, 6]} /><meshBasicMaterial color="#2A1B1E" /></mesh>)}
          {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, -0.05, 0.17]}><sphereGeometry args={[0.022, 6, 6]} /><meshBasicMaterial color="#F4A6B8" transparent opacity={0.8} /></mesh>)}
          <mesh position={[0, -0.065, 0.185]} rotation-z={Math.PI}><torusGeometry args={[0.018, 0.005, 4, 8, Math.PI]} /><meshBasicMaterial color="#B5546E" /></mesh>
        </group>
      </group>
    </group>
  );
}

/** Warm fairy lights strung across the back wall. */
function FairyLights() {
  const ref = useRef<THREE.Group>(null);
  const cols = ["#FFE3A3", "#F7C1D6", "#D9CCF5", "#FFE3A3"];
  useFrame((s) => ref.current?.children.forEach((c, i) => { const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial; m.opacity = 0.65 + 0.35 * Math.sin(s.clock.elapsedTime * 2 + i); }));
  return <group ref={ref}>{Array.from({ length: 22 }, (_, i) => { const x = -3.3 + i * 0.32; return <mesh key={i} position={[x, 3.75 - Math.sin((i / 21) * Math.PI) * 0.25, -2.9]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color={cols[i % 4] ?? "#FFE3A3"} transparent /></mesh>; })}</group>;
}

function RoomScene({ env }: { env: Env3D }) {
  const c = CFG[env];
  const sky = useMemo(() => skyTexture(c.sky[0], c.sky[1]), [c]);
  const wood = useMemo(() => woodTexture(c.floor), [c]);
  const deskWood = useMemo(() => woodTexture("#B07A52"), []);
  return (
    <>
      <ambientLight intensity={c.ambient} />
      <directionalLight position={[2, 4, 3]} intensity={0.8} castShadow />
      <Environment resolution={64}>
        <Lightformer intensity={1.5} position={[0, 5, 0]} scale={[10, 10, 1]} />
        <Lightformer intensity={0.8} color="#F7D7E5" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
      </Environment>
      {/* floor + walls */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[8, 8]} /><meshStandardMaterial flatShading map={wood} /></mesh>
      <mesh position={[0, 2, -3]}><planeGeometry args={[8, 4]} /><meshStandardMaterial flatShading color={c.wall} /></mesh>
      <mesh position={[-3.5, 2, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[8, 4]} /><meshStandardMaterial flatShading color={c.wall} /></mesh>
      {/* window */}
      <mesh position={[0, 2.4, -2.97]}><planeGeometry args={[3.2, 2.2]} /><meshBasicMaterial map={sky} /></mesh>
      {[[-1.65, 2.4, 0.1, 2.4], [1.65, 2.4, 0.1, 2.4], [0, 2.4, 0.06, 2.2]].map(([x, y, w, h], i) => <mesh key={i} position={[x!, y!, -2.94]}><boxGeometry args={[w!, h!, 0.08]} /><meshStandardMaterial flatShading color="#F4ECE1" /></mesh>)}
      {[1.25, 3.55, 2.4].map((y, i) => <mesh key={i} position={[0, y, -2.94]}><boxGeometry args={[3.4, i === 2 ? 0.06 : 0.1, i === 2 ? 0.08 : 0.2]} /><meshStandardMaterial flatShading color="#F4ECE1" /></mesh>)}
      {c.particle && <Particles kind={c.particle} />}
      {env === "night" && <mesh position={[1, 3.1, -2.95]}><circleGeometry args={[0.18, 24]} /><meshBasicMaterial color="#FFF3C4" /></mesh>}
      {/* bookshelf */}
      <group position={[-3.3, 0, -1.2]} rotation-y={Math.PI / 2}>
        <RoundedBox args={[1.6, 2.6, 0.5]} radius={0.04} position={[0, 1.3, 0]} castShadow><meshStandardMaterial flatShading color="#7A5238" /></RoundedBox>
        {[0.6, 1.3, 2.0].map((y) => BOOKS.map((col, i) => <mesh key={`${y}${i}`} position={[-0.6 + i * 0.19, y + 0.17 + (i % 2) * 0.02, 0.15]} castShadow><boxGeometry args={[0.14, 0.34 + (i % 3) * 0.05, 0.3]} /><meshStandardMaterial flatShading color={col} /></mesh>))}
      </group>
      {/* desk */}
      <RoundedBox args={[2.6, 0.1, 1.2]} radius={0.03} position={[0, 0.8, 0]} castShadow receiveShadow><meshStandardMaterial flatShading map={deskWood} /></RoundedBox>
      {[[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]].map(([x, z], i) => <mesh key={i} position={[x!, 0.38, z!]} castShadow><boxGeometry args={[0.08, 0.76, 0.08]} /><meshStandardMaterial flatShading color="#8C5C3C" /></mesh>)}
      {/* lamp */}
      <group position={[-0.9, 0.85, -0.2]}>
        <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.15, 0.18, 0.04, 24]} /><meshStandardMaterial flatShading color="#5B3C28" /></mesh>
        <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.015, 0.015, 0.56]} /><meshStandardMaterial flatShading color="#5B3C28" /></mesh>
        <mesh position={[0, 0.62, 0]}><coneGeometry args={[0.26, 0.28, 8, 1, true]} /><meshStandardMaterial flatShading color="#F6C9A0" emissive="#FFD99A" emissiveIntensity={0.6} side={THREE.DoubleSide} /></mesh>
        <pointLight position={[0, 0.5, 0]} intensity={c.lamp} distance={4} color="#FFD99A" castShadow />
      </group>
      {/* open book, mug, plant */}
      <mesh position={[0, 0.86, 0.1]} rotation-y={0.2}><boxGeometry args={[0.7, 0.02, 0.45]} /><meshStandardMaterial flatShading color="#FFF6EE" /></mesh>
      <mesh position={[0.75, 0.93, 0.25]} castShadow><cylinderGeometry args={[0.09, 0.08, 0.16, 8]} /><meshStandardMaterial flatShading color="#FFF6EE" /></mesh>
      <Steam />
      <group position={[1.05, 0.85, -0.35]}>
        <mesh position={[0, 0.1, 0]} castShadow><cylinderGeometry args={[0.13, 0.1, 0.2, 7]} /><meshStandardMaterial flatShading color="#D9A382" /></mesh>
        {["#7FA77A", "#93BB8C", "#6F9D6A", "#7FA77A", "#93BB8C"].map((col, i) => <Float key={i} speed={1.5} floatIntensity={0.05} rotationIntensity={0.2}><mesh position={[Math.cos(i * 1.3) * 0.09, 0.3 + (i % 2) * 0.08, Math.sin(i * 1.3) * 0.09]} rotation={[0.4, i, 0.5]} castShadow><icosahedronGeometry args={[0.1, 0]} /><meshStandardMaterial flatShading color={col} /></mesh></Float>)}
      </group>
      <StudyGirl />
      <FairyLights />
      {/* wall frames */}
      {[[2.3, 2.6, "#F7D7E5"], [2.9, 2.2, "#DCE9DC"], [2.45, 1.85, "#E1D9F2"]].map(([x, y, col], i) => <group key={i} position={[x as number, y as number, -2.95]}><mesh><boxGeometry args={[0.42, 0.32, 0.03]} /><meshStandardMaterial flatShading color="#F4ECE1" /></mesh><mesh position={[0, 0, 0.02]}><planeGeometry args={[0.34, 0.24]} /><meshStandardMaterial flatShading color={col as string} /></mesh></group>)}
      {/* floor plant & pouf */}
      <group position={[2.4, 0, -1.8]}>
        <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.22, 0.17, 0.4, 7]} /><meshStandardMaterial flatShading color="#E9D6C0" /></mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i) * 0.12, 0.6 + (i % 3) * 0.15, Math.sin(i) * 0.12]} rotation={[i, i * 2, 0.3]} castShadow><icosahedronGeometry args={[0.16, 0]} /><meshStandardMaterial flatShading color={i % 2 ? "#7FA77A" : "#6F9D6A"} /></mesh>)}
      </group>
      <mesh position={[1.7, 0.18, 1.3]} castShadow><cylinderGeometry args={[0.3, 0.32, 0.36, 8]} /><meshStandardMaterial flatShading color="#E1D9F2" /></mesh>
      {/* rug */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 1.4]}><circleGeometry args={[1.3, 8]} /><meshStandardMaterial flatShading color="#F7D7E5" /></mesh>
      <ContactShadows position={[0, 0.015, 0]} opacity={0.35} scale={8} blur={2.5} far={2} />
    </>
  );
}

export default function Room3D({ env, full = false }: { env: Env3D; full?: boolean }) {
  const [ready, setReady] = useState(false);
  return (
    <div className={`relative overflow-hidden ${full ? "h-full w-full" : "aspect-[16/10] rounded-[var(--radius)] shadow-[var(--shadow-soft)]"}`} data-scene-ready={ready ? "" : undefined}>
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [1.8, 1.9, 3.6], fov: 45 }} onCreated={() => requestAnimationFrame(() => setReady(true))}>
        <RoomScene env={env} />
        <OrbitControls target={[0, 1.1, -0.6]} enablePan={false} minDistance={2.5} maxDistance={6.5} minPolarAngle={0.6} maxPolarAngle={1.45} minAzimuthAngle={-0.9} maxAzimuthAngle={0.9} autoRotate autoRotateSpeed={0.4} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-background/70 px-3 py-1 text-xs text-muted-foreground">Drag to look around · scroll to zoom</div>
    </div>
  );
}

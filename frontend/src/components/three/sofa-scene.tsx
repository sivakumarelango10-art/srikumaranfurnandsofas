'use client';

import { ContactShadows, Environment, Html, Lightformer, Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  Color,
  type MeshPhysicalMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  RepeatWrapping,
  Spherical,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three';
import { buildSofa, type BuiltSofa } from '@/lib/sofa/geometry';
import { cushionHex, type FabricSlug, findColour, type SofaDesign } from '@/lib/sofa/options';
import { legFinishes, surfaces } from '@/lib/sofa/surfaces';

export type View = 'corner' | 'front' | 'side' | 'back' | 'top';

/** Angles as [around, down from straight above], in radians. */
const angles: Record<View, [number, number]> = {
  corner: [-0.6, 1.2],
  front: [0, 1.36],
  side: [-Math.PI / 2, 1.36],
  back: [Math.PI - 0.5, 1.2],
  top: [0, 0.06],
};
const FIELD_OF_VIEW = 28;

/**
 * How much of a movement to make in one frame. Frames are only drawn on request, so the first one after a rest
 * counts the whole rest and would jump. After it, slow devices take bigger steps, so they finish just as soon.
 */
const ease = (delta: number, speed: number, first: boolean) => 1 - Math.exp(-Math.min(delta, first ? 1 / 30 : 1 / 3) * speed);

const textures = new Map<string, Promise<Texture>>();
const loadTexture = (file: string, tile: number, isColour = false) => {
  const known = textures.get(file);
  if (known) return known;
  const loading = new TextureLoader().loadAsync(`/fabrics/${file}.webp`).then((texture) => {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(1 / tile, 1 / tile);
    texture.anisotropy = 8;
    if (isColour) texture.colorSpace = SRGBColorSpace;
    return texture;
  });
  textures.set(file, loading);
  // A failed download may be tried again the next time the fabric is chosen.
  loading.catch(() => textures.delete(file));
  return loading;
};

interface Weave {
  fabric: FabricSlug;
  relief: Texture;
  nap: Texture | null;
}

/** The surface of a fabric once it has arrived. Until then the previous one stays on. Undefined means still waiting for the first. */
function useWeave(fabric: FabricSlug): Weave | null | undefined {
  const [weave, setWeave] = useState<Weave | null>();
  useEffect(() => {
    let wanted = true;
    const { tile, nap } = surfaces[fabric];
    Promise.all([loadTexture(fabric, tile), nap ? loadTexture('nap', 0.9, true) : null])
      .then(([relief, napTexture]) => wanted && setWeave({ fabric, relief, nap: napTexture }))
      .catch((error: unknown) => {
        console.error(`The ${fabric} texture did not load, so the sofa is shown plain.`, error);
        if (wanted) setWeave(null);
      });
    return () => {
      wanted = false;
    };
  }, [fabric]);
  return weave;
}

function Cloth({ weave, hex }: { weave: Weave | null; hex: string }) {
  const material = useRef<MeshPhysicalMaterial>(null);
  const invalidate = useThree((state) => state.invalidate);
  const surface = surfaces[weave?.fabric ?? 'velvet'];
  const brighten = weave?.nap ? 1.27 : 1; // makes up for the average tone of the nap picture
  const target = useMemo(() => new Color(hex).multiplyScalar(brighten), [hex, brighten]);
  const sheen = useMemo(() => new Color(hex).multiplyScalar(1.6), [hex]);
  const [start] = useState(() => target.clone());
  const resting = useRef(true);

  useEffect(() => invalidate(), [invalidate, target, weave]);
  useFrame((_, delta) => {
    const colour = material.current?.color;
    if (!colour || colour.equals(target)) {
      resting.current = true;
      return;
    }
    colour.lerp(target, ease(delta, 7, resting.current));
    resting.current = false;
    const { r, g, b } = colour;
    if (Math.abs(r - target.r) + Math.abs(g - target.g) + Math.abs(b - target.b) < 0.002) colour.copy(target);
    invalidate();
  });

  return (
    <meshPhysicalMaterial
      key={weave?.fabric ?? 'plain'}
      ref={material}
      color={start}
      vertexColors
      map={weave?.nap ?? null}
      normalMap={weave?.relief ?? null}
      normalScale={[surface.relief, surface.relief]}
      roughness={surface.roughness}
      sheen={surface.sheen * 0.4}
      sheenColor={sheen}
      sheenRoughness={0.4}
      clearcoat={surface.polish}
      clearcoatRoughness={0.35}
    />
  );
}

/** Prepares the drawing in the background, once the sofa is there. Done while drawing, it would freeze a phone for a moment. */
function Prepare({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let wanted = true;
    gl.compileAsync(scene, camera).then(() => wanted && onDone());
    return () => {
      wanted = false;
    };
  }, [gl, scene, camera, onDone]);
  return null;
}

/** Draws the first picture, and says when it is on the screen. */
function FirstPicture({ onReady }: { onReady: () => void }) {
  const invalidate = useThree((state) => state.invalidate);
  const drawn = useRef(false);
  useEffect(() => invalidate(), [invalidate]);
  useFrame(() => {
    if (drawn.current) return;
    drawn.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

function Sofa({ design, sofa, onPrepared }: { design: SofaDesign; sofa: BuiltSofa; onPrepared: () => void }) {
  const weave = useWeave(design.fabric);
  const velvet = useWeave('velvet');
  const { fabric, piping, accent, legs } = sofa.parts;
  const hex = findColour(design.fabric, design.colour).hex;
  const finish = legFinishes[design.leg];
  // A plain sofa first would have to be prepared as well, only to be replaced a moment later.
  if (weave === undefined || velvet === undefined) return null;
  return (
    <>
      <Prepare onDone={onPrepared} />
      <mesh geometry={fabric} castShadow receiveShadow>
        <Cloth weave={weave} hex={hex} />
      </mesh>
      <mesh geometry={piping} castShadow receiveShadow>
        <Cloth weave={weave} hex={hex} />
      </mesh>
      {accent && (
        <mesh geometry={accent} castShadow receiveShadow>
          <Cloth weave={velvet} hex={cushionHex(design)} />
        </mesh>
      )}
      {legs && (
        <mesh geometry={legs} castShadow>
          <meshStandardMaterial color={finish.hex} roughness={finish.roughness} metalness={finish.metalness} />
        </mesh>
      )}
    </>
  );
}

function Measure({ from, to, tick, label }: { from: Vector3; to: Vector3; tick: Vector3; label: string }) {
  const end = (point: Vector3) => [point.clone().sub(tick), point.clone().add(tick)] as [Vector3, Vector3];
  return (
    <>
      {[[from, to] as [Vector3, Vector3], end(from), end(to)].map((points, i) => (
        <Line key={i} points={points} color="#8a5d1e" lineWidth={1.5} />
      ))}
      <Html position={from.clone().lerp(to, 0.5)} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span aria-hidden="true" className="bg-ivory px-2 py-0.5 text-sm whitespace-nowrap text-teal tabular-nums">
          {label}
        </span>
      </Html>
    </>
  );
}

function Sizes({ design, size }: { design: SofaDesign; size: BuiltSofa['size'] }) {
  const half = size.width / 2;
  const front = size.front + 0.22;
  const outside = (design.sideOn === 'left' ? -1 : 1) * (half + 0.22);
  return (
    <>
      <Measure from={new Vector3(-half, 0.01, front)} to={new Vector3(half, 0.01, front)} tick={new Vector3(0, 0, 0.06)} label={`${design.width} cm`} />
      {design.side > 0 && (
        <Measure from={new Vector3(outside, 0.01, size.back)} to={new Vector3(outside, 0.01, size.front)} tick={new Vector3(0.06, 0, 0)} label={`${design.side} cm`} />
      )}
    </>
  );
}

interface RigProps {
  view: View;
  /** Changes each time a view is asked for, so asking for the same one again still works. */
  request: number;
  /** Width, in metres, that must fit in the picture. */
  span: number;
  centre: number;
  /** Height of the sofa, in metres. */
  height: number;
  zoom: number;
  mirrored: boolean;
  still: boolean;
}

/** Glides the camera to the chosen view. Dragging takes over at once. */
function Rig({ view, request, span, centre, height, zoom, mirrored, still }: RigProps) {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / state.size.height);
  const invalidate = useThree((state) => state.invalidate);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const goal = useRef<Spherical>(null);
  const asked = useRef<string>(null);
  const resting = useRef(true);
  const target = useMemo(() => new Vector3(0, height * 0.44, centre), [centre, height]);

  useEffect(() => {
    const [around, down] = angles[view];
    const theta = view === 'corner' && mirrored ? -around : around;
    // Far enough that the span fits across, and down, whatever the frame's shape.
    const half = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    const distance = (Math.max(span / 2 / (half * aspect), span / 3.1 / half, (height * 0.8) / half) + span * 0.48) / zoom;
    const now = new Spherical().setFromVector3(camera.position.clone().sub(target));
    const key = `${view}-${request}-${mirrored}`;
    const first = asked.current === null;
    const turning = asked.current !== key;
    asked.current = key;
    goal.current = new Spherical(distance, turning ? down : now.phi, turning ? theta : now.theta);
    if (first || still) {
      // The first view arrives with a short turn, which shows at once that the sofa is not a flat picture.
      const from = still || !first ? 0 : 0.5;
      camera.position.setFromSpherical(new Spherical(distance, goal.current.phi, goal.current.theta - from)).add(target);
      camera.lookAt(target);
    }
    invalidate();
  }, [view, request, span, target, height, zoom, mirrored, still, aspect, camera, invalidate]);

  useFrame((_, delta) => {
    if (!goal.current) {
      resting.current = true;
      return;
    }
    const now = new Spherical().setFromVector3(camera.position.clone().sub(target));
    const k = ease(delta, 4.5, resting.current);
    resting.current = false;
    let turn = goal.current.theta - now.theta;
    turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
    const [down, away] = [goal.current.phi - now.phi, goal.current.radius - now.radius];
    now.set(now.radius + away * k, now.phi + down * k, now.theta + turn * k).makeSafe();
    camera.position.setFromSpherical(now).add(target);
    controls.current?.update();
    if (Math.abs(turn) + Math.abs(down) + Math.abs(away) < 0.002) goal.current = null;
    invalidate();
  });

  return (
    <OrbitControls
      ref={controls}
      target={target}
      enablePan={false}
      enableZoom={false}
      enableDamping={!still}
      minPolarAngle={0.05}
      maxPolarAngle={1.5}
      onStart={() => {
        goal.current = null;
      }}
    />
  );
}

export interface SofaSceneProps {
  design: SofaDesign;
  view?: View;
  request?: number;
  zoom?: number;
  showSizes?: boolean;
  /** Fixes how much width is in the picture, in metres, so a growing sofa is seen to grow. */
  fixedSpan?: number;
  still: boolean;
  onReady: () => void;
  onLost: () => void;
}

export default function SofaScene({ design, view = 'corner', request = 0, zoom = 1, showSizes = false, fixedSpan, still, onReady, onLost }: SofaSceneProps) {
  const { shape, width, side, sideOn, openEnd, arm, leg, cushions } = design;
  // Fabric and colour are left out: they do not change the form, which takes a moment to build.
  const sofa = useMemo(
    () => buildSofa({ shape, width, side, sideOn, openEnd, arm, leg, cushions, fabric: 'velvet', colour: 'teal' }),
    [shape, width, side, sideOn, openEnd, arm, leg, cushions],
  );
  useEffect(() => () => Object.values(sofa.parts).forEach((geometry) => geometry?.dispose()), [sofa]);

  const [prepared, setPrepared] = useState(false);
  const { size } = sofa;
  const span = fixedSpan ?? Math.hypot(size.width, size.depth * 0.7);
  // Corner sofas are best seen from their open side.
  const mirrored = shape === 'l-shaped' && sideOn === 'left';

  return (
    <Canvas
      frameloop={prepared ? 'demand' : 'never'}
      dpr={[1, 2]}
      shadows={{ type: PCFShadowMap }}
      camera={{ fov: FIELD_OF_VIEW, near: 0.1, far: 60 }}
      gl={{ antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.3 }}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onLost)}
    >
      <Environment resolution={256} frames={1} environmentIntensity={0.62}>
        <Lightformer form="rect" intensity={5} color="#fffcf8" position={[-4, 4, 3]} scale={[4, 4, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#e6eef2" position={[5, 2.5, 2]} scale={[4, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#fffaf4" position={[0, 5, -3]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#f4efe6" position={[0, -3, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
      </Environment>
      <directionalLight
        position={[-4.4, 4.6, 2.6]}
        intensity={3}
        color="#fff7ee"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.02}
        shadow-bias={-0.0004}
        shadow-radius={6}
      >
        <orthographicCamera attach="shadow-camera" args={[-3.4, 3.4, 3.4, -3.4, 0.5, 14]} />
      </directionalLight>
      <group position-y={-size.floor}>
        <Sofa design={design} sofa={sofa} onPrepared={() => setPrepared(true)} />
      </group>
      {prepared && <FirstPicture onReady={onReady} />}
      {showSizes && <Sizes design={design} size={size} />}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <shadowMaterial opacity={0.24} color="#3a2414" />
      </mesh>
      <ContactShadows position-y={0.002} scale={8} far={0.9} blur={2.2} opacity={0.55} resolution={512} color="#3a2414" />
      <Rig view={view} request={request} span={span} centre={(size.front + size.back) / 2} height={size.height} zoom={zoom} mirrored={mirrored} still={still} />
    </Canvas>
  );
}

/**
 * Builds a sofa from its measurements. One metre is one unit, the floor is y = 0 and the front faces +z.
 * The live 3D view and the still pictures (scripts/render) both come from here, so they always agree.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, Euler, Matrix4, Vector3 } from 'three';
import type { SofaDesign } from './options';

type Triple = [number, number, number];
type Deform = (p: Vector3) => void;

const LEG_HEIGHT = 0.13;
const SEAT_DEPTH_TOTAL = 0.95;
const BACK = 0.2;
const SEAT_TOP = LEG_HEIGHT + 0.31;

class Mesh {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly shade: number[] = [];
  readonly index: number[] = [];

  toGeometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.shade), 3));
    geometry.setIndex(this.index);
    return geometry;
  }
}

interface Grid {
  position: Float32Array;
  index: number[];
  /** Which way each vertex's cube face points: 0 x, 1 y, 2 z. */
  face: number[];
  /** Vertices on cube edges are stored once per face; this names the shared one. */
  twin: number[];
}

const grids = new Map<number, Grid>();

function unitGrid(cuts: number): Grid {
  const known = grids.get(cuts);
  if (known) return known;
  const box = new BoxGeometry(2, 2, 2, cuts, cuts, cuts);
  const position = box.attributes.position!.array as Float32Array;
  const normal = box.attributes.normal!.array;
  const seen = new Map<string, number>();
  const face: number[] = [];
  const twin: number[] = [];
  for (let i = 0; i < position.length / 3; i++) {
    face.push(normal[i * 3] ? 0 : normal[i * 3 + 1] ? 1 : 2);
    const key = [0, 1, 2].map((a) => Math.round(position[i * 3 + a]! * 1000)).join();
    if (!seen.has(key)) seen.set(key, i);
    twin.push(seen.get(key)!);
  }
  const grid = { position, index: Array.from(box.index!.array), face, twin };
  grids.set(cuts, grid);
  return grid;
}

/** Slow, smooth unevenness, so cushions do not look machined. */
const uneven = (x: number, y: number, z: number) =>
  Math.sin(x * 5.3 + y * 2.1 + 1.7) * Math.sin(y * 6.1 - z * 3.7) + Math.sin(z * 7.3 + x * 3.9) * 0.6;

interface Cushion {
  size: Triple;
  at: Triple;
  radius: number;
  /** How far the middle swells, on the axis given. */
  puff?: { axis: 0 | 1 | 2; by: number };
  turn?: Triple;
  uneven?: number;
  cuts?: number;
  /** Darkens the sides that press against something: left, right, bottom, top, back, front. */
  crease?: Partial<Record<'left' | 'right' | 'bottom' | 'top' | 'back' | 'front', number>>;
  piping?: 1 | 2;
  /** Pulls the sides of a loose cushion in between its corners, as filling does. */
  pinch?: number;
}

class Builder {
  readonly fabric = new Mesh();
  readonly accent = new Mesh();
  readonly piping = new Mesh();
  readonly legs = new Mesh();
  private frame = new Matrix4();
  private readonly deform: Deform | undefined;

  constructor(deform?: Deform) {
    this.deform = deform;
  }

  /** Everything added inside is placed with this turn (radians, about the upright axis) and shift. */
  within(turn: number, shift: Triple, add: () => void) {
    const before = this.frame;
    this.frame = new Matrix4().makeRotationY(turn).setPosition(...shift);
    add();
    this.frame = before;
  }

  private place({ at, turn = [0, 0, 0] }: Pick<Cushion, 'at' | 'turn'>) {
    return this.frame.clone().multiply(new Matrix4().makeRotationFromEuler(new Euler(...turn)).setPosition(...at));
  }

  cushion(options: Cushion, mesh = this.fabric) {
    const { size, radius, puff, crease = {}, cuts = 14 } = options;
    const grid = unitGrid(cuts);
    const half = size.map((s) => s / 2) as Triple;
    const r = Math.min(radius, ...half.map((h) => h * 0.98));
    const matrix = this.place(options);
    const count = grid.position.length / 3;
    const base = mesh.position.length / 3;
    const points = new Float32Array(count * 3);
    const p = new Vector3();
    const inner = new Vector3();

    for (let i = 0; i < count; i++) {
      // More of the grid goes to the edges, where the curve is.
      const u = [0, 1, 2].map((a) => Math.sin((grid.position[i * 3 + a]! * Math.PI) / 2)) as Triple;
      p.set(u[0] * half[0], u[1] * half[1], u[2] * half[2]);
      inner.set(
        Math.max(r - half[0], Math.min(half[0] - r, p.x)),
        Math.max(r - half[1], Math.min(half[1] - r, p.y)),
        Math.max(r - half[2], Math.min(half[2] - r, p.z)),
      );
      p.sub(inner);
      if (p.lengthSq() > 1e-12) p.setLength(r);
      p.add(inner);
      if (puff) {
        const [a, b] = [0, 1, 2].filter((axis) => axis !== puff.axis) as [number, number];
        const lift = Math.cos((u[a]! * Math.PI) / 2) * Math.cos((u[b]! * Math.PI) / 2);
        p.setComponent(puff.axis, p.getComponent(puff.axis) + puff.by * Math.sqrt(Math.max(0, lift)) * u[puff.axis]);
      }

      if (options.pinch) {
        const pull = (across: number) => 1 - options.pinch! * Math.cos((across * Math.PI) / 2);
        const [px, py] = [p.x, p.y];
        p.x *= pull(u[1]);
        p.y *= pull(u[0]);
        // Full in the middle, almost flat at the seam.
        const [ex, ey] = [Math.abs(px / half[0]), Math.abs(py / half[1])];
        p.z *= Math.sqrt(Math.max(0.03, (1 - ex ** 2.6) * (1 - ey ** 2.6)));
      }

      const face = grid.face[i]!;
      mesh.uv.push(face === 0 ? p.z : p.x, face === 1 ? p.z : p.y);
      const pressed =
        (u[0] < 0 ? (crease.left ?? 0) : (crease.right ?? 0)) * Math.abs(u[0]) ** 9 +
        (u[1] < 0 ? (crease.bottom ?? 0) : (crease.top ?? 0)) * Math.abs(u[1]) ** 9 +
        (u[2] < 0 ? (crease.back ?? 0) : (crease.front ?? 0)) * Math.abs(u[2]) ** 9;
      const shade = Math.max(0.18, 1 - pressed);
      mesh.shade.push(shade, shade, shade);

      p.applyMatrix4(matrix);
      if (options.uneven) p.addScalar(uneven(p.x, p.y, p.z) * options.uneven);
      this.deform?.(p);
      p.toArray(points, i * 3);
    }

    const normals = new Float32Array(count * 3);
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < grid.index.length; i += 3) {
      const corners = [grid.index[i]!, grid.index[i + 1]!, grid.index[i + 2]!];
      a.fromArray(points, corners[0]! * 3);
      b.fromArray(points, corners[1]! * 3).sub(a);
      c.fromArray(points, corners[2]! * 3).sub(a);
      b.cross(c);
      for (const corner of corners) {
        const shared = grid.twin[corner]! * 3;
        normals[shared]! += b.x;
        normals[shared + 1]! += b.y;
        normals[shared + 2]! += b.z;
      }
      mesh.index.push(base + corners[0]!, base + corners[1]!, base + corners[2]!);
    }
    for (let i = 0; i < count; i++) {
      a.fromArray(normals, grid.twin[i]! * 3).normalize();
      mesh.normal.push(a.x, a.y, a.z);
      mesh.position.push(points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!);
    }

    if (options.piping) this.pipe(options, r, half, matrix);
  }

  /** The stitched cord around a cushion's top (axis 1) or front (axis 2). */
  private pipe({ piping: axis = 1, uneven: by = 0 }: Cushion, r: number, half: Triple, matrix: Matrix4) {
    const k = Math.SQRT1_2;
    const [a, b] = axis === 1 ? [0, 2] : [0, 1];
    const corner = r * k;
    const straightA = half[a]! - r;
    const straightB = half[b]! - r;
    const height = half[axis] - r + r * k;
    const path: Vector3[] = [];
    const perCorner = 7;
    const perSide = 14;
    const corners = [
      [1, 1, 0],
      [-1, 1, 1],
      [-1, -1, 2],
      [1, -1, 3],
    ] as const;
    corners.forEach(([sa, sb, quarter], n) => {
      for (let i = 0; i <= perCorner; i++) {
        const angle = ((quarter + i / perCorner) * Math.PI) / 2;
        const point = new Vector3();
        point.setComponent(a!, sa * straightA + Math.cos(angle) * corner);
        point.setComponent(b!, sb * straightB + Math.sin(angle) * corner);
        point.setComponent(axis, height);
        path.push(point);
      }
      const next = corners[(n + 1) % 4]!;
      const from = path.at(-1)!;
      const to = new Vector3();
      const angle = (next[2] * Math.PI) / 2;
      to.setComponent(a!, next[0] * straightA + Math.cos(angle) * corner);
      to.setComponent(b!, next[1] * straightB + Math.sin(angle) * corner);
      to.setComponent(axis, height);
      for (let i = 1; i < perSide; i++) path.push(from.clone().lerp(to, i / perSide));
    });
    for (const p of path) {
      p.applyMatrix4(matrix);
      if (by) p.addScalar(uneven(p.x, p.y, p.z) * by);
      this.deform?.(p);
    }
    this.cord(path, 0.0055);
  }

  private cord(path: Vector3[], radius: number) {
    const mesh = this.piping;
    const base = mesh.position.length / 3;
    const sides = 5;
    const centre = path.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(path.length);
    const [along, out, up, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    path.forEach((p, i) => {
      along.copy(path[(i + 1) % path.length]!).sub(path.at(i - 1)!).normalize();
      out.copy(p).sub(centre).addScaledVector(along, -out.dot(along)).normalize();
      up.crossVectors(along, out).normalize();
      out.crossVectors(up, along);
      for (let s = 0; s < sides; s++) {
        const angle = (s / sides) * Math.PI * 2;
        n.copy(out).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
        mesh.position.push(p.x + n.x * radius, p.y + n.y * radius, p.z + n.z * radius);
        mesh.normal.push(n.x, n.y, n.z);
        mesh.uv.push(i * 0.02, s * 0.007);
        mesh.shade.push(1, 1, 1);
        const next = (i + 1) % path.length;
        const t = (s + 1) % sides;
        const [q, w, e, d] = [base + i * sides + s, base + i * sides + t, base + next * sides + s, base + next * sides + t];
        mesh.index.push(q, w, e, w, d, e);
      }
    });
  }

  leg(x: number, z: number, style: SofaDesign['leg']) {
    const mesh = this.legs;
    const base = mesh.position.length / 3;
    const [bottom, top] = style === 'brass' ? [0.011, 0.016] : [0.015, 0.027];
    const matrix = this.place({ at: [x, 0, z] });
    const sides = 20;
    const p = new Vector3();
    const n = new Vector3();
    for (const [y, r] of [
      [0, bottom],
      [LEG_HEIGHT + 0.02, top],
    ] as const) {
      for (let s = 0; s < sides; s++) {
        const angle = (s / sides) * Math.PI * 2;
        n.set(Math.cos(angle), 0, Math.sin(angle));
        p.copy(n).multiplyScalar(r).setY(y).applyMatrix4(matrix);
        this.deform?.(p);
        n.transformDirection(matrix);
        mesh.position.push(p.x, p.y, p.z);
        mesh.normal.push(n.x, n.y, n.z);
        mesh.uv.push(s / sides, y);
        mesh.shade.push(1, 1, 1);
      }
    }
    for (let s = 0; s < sides; s++) {
      const t = (s + 1) % sides;
      mesh.index.push(base + s, base + sides + s, base + t, base + t, base + sides + s, base + sides + t);
    }
  }
}

const armWidths = { soft: 0.2, slim: 0.12, rolled: 0.21 } as const;

function addArm(b: Builder, style: SofaDesign['arm'], centre: number, inner: 'left' | 'right', depth = SEAT_DEPTH_TOTAL) {
  const width = armWidths[style];
  const crease = { [inner]: 0.35, bottom: 0.25 };
  if (style === 'rolled') {
    b.cushion({ size: [width - 0.01, 0.42, depth - 0.015], at: [centre, LEG_HEIGHT + 0.21, 0], radius: 0.03, crease });
    b.cushion({ size: [width, 0.2, depth], at: [centre, LEG_HEIGHT + 0.44, 0], radius: 0.1, puff: { axis: 1, by: 0.008 }, piping: 2 });
  } else if (style === 'slim') {
    b.cushion({ size: [width, 0.47, depth], at: [centre, LEG_HEIGHT + 0.235, 0], radius: 0.032, crease, piping: 2 });
  } else {
    b.cushion({ size: [width, 0.52, depth], at: [centre, LEG_HEIGHT + 0.26, 0], radius: 0.09, puff: { axis: 0, by: 0.012 }, crease });
  }
}

/** Seats with loose back cushions between two points. */
function addSeats(b: Builder, from: number, to: number, count: number) {
  const width = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const x = from + width * (i + 0.5);
    b.cushion({
      size: [width - 0.006, 0.19, SEAT_DEPTH_TOTAL - BACK - 0.02],
      at: [x, LEG_HEIGHT + 0.215 + 0.005, BACK / 2 + 0.005],
      radius: 0.055,
      puff: { axis: 1, by: 0.024 },
      uneven: 0.0022,
      crease: { left: 0.5, right: 0.5, back: 0.55, bottom: 0.4 },
      piping: 1,
    });
    b.cushion({
      size: [width - 0.016, 0.47, 0.19],
      at: [x, SEAT_TOP + 0.2, -SEAT_DEPTH_TOTAL / 2 + BACK + 0.1],
      radius: 0.075,
      puff: { axis: 2, by: 0.05 },
      turn: [-0.19, 0, i % 2 ? 0.012 : -0.01],
      uneven: 0.0035,
      crease: { left: 0.45, right: 0.45, bottom: 0.6 },
      piping: 2,
    });
  }
}

const addBase = (b: Builder, from: number, to: number, depth = SEAT_DEPTH_TOTAL, z = 0) =>
  b.cushion({
    size: [to - from, 0.17, depth - 0.03],
    at: [(from + to) / 2, LEG_HEIGHT + 0.085, z],
    radius: 0.03,
    crease: { bottom: 0.3, top: 0.4 },
  });

const addBack = (b: Builder, from: number, to: number) =>
  b.cushion({
    size: [to - from, 0.66, BACK],
    at: [(from + to) / 2, LEG_HEIGHT + 0.36, -SEAT_DEPTH_TOTAL / 2 + BACK / 2],
    radius: 0.075,
    puff: { axis: 2, by: 0.008 },
    crease: { bottom: 0.25 },
  });

const addPillow = (b: Builder, x: number, z: number, turn: Triple, size = 0.44) =>
  b.cushion(
    { size: [size * 1.08, size * 1.08, 0.19], at: [x, SEAT_TOP + size * 0.47, z + 0.01], radius: 0.02, turn, pinch: 0.07, uneven: 0.006 },
    b.accent,
  );

const seatsAcross = (length: number) => Math.max(1, Math.round(length / 0.68));

function straight(b: Builder, { width, arm, leg, cushions }: SofaDesign, seats: number) {
  const half = width / 200;
  const armWidth = armWidths[arm];
  addBase(b, -half + 0.01, half - 0.01);
  addBack(b, -half + 0.01, half - 0.01);
  addArm(b, arm, -half + armWidth / 2, 'right');
  addArm(b, arm, half - armWidth / 2, 'left');
  addSeats(b, -half + armWidth, half - armWidth, seats);
  if (cushions) {
    addPillow(b, -half + armWidth + 0.23, 0.04, [-0.36, 0.3, 0.12]);
    if (seats > 2) addPillow(b, half - armWidth - 0.23, 0.05, [-0.36, -0.32, -0.16], 0.4);
  }
  for (const x of [-half + 0.09, half - 0.09]) for (const z of [-0.38, 0.38]) b.leg(x, z, leg);
}

/** A main section with one or two sides coming forward, each with its own back. */
function corner(b: Builder, design: SofaDesign) {
  const { arm, leg, cushions, shape, sideOn } = design;
  const half = design.width / 200;
  const armWidth = armWidths[arm];
  const middle = SEAT_DEPTH_TOTAL / 2;
  const reach = design.side / 100 - SEAT_DEPTH_TOTAL;
  const sides = shape === 'u-shaped' ? ([-1, 1] as const) : ([sideOn === 'left' ? -1 : 1] as const);
  const turnsAt = (side: number) => (sides as readonly number[]).includes(side);

  addBase(b, -half + 0.01, half - 0.01);
  addBack(b, -half + 0.01, half - 0.01);
  const from = turnsAt(-1) ? -half + SEAT_DEPTH_TOTAL : -half + armWidth;
  const to = turnsAt(1) ? half - SEAT_DEPTH_TOTAL : half - armWidth;
  if (!turnsAt(-1)) addArm(b, arm, -half + armWidth / 2, 'right');
  if (!turnsAt(1)) addArm(b, arm, half - armWidth / 2, 'left');
  addSeats(b, from, to, seatsAcross(to - from));

  for (const side of sides) {
    // In this frame the side section runs along x like any other, starting at the back wall.
    const along = (z: number) => side * z;
    b.within((-side * Math.PI) / 2, [side * (half - middle), 0, 0], () => {
      const near = along(-middle + 0.01);
      const bend = along(middle);
      const end = along(middle + reach);
      const order = (p: number, q: number) => [Math.min(p, q), Math.max(p, q)] as const;
      addBase(b, ...order(bend, end - side * 0.01));
      addBack(b, ...order(near, end - side * 0.01));
      addArm(b, arm, end - (side * armWidth) / 2, side > 0 ? 'left' : 'right');
      const [s0, s1] = order(bend, end - side * armWidth);
      addSeats(b, s0, s1, seatsAcross(s1 - s0));
      for (const z of [-0.38, 0.38]) b.leg(end - side * 0.09, z, leg);
    });
    // The corner seat, with a cushion on each wall.
    const x = side * (half - middle);
    b.cushion({
      size: [SEAT_DEPTH_TOTAL - BACK - 0.02, 0.19, SEAT_DEPTH_TOTAL - BACK - 0.02],
      at: [x - side * (BACK / 2), LEG_HEIGHT + 0.22, BACK / 2],
      radius: 0.055,
      puff: { axis: 1, by: 0.02 },
      uneven: 0.002,
      crease: { left: 0.5, right: 0.5, back: 0.55, front: 0.5, bottom: 0.4 },
      piping: 1,
    });
    const cushion = { radius: 0.075, puff: { axis: 2, by: 0.045 } as const, uneven: 0.003, crease: { left: 0.45, right: 0.45, bottom: 0.6 }, piping: 2 as const };
    b.cushion({ ...cushion, size: [0.72, 0.47, 0.19], at: [x - side * BACK / 2, SEAT_TOP + 0.2, -middle + BACK + 0.1], turn: [-0.19, 0, 0] });
    b.within((-side * Math.PI) / 2, [x, 0, 0], () =>
      b.cushion({ ...cushion, size: [0.52, 0.46, 0.18], at: [side * 0.21, SEAT_TOP + 0.195, -middle + BACK + 0.1], turn: [-0.19, 0, 0] }),
    );
    b.leg(side * (half - 0.09), -0.38, leg);
    if (cushions) addPillow(b, side * (half - 0.58), 0, [-0.34, -side * 0.75, -side * 0.08], 0.46);
  }
  for (const side of [-1, 1]) {
    if (turnsAt(side)) continue;
    for (const z of [-0.38, 0.38]) b.leg(side * (half - 0.09), z, leg);
    if (cushions) addPillow(b, side * (half - armWidth - 0.24), 0.04, [-0.36, -side * 0.3, -side * 0.12], 0.42);
  }
}

/** An L with a long, open seat to lie on. */
function chaise(b: Builder, design: SofaDesign) {
  const { arm, leg, cushions } = design;
  const side = design.sideOn === 'left' ? -1 : 1;
  const half = design.width / 200;
  const armWidth = armWidths[arm];
  const middle = SEAT_DEPTH_TOTAL / 2;
  const front = design.side / 100 - middle;
  const longWidth = Math.min(0.98, half * 0.8);
  const seam = side * (half - armWidth - longWidth + armWidth * 0.5);
  const outer = side * (half - armWidth);

  addBase(b, -half + 0.01, half - 0.01);
  addBack(b, -half + 0.01, half - 0.01);
  for (const s of [-1, 1]) addArm(b, arm, s * (half - armWidth / 2), s < 0 ? 'right' : 'left');
  const free = -side * (half - armWidth);
  const [a0, a1] = [Math.min(free, seam), Math.max(free, seam)];
  addSeats(b, a0, a1, seatsAcross(a1 - a0));

  const width = Math.abs(outer - seam);
  const x = (outer + seam) / 2;
  const backEdge = -middle + BACK;
  b.cushion({
    size: [width - 0.006, 0.19, front - backEdge - 0.01],
    at: [x, LEG_HEIGHT + 0.22, (front + backEdge) / 2],
    radius: 0.055,
    puff: { axis: 1, by: 0.028 },
    uneven: 0.0022,
    cuts: 18,
    crease: { left: 0.3, right: 0.3, back: 0.5, bottom: 0.4 },
    piping: 1,
  });
  b.cushion({ size: [width - 0.01, 0.17, front - middle + 0.05], at: [x, LEG_HEIGHT + 0.085, (front + middle) / 2 - 0.035], radius: 0.03, crease: { bottom: 0.3, top: 0.4 } });
  b.cushion({
    size: [width - 0.016, 0.47, 0.19],
    at: [x, SEAT_TOP + 0.2, backEdge + 0.1],
    radius: 0.075,
    puff: { axis: 2, by: 0.05 },
    turn: [-0.19, 0, 0.008],
    uneven: 0.0035,
    crease: { left: 0.45, right: 0.45, bottom: 0.6 },
    piping: 2,
  });
  for (const s of [-1, 1]) for (const z of [-0.38, 0.38]) b.leg(s * (half - 0.09), z, leg);
  for (const lx of [seam + side * 0.09, outer - side * 0.09]) b.leg(lx, front - 0.09, leg);
  if (cushions) {
    addPillow(b, x, 0.02, [-0.36, -side * 0.2, side * 0.1], 0.46);
    addPillow(b, free + side * 0.24, 0.04, [-0.36, side * 0.3, side * 0.12], 0.42);
  }
}

function recliner(b: Builder, { width, cushions }: SofaDesign) {
  const half = width / 200;
  const armWidth = 0.19;
  const count = Math.max(1, Math.round((width / 100 - armWidth * 2) / 0.68));
  const seat = (half * 2 - armWidth * 2) / count;
  b.cushion({ size: [half * 2 - 0.06, 0.12, 0.72], at: [0, 0.075, -0.04], radius: 0.02, crease: { bottom: 0.4 } });
  for (const side of [-1, 1]) {
    b.cushion({ size: [armWidth, 0.52, 0.92], at: [side * (half - armWidth / 2), 0.33, 0], radius: 0.07, puff: { axis: 0, by: 0.01 }, crease: { [side < 0 ? 'right' : 'left']: 0.4, bottom: 0.3 } });
    b.cushion({ size: [armWidth + 0.005, 0.11, 0.8], at: [side * (half - armWidth / 2), 0.605, 0.03], radius: 0.052, puff: { axis: 1, by: 0.02 }, piping: 1 });
  }
  for (let i = 0; i < count; i++) {
    const x = -half + armWidth + seat * (i + 0.5);
    const open = count === 1 || i === 0 || i === count - 1;
    const w = seat - 0.01;
    const lean = open ? -0.42 : -0.2;
    b.cushion({ size: [w, 0.24, 0.66], at: [x, 0.35, 0.08], radius: 0.07, puff: { axis: 1, by: 0.03 }, turn: [-0.06, 0, 0], uneven: 0.002, crease: { left: 0.5, right: 0.5, back: 0.5 }, piping: 1 });
    b.within(0, [x, 0.4, -0.2], () => {
      const up = (d: number, off = 0): Triple => [0, d * Math.cos(lean) - off * Math.sin(-lean), d * Math.sin(lean) + off * Math.cos(lean)];
      b.cushion({ size: [w, 0.78, 0.15], at: up(0.34, -0.1), radius: 0.07, turn: [lean, 0, 0] });
      b.cushion({ size: [w - 0.01, 0.36, 0.17], at: up(0.21, 0.02), radius: 0.08, puff: { axis: 2, by: 0.04 }, turn: [lean, 0, 0], uneven: 0.002, crease: { left: 0.3, right: 0.3, bottom: 0.6, top: 0.4 }, piping: 2 });
      b.cushion({ size: [w - 0.01, 0.3, 0.19], at: up(0.545, 0.02), radius: 0.09, puff: { axis: 2, by: 0.045 }, turn: [lean, 0, 0], uneven: 0.002, crease: { left: 0.3, right: 0.3, bottom: 0.4 }, piping: 2 });
      if (cushions) addPillow(b, 0, 0.12, [-0.45, 0.2, 0.1], 0.38);
    });
    if (open) {
      b.cushion({ size: [w - 0.02, 0.11, 0.24], at: [x, 0.405, 0.525], radius: 0.05, turn: [0.12, 0, 0], puff: { axis: 1, by: 0.012 }, crease: { back: 0.5 } });
      b.cushion({ size: [w - 0.02, 0.12, 0.34], at: [x, 0.385, 0.82], radius: 0.055, turn: [0.05, 0, 0], puff: { axis: 1, by: 0.02 }, crease: { back: 0.4 }, piping: 1 });
    } else {
      b.cushion({ size: [w - 0.01, 0.27, 0.1], at: [x, 0.25, 0.4], radius: 0.045, puff: { axis: 2, by: 0.015 }, crease: { left: 0.4, right: 0.4, top: 0.4 } });
    }
  }
}

/** A curved sofa with an upright, channelled back that dips towards the ends. */
function curved(b: Builder, { leg, cushions }: SofaDesign, length: number) {
  const half = length / 2;
  b.cushion({ size: [length, 0.15, 0.86], at: [0, LEG_HEIGHT + 0.075, 0.03], radius: 0.05, cuts: 26, crease: { top: 0.35, bottom: 0.3 } });
  b.cushion({ size: [length - 0.01, 0.2, 0.84], at: [0, LEG_HEIGHT + 0.24, 0.045], radius: 0.085, puff: { axis: 1, by: 0.02 }, cuts: 26, crease: { back: 0.55, bottom: 0.45 }, piping: 1 });
  const count = Math.round(length / 0.135);
  const step = (length - 0.02) / count;
  for (let i = 0; i < count; i++) {
    const x = -half + 0.01 + step * (i + 0.5);
    const t = Math.abs(x) / half;
    const height = 0.32 + 0.36 * Math.cos((t * Math.PI) / 2) ** 0.7;
    b.cushion({
      size: [step * 1.06, height, 0.19],
      at: [x, LEG_HEIGHT + 0.06 + height / 2, -0.36],
      radius: 0.07,
      puff: { axis: 2, by: 0.018 },
      turn: [-0.07, 0, 0],
      cuts: 9,
      crease: { left: 0.62, right: 0.62, bottom: 0.3 },
    });
  }
  if (cushions) {
    addPillow(b, -half * 0.58, -0.09, [-0.24, 0.12, 0.1], 0.44);
    addPillow(b, half * 0.5, -0.09, [-0.24, -0.1, -0.12], 0.4);
  }
  for (const x of [-half * 0.86, -half * 0.3, half * 0.3, half * 0.86]) for (const z of [-0.3, 0.33]) b.leg(x, z, leg);
}

export interface BuiltSofa {
  parts: { fabric: BufferGeometry; piping: BufferGeometry; accent: BufferGeometry | null; legs: BufferGeometry | null };
  /** Metres. `front` and `back` are positions on z. */
  size: { width: number; depth: number; height: number; floor: number; front: number; back: number };
}

export function buildSofa(design: SofaDesign): BuiltSofa {
  let b: Builder;
  if (design.shape === 'designer') {
    // Bending shortens the sofa, so find the length that ends up as wide as asked.
    const target = design.width / 100;
    const radius = target * 0.95;
    const reach = radius + 0.455;
    const length = 2 * radius * Math.asin(Math.min(0.99, target / 2 / reach)) + 0.02;
    b = new Builder((p) => {
      const angle = p.x / radius;
      const r = radius - p.z;
      p.x = Math.sin(angle) * r;
      p.z = radius - Math.cos(angle) * r;
    });
    curved(b, design, length);
  } else {
    b = new Builder();
    if (design.shape === 'recliner') recliner(b, design);
    else if (design.shape === 'l-shaped' && design.openEnd) chaise(b, design);
    else if (design.shape === 'l-shaped' || design.shape === 'u-shaped') corner(b, design);
    else straight(b, design, design.shape === 'two-seater' ? 2 : 3);
  }

  const fabric = b.fabric.toGeometry();
  fabric.computeBoundingBox();
  const { min, max } = fabric.boundingBox!;
  return {
    parts: {
      fabric,
      piping: b.piping.toGeometry(),
      accent: b.accent.index.length > 0 ? b.accent.toGeometry() : null,
      legs: b.legs.index.length > 0 ? b.legs.toGeometry() : null,
    },
    size: {
      width: max.x - min.x,
      depth: max.z - min.z,
      height: max.y,
      floor: b.legs.index.length > 0 ? 0 : min.y,
      front: max.z,
      back: min.z,
    },
  };
}

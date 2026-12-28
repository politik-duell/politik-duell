import * as THREE from 'three';

/**
 * Shared smartphone dimensions (exact 1290 x 2796 aspect ratio)
 * so 3D tactile pop-out elements align pixel-accurately over the real screenshots.
 */
export const PHONE_METRICS = {
  screenAspect: 1290 / 2796,
  screenH: 2.26,
  screenW: 2.26 * (1290 / 2796), // 1.0427
  bezelX: 0.042,
  bezelY: 0.048,
  bodyW: 2.26 * (1290 / 2796) + 0.084, // 1.1267
  bodyH: 2.26 + 0.096, // 2.356
  bodyD: 0.098,
  bodyRadius: 0.155,
  screenRadius: 0.116,
  frontZ: 0.098 / 2, // 0.049
  /** Z plane sitting directly flush on top of the OLED display plane (0.0006 clearance -> 0px parallax) */
  glassSurfaceZ: 0.098 / 2 + 0.0034, // 0.0524
} as const;

/** Convert normalized screenshot coordinates (u from left, v from top) to phone-local X, Y */
export const uvToPhoneXY = (u: number, v: number): [number, number] => [
  (u - 0.5) * PHONE_METRICS.screenW,
  (0.5 - v) * PHONE_METRICS.screenH,
];

/** Create a centered rounded rectangle THREE.Shape */
export const createRoundedRectShape = (w: number, h: number, r: number): THREE.Shape => {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw, hh);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
};

/**
 * Creates a physical beveled ballot-cardstock slab (~2mm thickness)
 * centered on X/Y, with its back face at z = 0 and front face at z = depth.
 */
export const createCardstockSlabGeometry = (
  w: number,
  h: number,
  depth: number,
  radius: number,
  bevelSize = 0.0045,
): THREE.ExtrudeGeometry => {
  const bevelT = Math.min(bevelSize, depth * 0.32);
  const innerW = Math.max(0.02, w - bevelSize * 2);
  const innerH = Math.max(0.02, h - bevelSize * 2);
  const innerR = Math.max(0.004, radius - bevelSize);
  const shape = createRoundedRectShape(innerW, innerH, innerR);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - bevelT * 2),
    bevelEnabled: true,
    bevelThickness: bevelT,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 20,
  });

  // Shift so back face sits exactly at z = 0 and front face at z = depth
  geom.translate(0, 0, bevelT);
  geom.computeVertexNormals();
  return geom;
};

/**
 * Creates a centered rounded-rect flat face with exact 0..1 UVs
 * for crisp cardstock typography textures.
 */
export const createRoundedFaceGeometry = (
  w: number,
  h: number,
  radius: number,
): THREE.ShapeGeometry => {
  const shape = createRoundedRectShape(w, h, radius);
  const geom = new THREE.ShapeGeometry(shape, 20);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + w / 2) / w;
    uvs[i * 2 + 1] = (y + h / 2) / h;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geom;
};

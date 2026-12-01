import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  HALCY_MEDIA,
  HalcyCategoryItem,
  HalcyProduct,
} from '../data/halcyCatalog';
import { PageView } from '../types/navigation';

interface HeroInfinity3DProps {
  products: HalcyProduct[];
  categories: HalcyCategoryItem[];
  editMode?: boolean;
  onNavigate: (route: PageView) => void;
}

interface RibbonTileSource {
  url: string;
  productId?: string;
  categoryId?: string;
}

interface CurveData {
  aP: Float32Array;
  aN: Float32Array;
  aB: Float32Array;
  aT: Float32Array;
  aS: Float32Array;
  aSide: Float32Array;
  count: number;
  L: number;
  M: number;
  P: [number, number, number][];
  N: [number, number, number][];
  B: [number, number, number][];
  T: [number, number, number][];
  width: number;
  height: number;
}

const MAX_CARDS = 48;
const CURVE_SAMPLES = 900;

const vSub = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];

const vDot = (a: [number, number, number], b: [number, number, number]): number =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const vCross = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const vNorm = (a: [number, number, number]): [number, number, number] => {
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
};

const vRotate = (
  v: [number, number, number],
  axis: [number, number, number],
  angle: number
): [number, number, number] => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const cr = vCross(axis, v);
  const d = vDot(axis, v) * (1 - c);
  return [
    v[0] * c + cr[0] * s + axis[0] * d,
    v[1] * c + cr[1] * s + axis[1] * d,
    v[2] * c + cr[2] * s + axis[2] * d,
  ];
};

const easeOutCubic = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

const easeInOutCubic = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

function buildInfinityCurve(
  rx: number,
  ry: number,
  depth: number,
  vertical: boolean,
  segments = CURVE_SAMPLES
): CurveData {
  const rawPts: [number, number, number][] = [];
  const rawSamples = 4000;
  for (let i = 0; i < rawSamples; i++) {
    const t = (i / rawSamples) * Math.PI * 2;
    const x = rx * Math.sin(t);
    const y = (ry / 2) * Math.sin(2 * t);
    const z = depth * Math.cos(t);
    rawPts.push(vertical ? [y, x, z] : [x, y, z]);
  }

  const cumLen = [0];
  for (let i = 1; i <= rawSamples; i++) {
    const p0 = rawPts[i - 1];
    const p1 = rawPts[i % rawSamples];
    cumLen.push(cumLen[i - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]));
  }
  const totalLen = cumLen[rawSamples];

  const P: [number, number, number][] = [];
  let cursor = 0;
  for (let i = 0; i < segments; i++) {
    const target = (i / segments) * totalLen;
    while (cursor + 1 < cumLen.length && cumLen[cursor + 1] < target) cursor++;
    const denom = cumLen[cursor + 1] - cumLen[cursor] || 1;
    const frac = (target - cumLen[cursor]) / denom;
    const p0 = rawPts[cursor % rawSamples];
    const p1 = rawPts[(cursor + 1) % rawSamples];
    P.push([
      p0[0] + (p1[0] - p0[0]) * frac,
      p0[1] + (p1[1] - p0[1]) * frac,
      p0[2] + (p1[2] - p0[2]) * frac,
    ]);
  }

  const T = P.map((_, i) => vNorm(vSub(P[(i + 1) % segments], P[(i - 1 + segments) % segments])));

  // Closed parallel-transport (Bishop) frame with holonomy correction so twist is seamless
  const N: [number, number, number][] = [];
  const n0 = vNorm(vCross([0, 0, 1], T[0]));
  N.push(n0);
  for (let i = 1; i < segments; i++) {
    const prev = N[i - 1];
    const tan = T[i];
    const d = vDot(prev, tan);
    N.push(vNorm(vSub(prev, [tan[0] * d, tan[1] * d, tan[2] * d])));
  }
  const last = N[segments - 1];
  const t0 = T[0];
  const d0 = vDot(last, t0);
  const projectedEnd = vNorm(vSub(last, [t0[0] * d0, t0[1] * d0, t0[2] * d0]));
  const holonomy = Math.atan2(vDot(vCross(projectedEnd, N[0]), t0), vDot(projectedEnd, N[0]));
  for (let i = 0; i < segments; i++) {
    N[i] = vNorm(vRotate(N[i], T[i], (holonomy * i) / segments));
  }
  const B = T.map((tan, i) => vNorm(vCross(tan, N[i])));

  const count = (segments + 1) * 2;
  const aP = new Float32Array(count * 3);
  const aN = new Float32Array(count * 3);
  const aB = new Float32Array(count * 3);
  const aT = new Float32Array(count * 3);
  const aS = new Float32Array(count);
  const aSide = new Float32Array(count);

  for (let i = 0; i <= segments; i++) {
    const idx = i % segments;
    for (let side = 0; side < 2; side++) {
      const vIdx = i * 2 + side;
      aP.set(P[idx], vIdx * 3);
      aN.set(N[idx], vIdx * 3);
      aB.set(B[idx], vIdx * 3);
      aT.set(T[idx], vIdx * 3);
      aS[vIdx] = i / segments;
      aSide[vIdx] = side;
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of P) {
    minX = Math.min(minX, pt[0]);
    maxX = Math.max(maxX, pt[0]);
    minY = Math.min(minY, pt[1]);
    maxY = Math.max(maxY, pt[1]);
  }

  return {
    aP,
    aN,
    aB,
    aT,
    aS,
    aSide,
    count,
    L: totalLen,
    M: segments,
    P,
    N,
    B,
    T,
    width: maxX - minX,
    height: maxY - minY,
  };
}

const RIBBON_VERT = /* glsl */ `
in vec3 aP;
in vec3 aN;
in vec3 aB;
in vec3 aT;
in float aS;
in float aSide;

uniform mat4 uProj;
uniform mat4 uMV;
uniform mat3 uNM;
uniform float uTwists;
uniform float uPhase;
uniform float uWidth;
uniform float uBase;

out vec2 vUv;
out vec3 vNormal;
out vec3 vView;

void main() {
  float th = uTwists * 6.28318530718 * aS + uPhase + uBase;
  vec3 W = cos(th) * aN + sin(th) * aB;
  vec3 pos = aP + W * (aSide - 0.5) * uWidth;
  vec3 n = cross(aT, W);
  vec4 mv = uMV * vec4(pos, 1.0);
  vView = mv.xyz;
  vNormal = uNM * n;
  vUv = vec2(aS, aSide);
  gl_Position = uProj * mv;
}
`;

const RIBBON_FRAG = /* glsl */ `
precision highp float;

in vec2 vUv;
in vec3 vNormal;
in vec3 vView;

uniform sampler2D uAtlas;
uniform float uCount;
uniform float uOffset;
uniform float uImgCount;
uniform float uCols;
uniform float uRows;
uniform float uAspect;
uniform float uGap;
uniform float uRadius;
uniform float uReveal;
uniform vec3 uBg;
uniform float uFog;
uniform float uNear;
uniform float uFar;
uniform float uShade;
uniform float uHasImg;
uniform float uFlip[48];

out vec4 outColor;

float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  if (vUv.x > uReveal) discard;
  float u = fract(vUv.x - uOffset) * uCount;
  float idx = floor(u);
  vec2 p = vec2(fract(u) * uAspect, vUv.y);
  vec2 halfSize = vec2(uAspect, 1.0) * 0.5;
  vec2 inner = halfSize - vec2(uGap * 0.5);
  float d = sdRound(p - halfSize, inner, uRadius);
  float aa = fwidth(d) * 1.2;
  float alpha = 1.0 - smoothstep(-aa, aa, d);

  vec2 iuvG = (p - (halfSize - inner)) / (inner * 2.0);
  vec2 gx = dFdx(iuvG) / vec2(uCols, uRows);
  vec2 gy = dFdy(iuvG) / vec2(uCols, uRows);
  if (alpha < 0.02) discard;

  vec2 iuv = iuvG;
  bool front = gl_FrontFacing;
  if (!front) iuv.x = 1.0 - iuv.x;
  if (uFlip[int(min(idx, 47.0))] > 0.5) iuv = 1.0 - iuv;

  float k = mod(idx, 5.0) / 5.0;
  vec3 fallbackCol = mix(vec3(0.42, 0.13, 0.19), vec3(0.83, 0.76, 0.65), k);
  vec3 col = fallbackCol;
  if (uHasImg > 0.005) {
    float img = idx - uImgCount * floor((idx + 0.5) / uImgCount);
    float r = floor((img + 0.5) / uCols);
    float c = img - uCols * r;
    vec2 auv = vec2((c + iuv.x) / uCols, 1.0 - (r + 1.0 - iuv.y) / uRows);
    vec3 texCol = textureGrad(uAtlas, auv, gx, gy).rgb;
    col = mix(fallbackCol, texCol, clamp(uHasImg, 0.0, 1.0));
  }

  vec3 n = normalize(vNormal);
  vec3 v = normalize(-vView);
  float ndv = abs(dot(n, v));
  float light = mix(1.0 - uShade, 1.0, smoothstep(0.0, 0.85, ndv));
  col *= light;
  col += vec3(1.0) * pow(1.0 - ndv, 6.0) * 0.08 * uShade;

  float fz = smoothstep(uNear, uFar, -vView.z) * uFog;
  col = mix(col, uBg, fz);

  outColor = vec4(col * alpha, alpha);
}
`;

const WORDMARK_VERT = /* glsl */ `
in vec2 aPos;
uniform mat4 uProj;
uniform mat4 uMV;
uniform vec2 uSize;
uniform float uLift;

out vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  vec3 p = vec3(aPos * uSize * 0.5, 0.0);
  p.y += uLift;
  gl_Position = uProj * uMV * vec4(p, 1.0);
}
`;

const WORDMARK_FRAG = /* glsl */ `
precision highp float;

in vec2 vUv;
uniform sampler2D uTex;
uniform float uOpacity;

out vec4 outColor;

void main() {
  vec4 t = texture(uTex, vUv);
  outColor = t * uOpacity;
}
`;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function writePerspectiveMatrix(
  out: THREE.Matrix4,
  fovRad: number,
  aspect: number,
  near: number,
  far: number
) {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  const e = out.elements;
  e[0] = f / aspect; e[1] = 0; e[2] = 0; e[3] = 0;
  e[4] = 0; e[5] = f; e[6] = 0; e[7] = 0;
  e[8] = 0; e[9] = 0; e[10] = (far + near) * nf; e[11] = -1;
  e[12] = 0; e[13] = 0; e[14] = 2 * far * near * nf; e[15] = 0;
}

function writeModelViewMatrix(
  outMv: THREE.Matrix4,
  outNm: THREE.Matrix3,
  rx: number,
  ry: number,
  rz: number,
  dist: number,
  liftY = 0
) {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  const m00 = cy * cz;
  const m10 = -cy * sz;
  const m20 = sy;

  const m01 = sx * sy * cz + cx * sz;
  const m11 = -sx * sy * sz + cx * cz;
  const m21 = -sx * cy;

  const m02 = -cx * sy * cz + sx * sz;
  const m12 = cx * sy * sz + sx * cz;
  const m22 = cx * cy;

  const mvE = outMv.elements;
  mvE[0] = m00; mvE[1] = m01; mvE[2] = m02; mvE[3] = 0;
  mvE[4] = m10; mvE[5] = m11; mvE[6] = m12; mvE[7] = 0;
  mvE[8] = m20; mvE[9] = m21; mvE[10] = m22; mvE[11] = 0;
  mvE[12] = 0; mvE[13] = liftY; mvE[14] = -dist; mvE[15] = 1;

  const nmE = outNm.elements;
  nmE[0] = m00; nmE[1] = m01; nmE[2] = m02;
  nmE[3] = m10; nmE[4] = m11; nmE[5] = m12;
  nmE[6] = m20; nmE[7] = m21; nmE[8] = m22;
}

export const HeroInfinity3D: React.FC<HeroInfinity3DProps> = ({
  products,
  categories,
  editMode = false,
  onNavigate,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;
  const editModeRef = useRef(editMode);
  editModeRef.current = editMode;

  const tileSources = useMemo<RibbonTileSource[]>(() => {
    const list: RibbonTileSource[] = [];
    const seen = new Set<string>();

    const pushSource = (src: RibbonTileSource) => {
      if (!src.url || seen.has(src.url)) return;
      seen.add(src.url);
      list.push(src);
    };

    // Only include actual product images
    products.forEach((prod) => {
      if (prod.frontImage) pushSource({ url: prod.frontImage, productId: prod.id });
      if (prod.backImage) pushSource({ url: prod.backImage, productId: prod.id });
      if (prod.colourImages) {
        Object.values(prod.colourImages).forEach((variant) => {
          if (variant?.frontImage) pushSource({ url: variant.frontImage, productId: prod.id });
          if (variant?.backImage) pushSource({ url: variant.backImage, productId: prod.id });
          (variant?.galleryImages || []).forEach((u) => {
            if (u) pushSource({ url: u, productId: prod.id });
          });
        });
      }
      (prod.galleryImages || []).forEach((u) => {
        if (u) pushSource({ url: u, productId: prod.id });
      });
    });

    return list;
  }, [products]);

  const sourceSignature = useMemo(
    () => tileSources.map((s) => `${s.url}|${s.productId || ''}|${s.categoryId || ''}`).join(';;'),
    [tileSources]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.autoClear = false;

    const gl = renderer.getContext() as WebGL2RenderingContext;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let disposed = false;
    let frameId = 0;

    let ribbonGeo: THREE.BufferGeometry | null = null;
    let wordmarkGeo: THREE.BufferGeometry | null = null;
    let atlasTexture: THREE.Texture | null = null;
    let wordmarkTexture: THREE.Texture | null = null;

    const ribbonScene = new THREE.Scene();
    const wordmarkScene = new THREE.Scene();
    const dummyCamera = new THREE.PerspectiveCamera();

    const projMat4 = new THREE.Matrix4();
    const mvMat4 = new THREE.Matrix4();
    const nmMat3 = new THREE.Matrix3();

    const ribbonUniforms = {
      uProj: { value: projMat4 },
      uMV: { value: mvMat4 },
      uNM: { value: nmMat3 },
      uTwists: { value: 2.0 },
      uBase: { value: 0.0 },
      uPhase: { value: 0.0 },
      uWidth: { value: 0.86 },
      uCount: { value: 20.0 },
      uOffset: { value: 0.0 },
      uImgCount: { value: 1.0 },
      uCols: { value: 1.0 },
      uRows: { value: 1.0 },
      uAspect: { value: 1.0 },
      uGap: { value: 0.06 },
      uRadius: { value: 0.06 },
      uReveal: { value: 0.0 },
      uBg: { value: new THREE.Vector3(246 / 255, 245 / 255, 242 / 255) },
      uFog: { value: 0.35 },
      uNear: { value: 6.0 },
      uFar: { value: 10.0 },
      uShade: { value: 0.45 },
      uHasImg: { value: 0.0 },
      uFlip: { value: new Float32Array(MAX_CARDS) },
      uAtlas: { value: null as THREE.Texture | null },
    };

    const wordmarkUniforms = {
      uProj: { value: projMat4 },
      uMV: { value: mvMat4 },
      uSize: { value: new THREE.Vector2(3.5, 1.0) },
      uOpacity: { value: 0.0 },
      uLift: { value: -0.25 },
      uTex: { value: null as THREE.Texture | null },
    };

    const ribbonMaterial = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      uniforms: ribbonUniforms,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: true,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });

    const wordmarkMaterial = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: WORDMARK_VERT,
      fragmentShader: WORDMARK_FRAG,
      uniforms: wordmarkUniforms,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });

    // Wordmark quad (4 vertices as 2 triangles)
    wordmarkGeo = new THREE.BufferGeometry();
    wordmarkGeo.setAttribute(
      'aPos',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)
    );
    wordmarkGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]),
        3
      )
    );
    wordmarkGeo.setIndex([0, 1, 2, 1, 3, 2]);
    const wordmarkMesh = new THREE.Mesh(wordmarkGeo, wordmarkMaterial);
    wordmarkMesh.frustumCulled = false;
    wordmarkScene.add(wordmarkMesh);

    let ribbonMesh: THREE.Mesh | null = null;
    let curveData: CurveData | null = null;
    let verticalMode = false;
    let viewW = Math.max(container.clientWidth, 320);
    let viewH = Math.max(container.clientHeight, 320);

    const rebuildCurve = () => {
      const nextVert = false;
      if (curveData && nextVert === verticalMode) return;
      verticalMode = nextVert;
      curveData = buildInfinityCurve(2.4, 2.3, 1.15, verticalMode, CURVE_SAMPLES);

      const segIndices: number[] = [];
      for (let i = 0; i < CURVE_SAMPLES; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        segIndices.push(a, c, b);
        segIndices.push(b, c, d);
      }

      if (ribbonGeo) ribbonGeo.dispose();
      ribbonGeo = new THREE.BufferGeometry();
      ribbonGeo.setAttribute('aP', new THREE.BufferAttribute(curveData.aP, 3));
      ribbonGeo.setAttribute('position', new THREE.BufferAttribute(curveData.aP, 3));
      ribbonGeo.setAttribute('aN', new THREE.BufferAttribute(curveData.aN, 3));
      ribbonGeo.setAttribute('aB', new THREE.BufferAttribute(curveData.aB, 3));
      ribbonGeo.setAttribute('aT', new THREE.BufferAttribute(curveData.aT, 3));
      ribbonGeo.setAttribute('aS', new THREE.BufferAttribute(curveData.aS, 1));
      ribbonGeo.setAttribute('aSide', new THREE.BufferAttribute(curveData.aSide, 1));
      ribbonGeo.setIndex(segIndices);

      if (ribbonMesh) ribbonScene.remove(ribbonMesh);
      ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMaterial);
      ribbonMesh.frustumCulled = false;
      ribbonScene.add(ribbonMesh);
    };

    const handleResize = () => {
      if (disposed) return;
      const rect = container.getBoundingClientRect();
      viewW = Math.max(Math.round(rect.width), 280);
      viewH = Math.max(Math.round(rect.height), 280);
      renderer.setSize(viewW, viewH, false);
      rebuildCurve();
    };
    handleResize();

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 1. Wordmark Texture ("The Mantis" rendered crisply in Archivo Bold with tight tracking)
    let wordmarkAspect = 4.0;
    let wordmarkReady = false;
    const buildWordmark = async () => {
      const text = 'The Mantis';
      const fontName = 'Archivo';
      try {
        await document.fonts?.load?.(`700 220px "${fontName}"`);
        await document.fonts?.ready;
      } catch {
        // fallback font
      }
      if (disposed) return;

      const tmp = document.createElement('canvas');
      const tCtx = tmp.getContext('2d');
      if (!tCtx) return;

      const fontSize = 340;
      const tracking = -10;
      tCtx.font = `700 ${fontSize}px "${fontName}", ui-sans-serif, system-ui, sans-serif`;
      const chars = Array.from(text);
      const widths = chars.map((ch) => tCtx.measureText(ch).width);
      const textW =
        widths.reduce((acc, w) => acc + w, 0) + tracking * Math.max(0, chars.length - 1);
      const metrics = tCtx.measureText(text);
      const asc = metrics.actualBoundingBoxAscent || fontSize * 0.74;
      const desc = metrics.actualBoundingBoxDescent || fontSize * 0.2;

      const pad = 28;
      const cCanvas = document.createElement('canvas');
      cCanvas.width = Math.ceil(textW + pad * 2);
      cCanvas.height = Math.ceil(asc + desc + pad * 2);
      const ctx = cCanvas.getContext('2d');
      if (!ctx) return;

      ctx.font = `700 ${fontSize}px "${fontName}", ui-sans-serif, system-ui, sans-serif`;
      ctx.fillStyle = '#141518';
      ctx.textBaseline = 'alphabetic';
      let cursorX = pad;
      const baselineY = pad + asc;
      for (let i = 0; i < chars.length; i++) {
        ctx.fillText(chars[i], cursorX, baselineY);
        cursorX += widths[i] + tracking;
      }

      wordmarkAspect = cCanvas.width / cCanvas.height;
      const tex = new THREE.CanvasTexture(cCanvas);
      tex.flipY = true;
      tex.premultiplyAlpha = true;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      tex.needsUpdate = true;

      if (wordmarkTexture) wordmarkTexture.dispose();
      wordmarkTexture = tex;
      wordmarkUniforms.uTex.value = tex;
      wordmarkReady = true;
    };
    buildWordmark();

    // 2. Photo Atlas Texture (tiles packed cleanly into single GPU atlas)
    let atlasCols = 1;
    let atlasRows = 1;
    let loadedImageCount = 0;
    let atlasReadyTime = 0;
    const cardShape = 0.75;

    const buildAtlas = async () => {
      const tileW = Math.round(640 * cardShape);
      const tileH = 640;
      const imgs = (await Promise.all(tileSources.map((s) => loadImage(s.url)))).filter(
        (im): im is HTMLImageElement => Boolean(im && im.naturalWidth > 0)
      );
      if (disposed || imgs.length === 0) return;

      atlasCols = Math.max(1, Math.min(imgs.length, Math.floor(4096 / tileW)));
      atlasRows = Math.ceil(imgs.length / atlasCols);

      const atlasCanvas = document.createElement('canvas');
      atlasCanvas.width = atlasCols * tileW;
      atlasCanvas.height = atlasRows * tileH;
      const ctx = atlasCanvas.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingQuality = 'high';
      imgs.forEach((im, idx) => {
        const dx = (idx % atlasCols) * tileW;
        const dy = Math.floor(idx / atlasCols) * tileH;
        const srcAspect = im.naturalWidth / im.naturalHeight;
        const dstAspect = tileW / tileH;
        let sw = im.naturalWidth;
        let sh = im.naturalHeight;
        let sx = 0;
        let sy = 0;
        if (srcAspect > dstAspect) {
          sw = sh * dstAspect;
          sx = (im.naturalWidth - sw) / 2;
        } else {
          sh = sw / dstAspect;
          sy = (im.naturalHeight - sh) * 0.35;
        }
        ctx.drawImage(im, sx, sy, sw, sh, dx, dy, tileW, tileH);
      });

      const tex = new THREE.CanvasTexture(atlasCanvas);
      tex.flipY = true;
      tex.premultiplyAlpha = false;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      tex.needsUpdate = true;

      if (atlasTexture) atlasTexture.dispose();
      atlasTexture = tex;
      ribbonUniforms.uAtlas.value = tex;
      loadedImageCount = imgs.length;
      atlasReadyTime = performance.now();
    };
    buildAtlas();

    // Pointer, drag, scroll & click interaction
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let dragging = false;
    let lastClientX = 0;
    let dragDistPx = 0;
    let dragVelocity = 0;
    let scrollOffset = 0;
    let scrollEnergy = 0;
    let lastScrollY = window.scrollY;
    let scrollLerp = 0;
    let prevScrollLerp = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointer.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.ty = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      }
      if (dragging) {
        const dx = e.clientX - lastClientX;
        lastClientX = e.clientX;
        dragDistPx += Math.abs(dx);
        const step = (dx / Math.max(320, viewW)) * 0.35;
        scrollOffset -= step;
        dragVelocity = -step / 0.016;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastClientX = e.clientX;
      dragDistPx = 0;
      dragVelocity = 0;
      container.style.cursor = 'grabbing';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragging && dragDistPx < 8 && !editModeRef.current && curveData) {
        // Determine which card tile on the loop was clicked cleanly using screen-space projection
        const rect = container.getBoundingClientRect();
        const clickNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const clickNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        const mv = mvMat4.elements;
        const proj = projMat4.elements;
        const tileCount = Math.min(MAX_CARDS, Math.max(4, Math.round(curveData.L / (0.86 * cardShape))));
        let bestIdx = -1;
        let bestDistSq = 0.025; // generous screen-NDC click radius

        for (let r = 0; r < tileCount; r++) {
          const sNorm = (((r + 0.5) / tileCount + scrollOffset) % 1 + 1) % 1;
          const pt = curveData.P[Math.round(sNorm * curveData.M) % curveData.M];
          const vx = mv[0] * pt[0] + mv[4] * pt[1] + mv[8] * pt[2] + mv[12];
          const vy = mv[1] * pt[0] + mv[5] * pt[1] + mv[9] * pt[2] + mv[13];
          const vz = mv[2] * pt[0] + mv[6] * pt[1] + mv[10] * pt[2] + mv[14];
          const cw = -vz;
          if (cw <= 0.1) continue;
          const sx = (proj[0] * vx) / cw;
          const sy = (proj[5] * vy) / cw;
          const dSq = (sx - clickNdcX) * (sx - clickNdcX) + (sy - clickNdcY) * (sy - clickNdcY);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = r;
          }
        }

        if (bestIdx >= 0 && tileSources.length > 0) {
          const hit = tileSources[bestIdx % tileSources.length];
          if (hit?.productId) {
            onNavigateRef.current({ name: 'product', productId: hit.productId });
          } else if (hit?.categoryId) {
            onNavigateRef.current({ name: 'shop', category: hit.categoryId });
          } else {
            onNavigateRef.current({
              name: 'shop',
              heading: 'Tất cả sản phẩm',
              subheading: 'Mọi thiết kế trong các gam màu hài hoà với nhau.',
            });
          }
        }
      }
      dragging = false;
      container.style.cursor = 'grab';
    };

    const onScroll = () => {
      const sy = window.scrollY;
      scrollEnergy += (sy - lastScrollY) * 0.0009;
      lastScrollY = sy;
    };

    container.style.cursor = 'grab';
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('scroll', onScroll, { passive: true });

    let visible = true;
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(container);

    const startTime = performance.now();
    let prevTime = startTime;
    let twistPhase = 0;

    function afterDraw(cb: () => void) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const renderFrame = (now: number) => {
      if (disposed || !curveData) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      // Exact Kringle 3.4s intro choreography:
      // 0.0 -> 2.95s: Ribbon unfurls progressively along the curve while camera sweeps in
      // 2.0 -> 3.4s: Wordmark fades in + gently rises into the heart of the infinity loop
      const useIntro = !reducedMotion;
      const introProgress = useIntro ? elapsed / 3.4 : 1;
      const reveal = useIntro ? easeInOutCubic(Math.min(1, introProgress * 1.15)) : 1;
      const camZoomMult = useIntro ? 1 + (1 - easeOutCubic(introProgress)) * 0.35 : 1;
      const wordmarkOpacity = useIntro ? easeOutCubic((elapsed - 2.0) / 1.4) : 1;
      const imgFade = loadedImageCount > 0 ? easeOutCubic((now - atlasReadyTime) / 450) : 0;

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      scrollEnergy *= 0.92;

      const rect = container.getBoundingClientRect();
      const rawScrollFrac =
        rect.height > 0 ? Math.max(0, Math.min(1, -rect.top / rect.height)) : 0;
      scrollLerp += (rawScrollFrac - scrollLerp) * (reducedMotion ? 1 : 0.08);
      const scrollEase = reducedMotion ? 0 : easeInOutCubic(scrollLerp);
      const scrollDelta = reducedMotion ? 0 : scrollLerp - prevScrollLerp;
      prevScrollLerp = scrollLerp;

      if (!dragging) {
        dragVelocity *= 0.94;
        scrollOffset += dragVelocity * dt;
      }

      const ribbonWidth = 0.86;
      const tileCount = Math.min(
        MAX_CARDS,
        Math.max(4, Math.round(curveData.L / (ribbonWidth * cardShape)))
      );
      const cardAspect = curveData.L / (tileCount * ribbonWidth);

      const speed = reducedMotion ? 0 : 0.35;
      const twistDrift = reducedMotion ? 0 : 0.25;
      scrollOffset +=
        ((speed + scrollEnergy * 6) / tileCount) *
          dt *
          (useIntro ? Math.min(1, introProgress * 1.5) : 1) +
        scrollDelta * 0.9;
      twistPhase += (twistDrift + scrollEnergy * 2) * dt + scrollDelta * 3.2;

      const fov = (30 * Math.PI) / 180;
      const aspect = viewW / viewH;
      const padScale = aspect < 1 ? 1.20 : 1.15;
      const halfW = (curveData.width / 2 + ribbonWidth * 0.70) * padScale;
      const halfH = (curveData.height / 2 + ribbonWidth * 0.70) * padScale;
      const distX = halfW / (Math.tan(fov / 2) * aspect);
      const distY = halfH / Math.tan(fov / 2);
      const camDist = Math.max(distX, distY) * camZoomMult;

      writePerspectiveMatrix(projMat4, fov, aspect, 0.1, 100);
      const idleSway = reducedMotion ? 0 : Math.sin(elapsed * 0.35) * (aspect < 1 ? 0.03 : 0.06);
      const rotX =
        -0.08 +
        pointer.y * 0.10 +
        (useIntro ? (1 - easeOutCubic(introProgress)) * -0.30 : 0) +
        scrollEase * 0.10;
      const rotY =
        pointer.x * (aspect < 1 ? 0.18 : 0.28) +
        idleSway +
        (useIntro ? (1 - easeOutCubic(introProgress)) * 0.5 : 0) +
        scrollEase * 0.28;
      const rotZ = verticalMode ? 0 : useIntro ? (1 - easeOutCubic(introProgress)) * -0.08 : 0;

      writeModelViewMatrix(mvMat4, nmMat3, rotX, rotY, rotZ, camDist, 0);
      const nm = nmMat3.elements;

      // Update per-tile upright flip array so photos never appear upside down on twisted backs
      const tanHalfFov = 1 / Math.tan(fov / 2);
      const applyNm = (v: [number, number, number]): [number, number, number] => [
        nm[0] * v[0] + nm[3] * v[1] + nm[6] * v[2],
        nm[1] * v[0] + nm[4] * v[1] + nm[7] * v[2],
        nm[2] * v[0] + nm[5] * v[1] + nm[8] * v[2],
      ];

      const flipArr = ribbonUniforms.uFlip.value;
      for (let r = 0; r < tileCount; r++) {
        const sNorm = (((r + 0.5) / tileCount + scrollOffset) % 1 + 1) % 1;
        const mIdx = Math.round(sNorm * curveData.M) % curveData.M;
        const th = 2 * Math.PI * 2 * sNorm + twistPhase;
        const pPt = curveData.P[mIdx];
        const nVec = curveData.N[mIdx];
        const bVec = curveData.B[mIdx];
        const tVec = curveData.T[mIdx];
        const c = Math.cos(th);
        const s = Math.sin(th);
        const wVec: [number, number, number] = [
          c * nVec[0] + s * bVec[0],
          c * nVec[1] + s * bVec[1],
          c * nVec[2] + s * bVec[2],
        ];
        const nSurf = vCross(tVec, wVec);
        const viewP = applyNm(pPt);
        viewP[2] -= camDist;
        const viewWVec = applyNm(wVec);
        const viewN = applyNm(nSurf);
        const facingSign = -(viewN[0] * viewP[0] + viewN[1] * viewP[1] + viewN[2] * viewP[2]);
        const upDir: [number, number, number] =
          facingSign > 0 ? viewWVec : [-viewWVec[0], -viewWVec[1], -viewWVec[2]];
        const eps = 0.05;
        const sy0 = (tanHalfFov * viewP[1]) / -viewP[2];
        const sy1 = (tanHalfFov * (viewP[1] + upDir[1] * eps)) / -(viewP[2] + upDir[2] * eps);
        if (sy1 - sy0 < -0.004) flipArr[r] = 1;
        else if (sy1 - sy0 > 0.004) flipArr[r] = 0;
      }

      ribbonUniforms.uPhase.value = twistPhase;
      ribbonUniforms.uWidth.value = ribbonWidth;
      ribbonUniforms.uCount.value = tileCount;
      ribbonUniforms.uOffset.value = scrollOffset;
      ribbonUniforms.uImgCount.value = Math.max(1, loadedImageCount);
      ribbonUniforms.uCols.value = atlasCols;
      ribbonUniforms.uRows.value = atlasRows;
      ribbonUniforms.uAspect.value = cardAspect;
      ribbonUniforms.uReveal.value = reveal;
      ribbonUniforms.uNear.value = camDist - 1.2;
      ribbonUniforms.uFar.value = camDist + 1.8;
      ribbonUniforms.uHasImg.value = loadedImageCount > 0 ? imgFade : 0.0;

      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
      renderer.render(ribbonScene, dummyCamera);

      if (wordmarkReady && wordmarkOpacity > 0.001) {
        const wmWidth = curveData.width * (aspect < 1 ? 0.65 : 0.70);
        wordmarkUniforms.uSize.value.set(wmWidth, wmWidth / wordmarkAspect);
        wordmarkUniforms.uOpacity.value = wordmarkOpacity;
        wordmarkUniforms.uLift.value = (1 - wordmarkOpacity) * -0.25;
        renderer.render(wordmarkScene, dummyCamera);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (visible && !document.hidden) {
        renderFrame(now);
      }
      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      renderFrame(performance.now());
      afterDraw(() => tick(performance.now()));
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onScroll);
      ribbonGeo?.dispose();
      wordmarkGeo?.dispose();
      ribbonMaterial.dispose();
      wordmarkMaterial.dispose();
      atlasTexture?.dispose();
      wordmarkTexture?.dispose();
      renderer.dispose();
    };
  }, [sourceSignature, tileSources]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#f6f5f2] select-none touch-pan-y"
    >
      <canvas
        ref={canvasRef}
        aria-label="The Mantis"
        role="img"
        className="absolute inset-0 w-full h-full block"
      />
    </div>
  );
};

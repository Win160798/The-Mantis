import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, ArrowRight, Check, RefreshCw, Ruler, X } from 'lucide-react';
import {
  HalcyCategoryItem,
  HalcyColour,
  HalcyColourId,
  HalcyProduct,
  formatVnd,
  getCategoryLabel,
  getProductImagesForColour,
} from '../data/halcyCatalog';
import { getColourFromList } from '../data/halcySiteStore';
import { CartItem, PageView } from '../types/navigation';

interface ClothingRack3DProps {
  products: HalcyProduct[];
  colours: HalcyColour[];
  categories: HalcyCategoryItem[];
  highlightedColour?: HalcyColourId | 'all';
  onNavigate: (route: PageView) => void;
  onAddItemsToBag: (items: CartItem[]) => void;
}

interface GarmentRig {
  productId: string;
  index: number;
  baseZ: number;
  root: THREE.Group;
  spinGroup: THREE.Group;
  frontMat: THREE.MeshBasicMaterial;
  backMat: THREE.MeshBasicMaterial;
  defaultFrontTex: THREE.CanvasTexture;
  defaultBackTex: THREE.CanvasTexture;
  hookMat: THREE.MeshStandardMaterial;
  hookGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  curX: number;
  curY: number;
  curZ: number;
  curScale: number;
  curRotY: number;
  curTiltZ: number;
  curOpacity: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '8');
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

function isWarmSkinPixel(r: number, g: number, b: number): boolean {
  return r > 98 && g > 48 && b > 26 && r > g + 12 && (r - b) > 26 && Math.abs(r - g) < 82;
}

function createCutoutGarmentTexture(
  imageUrl: string | undefined,
  fallbackHex: string,
  garmentKind: 'top' | 'bottom',
  isLongCoat: boolean,
  onReady: (tex: THREE.CanvasTexture) => void
): THREE.CanvasTexture {
  const outW = 1040;
  const outH = 1520;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');

  // Minimal transparent-edged silhouette placeholder while image loads
  if (ctx) {
    ctx.clearRect(0, 0, outW, outH);
    ctx.fillStyle = fallbackHex;
    ctx.beginPath();
    if (garmentKind === 'bottom') {
      ctx.moveTo(outW * 0.28, outH * 0.06);
      ctx.lineTo(outW * 0.72, outH * 0.06);
      ctx.lineTo(outW * 0.76, outH * 0.92);
      ctx.lineTo(outW * 0.54, outH * 0.92);
      ctx.lineTo(outW * 0.5, outH * 0.42);
      ctx.lineTo(outW * 0.46, outH * 0.92);
      ctx.lineTo(outW * 0.24, outH * 0.92);
    } else {
      ctx.moveTo(outW * 0.36, outH * 0.08);
      ctx.lineTo(outW * 0.64, outH * 0.08);
      ctx.lineTo(outW * 0.88, outH * 0.24);
      ctx.lineTo(outW * 0.84, outH * 0.78);
      ctx.lineTo(outW * 0.73, outH * 0.78);
      ctx.lineTo(outW * 0.73, outH * 0.42);
      ctx.lineTo(outW * 0.71, outH * 0.9);
      ctx.lineTo(outW * 0.29, outH * 0.9);
      ctx.lineTo(outW * 0.27, outH * 0.42);
      ctx.lineTo(outW * 0.27, outH * 0.78);
      ctx.lineTo(outW * 0.16, outH * 0.78);
      ctx.lineTo(outW * 0.12, outH * 0.24);
    }
    ctx.closePath();
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  if (!imageUrl) return texture;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (!ctx || img.naturalWidth === 0) return;

    const w = 480;
    const h = 680;
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const tctx = tmp.getContext('2d');
    if (!tctx) return;

    // Fit entire photo proportionally inside tmp canvas so no garment edges get cropped off before keying
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = Math.round(img.naturalWidth * scale);
    const dh = Math.round(img.naturalHeight * scale);
    const dx = Math.floor((w - dw) / 2);
    const dy = Math.floor((h - dh) / 2);

    tctx.clearRect(0, 0, w, h);
    tctx.drawImage(img, dx, dy, dw, dh);

    const imgData = tctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const totalPx = w * h;
    const bgMask = new Uint8Array(totalPx);

    // Detect if PNG/WebP already has transparent alpha around outer edges
    let hasNativeAlpha = false;
    for (let x = dx; x < dx + dw; x += 8) {
      const topA = d[(dy * w + x) * 4 + 3];
      if (topA < 230) {
        hasNativeAlpha = true;
        break;
      }
    }

    const x0 = Math.max(0, dx + 2);
    const x1 = Math.min(w - 1, dx + dw - 3);
    const y0 = Math.max(0, dy + 2);
    const y1 = Math.min(h - 1, dy + dh - 3);

    // Mark out-of-frame padding as background immediately
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x < x0 || x > x1 || y < y0 || y > y1) {
          bgMask[y * w + x] = 1;
        }
      }
    }

    if (hasNativeAlpha) {
      for (let i = 0; i < totalPx; i++) {
        if (d[i * 4 + 3] < 115) bgMask[i] = 1;
      }
    } else {
      // Sample studio backdrop color from perimeter inside drawn region
      const sampleAt = (px: number, py: number) => {
        const i = (py * w + px) * 4;
        return [d[i], d[i + 1], d[i + 2]] as const;
      };

      const borderSamples: Array<readonly [number, number, number]> = [];
      for (let x = x0; x <= x1; x += 10) {
        borderSamples.push(sampleAt(x, y0));
        borderSamples.push(sampleAt(x, y1));
      }
      for (let y = y0; y <= y1; y += 10) {
        borderSamples.push(sampleAt(x0, y));
        borderSamples.push(sampleAt(x1, y));
      }

      const rs = borderSamples.map((s) => s[0]).sort((a, b) => a - b);
      const gs = borderSamples.map((s) => s[1]).sort((a, b) => a - b);
      const bs = borderSamples.map((s) => s[2]).sort((a, b) => a - b);
      const mid = Math.floor(borderSamples.length / 2);
      const bgR = rs[mid] ?? 232;
      const bgG = gs[mid] ?? 230;
      const bgB = bs[mid] ?? 226;
      const bgChroma = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);

      // Measure how uniform the studio backdrop is from border samples
      const borderDists = borderSamples
        .map((s) => Math.abs(s[0] - bgR) + Math.abs(s[1] - bgG) + Math.abs(s[2] - bgB))
        .sort((a, b) => a - b);
      const p90BorderDist = borderDists[Math.floor(borderDists.length * 0.9)] ?? 10;

      // Probe center subject brightness to protect light-colored garments
      let centerLumSum = 0;
      let centerLumCount = 0;
      for (let y = Math.floor(h * 0.4); y <= Math.floor(h * 0.62); y += 6) {
        for (let x = Math.floor(w * 0.36); x <= Math.floor(w * 0.64); x += 6) {
          const p = (y * w + x) * 4;
          centerLumSum += 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
          centerLumCount++;
        }
      }
      const centerLum = centerLumCount > 0 ? centerLumSum / centerLumCount : 150;
      const isPaleSubject = centerLum > 170;

      const lum = new Float32Array(totalPx);
      for (let i = 0; i < totalPx; i++) {
        const p = i * 4;
        lum[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
      }

      // Tight studio-wall tolerances: glide smoothly over studio gradients, stop dead at fabric/highlight edges
      const maxSeedDist = Math.min(isPaleSubject ? 34 : 44, Math.max(18, p90BorderDist + 14));
      const maxChromaShift = isPaleSubject ? 9 : 12;
      const maxGrad = isPaleSubject ? 14 : 18;
      const maxStep = isPaleSubject ? 8 : 11;

      const visited = new Uint8Array(totalPx);
      const stack = new Int32Array(totalPx);
      let sp = 0;

      const pushSeed = (px: number, py: number) => {
        const idx = py * w + px;
        if (!visited[idx]) {
          visited[idx] = 1;
          stack[sp++] = idx;
        }
      };

      // Seed all 4 borders
      for (let x = x0; x <= x1; x++) {
        pushSeed(x, y0);
        pushSeed(x, y1);
      }
      for (let y = y0; y <= y1; y++) {
        pushSeed(x0, y);
        pushSeed(x1, y);
      }

      const floodFromStack = (seedDistCap: number, chromaCap: number, gradCap: number) => {
        while (sp > 0) {
          const idx = stack[--sp];
          const p = idx * 4;
          const r = d[p];
          const g = d[p + 1];
          const b = d[p + 2];

          const distFromSeed = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          const chromaShift = Math.abs(chroma - bgChroma);

          const x = idx % w;
          const y = (idx - x) / w;

          const leftL = x > 0 ? lum[idx - 1] : lum[idx];
          const rightL = x < w - 1 ? lum[idx + 1] : lum[idx];
          const upL = y > 0 ? lum[idx - w] : lum[idx];
          const downL = y < h - 1 ? lum[idx + w] : lum[idx];
          const grad = Math.abs(rightL - leftL) + Math.abs(downL - upL);

          if (distFromSeed < seedDistCap && chromaShift < chromaCap && grad < gradCap) {
            bgMask[idx] = 1;

            const tryNeighbor = (nIdx: number) => {
              if (visited[nIdx]) return;
              const np = nIdx * 4;
              const stepDiff =
                Math.abs(d[np] - r) + Math.abs(d[np + 1] - g) + Math.abs(d[np + 2] - b);
              if (stepDiff < maxStep) {
                visited[nIdx] = 1;
                stack[sp++] = nIdx;
              }
            };

            if (x > x0) tryNeighbor(idx - 1);
            if (x < x1) tryNeighbor(idx + 1);
            if (y > y0) tryNeighbor(idx - w);
            if (y < y1) tryNeighbor(idx + w);
          }
        }
      };

      floodFromStack(maxSeedDist, maxChromaShift, maxGrad);

      // Clear enclosed backdrop holes inside hanger hook loops ONLY near very top
      const upperHoleLimitY = Math.min(y1, y0 + Math.floor((y1 - y0) * 0.28));
      for (let y = y0; y <= upperHoleLimitY; y++) {
        for (let x = x0; x <= x1; x++) {
          const idx = y * w + x;
          if (visited[idx] || bgMask[idx]) continue;
          const p = idx * 4;
          const distFromSeed =
            Math.abs(d[p] - bgR) + Math.abs(d[p + 1] - bgG) + Math.abs(d[p + 2] - bgB);
          const chroma = Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2]);
          if (distFromSeed < 18 && Math.abs(chroma - bgChroma) < 10) {
            visited[idx] = 1;
            stack[sp++] = idx;
          }
        }
      }
      if (sp > 0) {
        floodFromStack(20, 10, 16);
      }
    }

    // Compute foreground row stats from separated subject mask
    const rowFgCount = new Int32Array(h);
    const rowMinX = new Int32Array(h).fill(w);
    const rowMaxX = new Int32Array(h).fill(-1);
    let fgMinY = h;
    let fgMaxY = -1;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!bgMask[y * w + x]) {
          rowFgCount[y]++;
          if (x < rowMinX[y]) rowMinX[y] = x;
          if (x > rowMaxX[y]) rowMaxX[y] = x;
          if (y < fgMinY) fgMinY = y;
          if (y > fgMaxY) fgMaxY = y;
        }
      }
    }

    const fgH = Math.max(1, fgMaxY - fgMinY + 1);
    const centerXs: number[] = [];
    for (
      let y = Math.floor(fgMinY + fgH * 0.32);
      y <= Math.floor(fgMinY + fgH * 0.68);
      y++
    ) {
      if (y >= 0 && y < h && rowFgCount[y] > 28) {
        centerXs.push((rowMinX[y] + rowMaxX[y]) * 0.5);
      }
    }
    centerXs.sort((a, b) => a - b);
    const fgCenterX = centerXs[Math.floor(centerXs.length / 2)] ?? w * 0.5;

    let maxTorsoWidth = 0;
    for (
      let y = Math.floor(fgMinY + fgH * 0.25);
      y <= Math.floor(fgMinY + fgH * 0.72);
      y++
    ) {
      if (y >= 0 && y < h && rowFgCount[y] > maxTorsoWidth) {
        maxTorsoWidth = rowFgCount[y];
      }
    }
    maxTorsoWidth = Math.max(maxTorsoWidth, 64);

    // Stage B: Strip any hanger/hook (and model head/skin/other garments if model photo), keeping ONLY the pure garment identically
    if (fgMaxY > fgMinY + 16) {
      if (garmentKind === 'bottom') {
        const bandY0 = Math.max(y0, Math.floor(fgMinY + fgH * 0.52));
        const bandY1 = Math.min(y1, Math.floor(fgMinY + fgH * 0.72));
        const pantRs: number[] = [];
        const pantGs: number[] = [];
        const pantBs: number[] = [];

        for (let y = bandY0; y <= bandY1; y += 2) {
          for (let x = x0; x <= x1; x += 2) {
            const idx = y * w + x;
            if (bgMask[idx]) continue;
            const p = idx * 4;
            pantRs.push(d[p]);
            pantGs.push(d[p + 1]);
            pantBs.push(d[p + 2]);
          }
        }
        pantRs.sort((a, b) => a - b);
        pantGs.sort((a, b) => a - b);
        pantBs.sort((a, b) => a - b);
        const pMid = Math.floor(pantRs.length / 2);
        const [fbR, fbG, fbB] = hexToRgb(fallbackHex);
        const pR = pantRs[pMid] ?? fbR;
        const pG = pantGs[pMid] ?? fbG;
        const pB = pantBs[pMid] ?? fbB;
        const pLum = 0.299 * pR + 0.587 * pG + 0.114 * pB;
        const maxPantDist = pLum > 188 ? 78 : 102;

        const rowMatchRatio = new Float32Array(h);
        for (let y = fgMinY; y <= fgMaxY; y++) {
          if (rowFgCount[y] < 8) continue;
          let matched = 0;
          for (let x = x0; x <= x1; x++) {
            const idx = y * w + x;
            if (bgMask[idx]) continue;
            const p = idx * 4;
            if (rgbDist(d[p], d[p + 1], d[p + 2], pR, pG, pB) < maxPantDist) {
              matched++;
            }
          }
          rowMatchRatio[y] = matched / rowFgCount[y];
        }

        let waistY = fgMinY;
        for (let y = fgMinY; y <= Math.min(fgMaxY, fgMinY + Math.floor(fgH * 0.25)); y++) {
          if (rowFgCount[y] < maxTorsoWidth * 0.34) {
            waistY = y + 1;
          } else {
            break;
          }
        }

        let lowStreak = 0;
        for (let y = Math.floor(fgMinY + fgH * 0.52); y >= waistY; y--) {
          if (rowFgCount[y] < 8 || rowMatchRatio[y] < 0.36) {
            lowStreak++;
            if (lowStreak >= 6) {
              waistY = Math.max(waistY, y + 6);
              break;
            }
          } else {
            lowStreak = 0;
          }
        }

        let ankleY = fgMaxY;
        lowStreak = 0;
        for (let y = Math.floor(fgMinY + fgH * 0.78); y <= fgMaxY; y++) {
          if (rowFgCount[y] >= 8 && rowMatchRatio[y] < 0.34) {
            lowStreak++;
            if (lowStreak >= 6) {
              ankleY = y - 6;
              break;
            }
          } else {
            lowStreak = 0;
          }
        }

        for (let y = fgMinY; y <= fgMaxY; y++) {
          for (let x = x0; x <= x1; x++) {
            const idx = y * w + x;
            if (bgMask[idx]) continue;
            if (y < waistY || y > ankleY) {
              bgMask[idx] = 1;
              continue;
            }
            if (y < waistY + fgH * 0.14) {
              const p = idx * 4;
              const dist = rgbDist(d[p], d[p + 1], d[p + 2], pR, pG, pB);
              if (isWarmSkinPixel(d[p], d[p + 1], d[p + 2]) && dist > 48) {
                bgMask[idx] = 1;
              }
            }
          }
        }
      } else {
        // TOP GARMENT (Shirts, Polos, Knitwear, Jackets, Overcoats)
        let shoulderY = Math.min(fgMaxY, fgMinY + Math.round(fgH * 0.22));
        for (
          let y = fgMinY;
          y <= Math.min(fgMaxY - 16, fgMinY + Math.round(fgH * 0.42));
          y++
        ) {
          const lookAheadY = Math.min(fgMaxY, y + 14);
          if (
            rowFgCount[y] >= maxTorsoWidth * 0.45 &&
            rowFgCount[lookAheadY] >= maxTorsoWidth * 0.56
          ) {
            shoulderY = y;
            break;
          }
        }

        // Sample true garment fabric colors from torso
        const garmentSamples: Array<[number, number, number]> = [];
        const sampleY0 = Math.min(fgMaxY, shoulderY + Math.round(fgH * 0.08));
        const sampleY1 = Math.min(fgMaxY, shoulderY + Math.round(fgH * 0.46));
        const sampleFracs = [-0.26, -0.14, 0, 0.14, 0.26];
        for (const frac of sampleFracs) {
          const sx = Math.round(fgCenterX + frac * maxTorsoWidth);
          if (sx < x0 || sx > x1) continue;
          const rs: number[] = [];
          const gs: number[] = [];
          const bs: number[] = [];
          for (let y = sampleY0; y <= sampleY1; y += 3) {
            const idx = y * w + sx;
            if (bgMask[idx]) continue;
            const p = idx * 4;
            rs.push(d[p]);
            gs.push(d[p + 1]);
            bs.push(d[p + 2]);
          }
          if (rs.length >= 4) {
            rs.sort((a, b) => a - b);
            gs.sort((a, b) => a - b);
            bs.sort((a, b) => a - b);
            const m = Math.floor(rs.length / 2);
            garmentSamples.push([rs[m], gs[m], bs[m]]);
          }
        }
        const [fbR, fbG, fbB] = hexToRgb(fallbackHex);
        if (garmentSamples.length === 0) {
          garmentSamples.push([fbR, fbG, fbB]);
        }

        const minColorDist = (
          r: number,
          g: number,
          b: number,
          pal: Array<[number, number, number]>
        ) => {
          let best = 999;
          for (let k = 0; k < pal.length; k++) {
            const dist = rgbDist(r, g, b, pal[k][0], pal[k][1], pal[k][2]);
            if (dist < best) best = dist;
          }
          return best;
        };

        // Check whether top above shoulderY is a human head/skin vs wire hook + hanger
        let topWarmSkinPx = 0;
        let topSampledPx = 0;
        let maxTopWidthAboveShoulder = 0;
        for (let y = fgMinY; y < Math.max(fgMinY, shoulderY - 4); y++) {
          if (rowFgCount[y] > maxTopWidthAboveShoulder) {
            maxTopWidthAboveShoulder = rowFgCount[y];
          }
          for (let x = x0; x <= x1; x += 2) {
            const idx = y * w + x;
            if (bgMask[idx]) continue;
            topSampledPx++;
            const p = idx * 4;
            if (isWarmSkinPixel(d[p], d[p + 1], d[p + 2])) {
              topWarmSkinPx++;
            }
          }
        }
        const headHeight = Math.max(0, shoulderY - fgMinY);
        const hasHumanHead =
          headHeight > fgH * 0.14 &&
          maxTopWidthAboveShoulder >= maxTorsoWidth * 0.22 &&
          topSampledPx > 30 &&
          topWarmSkinPx / topSampledPx > 0.18;

        // 3. Remove narrow hook stem AND positively-matched hanger arch pixels ONLY (never eats collar shadows or buttons!)
        let hookRowCount = 0;
        let hookEndY = fgMinY;
        for (let y = fgMinY; y <= Math.min(fgMaxY, fgMinY + Math.round(fgH * 0.12)); y++) {
          if (rowFgCount[y] < maxTorsoWidth * 0.08) {
            hookRowCount++;
            hookEndY = y + 1;
            for (let x = x0; x <= x1; x++) {
              bgMask[y * w + x] = 1;
            }
          } else {
            break;
          }
        }

        // If a top wire hook was detected, sample the wooden/plastic hanger bar right below hookEndY
        if (!hasHumanHead && hookRowCount >= 4 && hookEndY < shoulderY + fgH * 0.06) {
          const hangerSampleRs: number[] = [];
          const hangerSampleGs: number[] = [];
          const hangerSampleBs: number[] = [];
          const archScanEndY = Math.min(fgMaxY, hookEndY + Math.round(fgH * 0.055));

          for (let y = hookEndY; y <= archScanEndY; y++) {
            for (let x = x0; x <= x1; x++) {
              const idx = y * w + x;
              if (bgMask[idx]) continue;
              if (Math.abs(x - fgCenterX) > maxTorsoWidth * 0.16) continue;
              const p = idx * 4;
              // Exclude pixels that already look like the shirt torso color
              if (minColorDist(d[p], d[p + 1], d[p + 2], garmentSamples) > 26) {
                hangerSampleRs.push(d[p]);
                hangerSampleGs.push(d[p + 1]);
                hangerSampleBs.push(d[p + 2]);
              }
            }
          }

          if (hangerSampleRs.length >= 12) {
            hangerSampleRs.sort((a, b) => a - b);
            hangerSampleGs.sort((a, b) => a - b);
            hangerSampleBs.sort((a, b) => a - b);
            const hm = Math.floor(hangerSampleRs.length / 2);
            const hR = hangerSampleRs[hm];
            const hG = hangerSampleGs[hm];
            const hB = hangerSampleBs[hm];

            // Verify sampled hanger color is genuinely different from shirt fabric
            if (minColorDist(hR, hG, hB, garmentSamples) > 26) {
              const hStack = new Int32Array(totalPx);
              const hVisited = new Uint8Array(totalPx);
              let hsp = 0;

              const hangerLimitY = Math.min(fgMaxY, shoulderY + Math.round(fgH * 0.085));
              const hangerHalfW = maxTorsoWidth * 0.21;

              // Seed directly from the hanger apex pixels right below hookEndY
              for (let y = hookEndY; y <= Math.min(hangerLimitY, hookEndY + 12); y++) {
                for (let x = x0; x <= x1; x++) {
                  const idx = y * w + x;
                  if (bgMask[idx] || hVisited[idx]) continue;
                  if (Math.abs(x - fgCenterX) > maxTorsoWidth * 0.15) continue;
                  const p = idx * 4;
                  const distH = rgbDist(d[p], d[p + 1], d[p + 2], hR, hG, hB);
                  const distG = minColorDist(d[p], d[p + 1], d[p + 2], garmentSamples);
                  if (distH < 34 && distH + 8 < distG) {
                    bgMask[idx] = 1;
                    hVisited[idx] = 1;
                    hStack[hsp++] = idx;
                  }
                }
              }

              // Propagate ONLY through pixels matching the hanger color (stops cleanly at collar edge/shadows/buttons)
              while (hsp > 0) {
                const idx = hStack[--hsp];
                const neighbors = [idx - 1, idx + 1, idx - w, idx + w];
                for (let n = 0; n < neighbors.length; n++) {
                  const nIdx = neighbors[n];
                  if (nIdx < 0 || nIdx >= totalPx || bgMask[nIdx] || hVisited[nIdx]) continue;
                  const nx = nIdx % w;
                  const ny = (nIdx - nx) / w;
                  if (ny < hookEndY || ny > hangerLimitY) continue;
                  if (Math.abs(nx - fgCenterX) > hangerHalfW) continue;

                  const np = nIdx * 4;
                  const distH = rgbDist(d[np], d[np + 1], d[np + 2], hR, hG, hB);
                  const distG = minColorDist(d[np], d[np + 1], d[np + 2], garmentSamples);
                  if (distH < 32 && distH + 6 < distG) {
                    bgMask[nIdx] = 1;
                    hVisited[nIdx] = 1;
                    hStack[hsp++] = nIdx;
                  }
                }
              }
            }
          }
        }

        // 4. Only if a human model is actually wearing the garment: remove head, neck skin, cuff hands & lower trousers
        if (hasHumanHead) {
          const collarTopY = Math.max(fgMinY, shoulderY - Math.round(fgH * 0.024));
          const minHemY = Math.min(fgMaxY, shoulderY + Math.round(fgH * 0.3));
          const hardMaxHemY = Math.min(
            fgMaxY,
            shoulderY + Math.round(fgH * (isLongCoat ? 0.62 : 0.52))
          );
          let hemY = fgMaxY;
          let offGarmentStreak = 0;

          for (let y = minHemY; y <= hardMaxHemY; y++) {
            const totalRow = rowFgCount[y];
            if (totalRow < 10) {
              offGarmentStreak++;
              if (offGarmentStreak >= 8) {
                hemY = y - 8;
                break;
              }
              continue;
            }

            if (y > shoulderY + Math.round(fgH * 0.36)) {
              let centerGap = 0;
              const cxStart = Math.max(0, Math.round(fgCenterX - 14));
              const cxEnd = Math.min(w - 1, Math.round(fgCenterX + 14));
              for (let x = cxStart; x <= cxEnd; x++) {
                if (bgMask[y * w + x]) centerGap++;
              }
              if (centerGap >= 8 && totalRow < maxTorsoWidth * 0.72) {
                hemY = y - 2;
                break;
              }
            }

            let matched = 0;
            for (let x = x0; x <= x1; x++) {
              const idx = y * w + x;
              if (bgMask[idx]) continue;
              const p = idx * 4;
              if (minColorDist(d[p], d[p + 1], d[p + 2], garmentSamples) < 92) {
                matched++;
              }
            }
            if (matched / totalRow < 0.28) {
              offGarmentStreak++;
              if (offGarmentStreak >= 10) {
                hemY = y - 10;
                break;
              }
            } else {
              offGarmentStreak = 0;
            }
          }

          const neckDepth = Math.round(fgH * 0.13);
          const neckHalfW = maxTorsoWidth * 0.13;
          for (let y = fgMinY; y <= fgMaxY; y++) {
            for (let x = x0; x <= x1; x++) {
              const idx = y * w + x;
              if (bgMask[idx]) continue;

              if (y < collarTopY || y > hemY) {
                bgMask[idx] = 1;
                continue;
              }

              const p = idx * 4;
              const r = d[p];
              const g = d[p + 1];
              const b = d[p + 2];

              if (y < collarTopY + neckDepth && Math.abs(x - fgCenterX) < neckHalfW) {
                const progress = (y - collarTopY) / Math.max(1, neckDepth);
                const coneHalf = neckHalfW * (1 - progress * 0.65);
                if (Math.abs(x - fgCenterX) <= coneHalf) {
                  const diffC = minColorDist(r, g, b, garmentSamples);
                  if (
                    (isWarmSkinPixel(r, g, b) && diffC > 46) ||
                    (progress < 0.18 && Math.abs(x - fgCenterX) < neckHalfW * 0.62 && diffC > 40)
                  ) {
                    bgMask[idx] = 1;
                    continue;
                  }
                }
              }

              if (y > shoulderY + fgH * 0.2 && Math.abs(x - fgCenterX) > maxTorsoWidth * 0.24) {
                if (
                  isWarmSkinPixel(r, g, b) &&
                  minColorDist(r, g, b, garmentSamples) > 56
                ) {
                  bgMask[idx] = 1;
                }
              }
            }
          }
        }
      }
    }

    // Apply clean edge anti-aliasing feathering to alpha mask ONLY
    const alphaMap = new Uint8Array(totalPx);
    for (let i = 0; i < totalPx; i++) {
      alphaMap[i] = bgMask[i] ? 0 : 255;
    }

    const softened = new Uint8Array(alphaMap);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (alphaMap[i] === 0) continue;
        const bgNeighbors =
          (alphaMap[i - 1] === 0 ? 1 : 0) +
          (alphaMap[i + 1] === 0 ? 1 : 0) +
          (alphaMap[i - w] === 0 ? 1 : 0) +
          (alphaMap[i + w] === 0 ? 1 : 0);
        if (bgNeighbors >= 2) {
          softened[i] = 0;
        } else if (bgNeighbors === 1) {
          softened[i] = 145;
        }
      }
    }

    // Store pure white+alpha mask into tmp, and find tight bounding box directly from softened mask
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const a = softened[idx];
        const p = idx * 4;
        d[p] = 255;
        d[p + 1] = 255;
        d[p + 2] = 255;
        d[p + 3] = a;
        if (a > 40) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    tctx.putImageData(imgData, 0, 0);

    // Composite the ORIGINAL full-resolution image directly at 1040x1520 masked by tmp (zero downscale blur!)
    ctx.clearRect(0, 0, outW, outH);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (maxX > minX + 12 && maxY > minY + 12) {
      const u0 = Math.max(0, (minX - dx) / dw);
      const v0 = Math.max(0, (minY - dy) / dh);
      const u1 = Math.min(1, (maxX + 1 - dx) / dw);
      const v1 = Math.min(1, (maxY + 1 - dy) / dh);

      const srcX = u0 * img.naturalWidth;
      const srcY = v0 * img.naturalHeight;
      const srcW = Math.max(1, (u1 - u0) * img.naturalWidth);
      const srcH = Math.max(1, (v1 - v0) * img.naturalHeight);

      const mSrcX = dx + u0 * dw;
      const mSrcY = dy + v0 * dh;
      const mSrcW = Math.max(1, (u1 - u0) * dw);
      const mSrcH = Math.max(1, (v1 - v0) * dh);

      const fitScale = Math.min((outW - 48) / mSrcW, (outH - 48) / mSrcH);
      const drawW = mSrcW * fitScale;
      const drawH = mSrcH * fitScale;
      const drawX = (outW - drawW) / 2;
      const drawY = 32;

      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(img, srcX, srcY, srcW, srcH, drawX, drawY, drawW, drawH);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(tmp, mSrcX, mSrcY, mSrcW, mSrcH, drawX, drawY, drawW, drawH);
    } else {
      const fitScale = Math.min(outW / img.naturalWidth, outH / img.naturalHeight);
      const drawW = img.naturalWidth * fitScale;
      const drawH = img.naturalHeight * fitScale;
      const drawX = (outW - drawW) / 2;
      const drawY = 32;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }
    ctx.restore();

    texture.needsUpdate = true;
    onReady(texture);
  };
  img.src = imageUrl;

  return texture;
}

export const ClothingRack3D: React.FC<ClothingRack3DProps> = ({
  products,
  colours,
  categories,
  highlightedColour = 'all',
  onNavigate,
  onAddItemsToBag,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const [selectedColour, setSelectedColour] = useState<HalcyColourId>('chalk');
  const [selectedSize, setSelectedSize] = useState<string>('M');
  const [activeTab, setActiveTab] = useState<'details' | 'fabric'>('details');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeExtraImage, setActiveExtraImage] = useState<string | null>(null);

  const selectedIndexRef = useRef<number | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);
  const rackScrollXRef = useRef(0);
  const rackTargetScrollXRef = useRef(0);
  const inspectSpinYRef = useRef(0);
  const inspectTargetSpinYRef = useRef(0);
  const inspectVelocityYRef = useRef(0);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const swapInspectColourRef = useRef<
    ((idx: number | null, colourId: HalcyColourId | null) => void) | null
  >(null);

  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
    setActiveExtraImage(null);
    if (selectedIndex !== null && products[selectedIndex]) {
      const p = products[selectedIndex];
      setSelectedColour(
        highlightedColour !== 'all' && p.colours.includes(highlightedColour)
          ? highlightedColour
          : p.defaultColour
      );
      setSelectedSize(
        p.sizes.includes('M')
          ? 'M'
          : p.sizes.includes('S')
          ? 'S'
          : p.sizes[0] || 'M'
      );
      setActiveTab('details');
      setAddedFeedback(false);
      setSizeGuideOpen(false);
      inspectSpinYRef.current = 0;
      inspectTargetSpinYRef.current = 0;
      inspectVelocityYRef.current = 0;
    }
    requestRenderRef.current?.();
  }, [selectedIndex, products, highlightedColour]);

  useEffect(() => {
    hoveredIndexRef.current = hoveredIndex;
    requestRenderRef.current?.();
  }, [hoveredIndex]);

  // Center rack on matching colour product when user selects a colour above
  useEffect(() => {
    if (highlightedColour !== 'all' && products.length > 0) {
      const idx = products.findIndex((p) => p.colours.includes(highlightedColour));
      if (idx >= 0) {
        const spacing = 1.08;
        const loopW = products.length * spacing;
        const targetRaw = idx * spacing;
        // Shortest wrapped delta
        let delta = ((targetRaw - rackTargetScrollXRef.current + loopW / 2) % loopW + loopW) % loopW - loopW / 2;
        rackTargetScrollXRef.current += delta;
        setHoveredIndex(idx);
        requestRenderRef.current?.();
      }
    } else if (highlightedColour === 'all') {
      setHoveredIndex(null);
      requestRenderRef.current?.();
    }
  }, [highlightedColour, products]);

  // Keyboard navigation in Inspect mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedIndexRef.current !== null) {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight' && selectedIndexRef.current !== null) {
        setSelectedIndex((prev) =>
          prev === null ? 0 : (prev + 1) % Math.max(1, products.length)
        );
      } else if (e.key === 'ArrowLeft' && selectedIndexRef.current !== null) {
        setSelectedIndex((prev) =>
          prev === null ? 0 : (prev - 1 + products.length) % Math.max(1, products.length)
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [products.length]);

  const rackSignature = useMemo(
    () =>
      products
        .map((p) => {
          const defImgs = getProductImagesForColour(p, p.defaultColour);
          const colKeys = Object.keys(p.colourImages || {})
            .sort()
            .map(
              (k) =>
                `${k}=${p.colourImages?.[k]?.frontImage || ''}|${p.colourImages?.[k]?.backImage || ''}`
            )
            .join(',');
          return `${p.id}:${p.category}:${p.name}:${defImgs.frontImage}:${defImgs.backImage}:${p.defaultColour}:${colKeys}`;
        })
        .join('|'),
    [products]
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container || products.length === 0) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.42, 6.4);
    camera.lookAt(0, 0.42, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight('#ffffff', '#b8c4d0', 1.15);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight('#ffffff', 1.4);
    dirLight.position.set(3, 5, 6);
    scene.add(dirLight);

    const disposables: Array<{ dispose: () => void }> = [];

    const total = products.length;
    const spacing = 1.42;
    const loopWidth = total * spacing;
    const railY = 1.38;

    // Single seamless horizontal chrome hanging bar (NO vertical suspension poles!)
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#dfe3e8',
      metalness: 0.92,
      roughness: 0.14,
      transparent: true,
      opacity: 1,
    });
    disposables.push(chromeMat);

    const barGeo = new THREE.CylinderGeometry(0.022, 0.022, 36, 20);
    barGeo.rotateZ(Math.PI / 2);
    const barMesh = new THREE.Mesh(barGeo, chromeMat);
    barMesh.position.set(0, railY, 0);
    scene.add(barMesh);
    disposables.push(barGeo);

    const garmentW = 1.18;
    const garmentH = 1.72;
    const gap = 0.024;

    // Sleek 3D chrome J-hook wrapping over the rail bar and tucking cleanly behind garment top
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.008, -0.032),
      new THREE.Vector3(0, 0.024, -0.025),
      new THREE.Vector3(0, 0.035, 0),
      new THREE.Vector3(0, 0.024, 0.025),
      new THREE.Vector3(0, -0.022, 0.023),
      new THREE.Vector3(0, -0.065, 0),
      new THREE.Vector3(0, -0.245, 0),
    ]);
    const hookGeo = new THREE.TubeGeometry(hookCurve, 28, 0.0085, 10, false);

    // Subtle arched chrome shoulder wire for tops (tucked cleanly behind collar opening)
    const shoulderWireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.085, -0.225, 0),
      new THREE.Vector3(-0.042, -0.185, 0),
      new THREE.Vector3(0, -0.168, 0),
      new THREE.Vector3(0.042, -0.185, 0),
      new THREE.Vector3(0.085, -0.225, 0),
    ]);
    const shoulderWireGeo = new THREE.TubeGeometry(shoulderWireCurve, 18, 0.007, 8, false);

    // Minimalist chrome clamp crossbar + pinch clips for trousers/denim
    const pantBarGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.36, 12);
    pantBarGeo.rotateZ(Math.PI / 2);
    const pantClipGeo = new THREE.BoxGeometry(0.024, 0.036, 0.026);

    const frontPlaneGeo = new THREE.PlaneGeometry(garmentW, garmentH);
    const backPlaneGeo = new THREE.PlaneGeometry(garmentW, garmentH);
    backPlaneGeo.rotateY(Math.PI);

    const hitGeo = new THREE.PlaneGeometry(garmentW * 0.9, garmentH + 0.32);
    const hitMat = new THREE.MeshBasicMaterial({
      visible: false,
      side: THREE.DoubleSide,
    });

    disposables.push(
      hookGeo,
      shoulderWireGeo,
      pantBarGeo,
      pantClipGeo,
      frontPlaneGeo,
      backPlaneGeo,
      hitGeo,
      hitMat
    );

    const rigs: GarmentRig[] = [];
    const hitMeshes: THREE.Object3D[] = [];
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    products.forEach((product, idx) => {
      const rawX = idx * spacing;
      const wrappedX = ((rawX + loopWidth / 2) % loopWidth + loopWidth) % loopWidth - loopWidth / 2;
      const baseZ = (idx % 2 === 0 ? 0.035 : -0.035) + (idx % 3) * 0.006;

      const root = new THREE.Group();
      root.position.set(wrappedX, railY, baseZ);
      scene.add(root);

      const spinGroup = new THREE.Group();
      root.add(spinGroup);

      const isBottom =
        product.category === 'Trousers' || product.category === 'Denim';
      const isLongCoat = product.id.includes('overcoat');

      const colObj = getColourFromList(colours, product.defaultColour);
      const defaultImgs = getProductImagesForColour(product, product.defaultColour);

      const frontTex = createCutoutGarmentTexture(
        defaultImgs.frontImage,
        colObj.hex,
        isBottom ? 'bottom' : 'top',
        isLongCoat,
        () => requestRenderRef.current?.()
      );
      frontTex.anisotropy = maxAnisotropy;

      const backTex = createCutoutGarmentTexture(
        defaultImgs.backImage || defaultImgs.frontImage,
        colObj.secondaryHex || colObj.hex,
        isBottom ? 'bottom' : 'top',
        isLongCoat,
        () => requestRenderRef.current?.()
      );
      backTex.anisotropy = maxAnisotropy;
      disposables.push(frontTex, backTex);

      const frontMat = new THREE.MeshBasicMaterial({
        map: frontTex,
        transparent: true,
        alphaTest: 0.16,
        side: THREE.FrontSide,
        toneMapped: false,
        opacity: 1,
      });
      const backMat = new THREE.MeshBasicMaterial({
        map: backTex,
        transparent: true,
        alphaTest: 0.16,
        side: THREE.FrontSide,
        toneMapped: false,
        opacity: 1,
      });
      const hookMat = new THREE.MeshStandardMaterial({
        color: '#dfe3e8',
        metalness: 0.9,
        roughness: 0.16,
        transparent: true,
        opacity: 1,
      });
      disposables.push(frontMat, backMat, hookMat);

      // Attach 3D chrome hook on the rail connecting seamlessly into the garment top
      const hookGroup = new THREE.Group();
      spinGroup.add(hookGroup);

      const hookMesh = new THREE.Mesh(hookGeo, hookMat);
      hookGroup.add(hookMesh);

      if (isBottom) {
        const pantBar = new THREE.Mesh(pantBarGeo, hookMat);
        pantBar.position.set(0, -0.175, 0);
        hookGroup.add(pantBar);

        const leftClip = new THREE.Mesh(pantClipGeo, hookMat);
        leftClip.position.set(-0.14, -0.185, 0);
        hookGroup.add(leftClip);

        const rightClip = new THREE.Mesh(pantClipGeo, hookMat);
        rightClip.position.set(0.14, -0.185, 0);
        hookGroup.add(rightClip);
      } else {
        const shoulderWire = new THREE.Mesh(shoulderWireGeo, hookMat);
        hookGroup.add(shoulderWire);
      }

      // Pin separated garment top right below the chrome hook collar/waist anchor
      const garmentY = -0.15 - garmentH / 2;

      const frontMesh = new THREE.Mesh(frontPlaneGeo, frontMat);
      frontMesh.position.set(0, garmentY, gap / 2);
      spinGroup.add(frontMesh);

      const backMesh = new THREE.Mesh(backPlaneGeo, backMat);
      backMesh.position.set(0, garmentY, -gap / 2);
      spinGroup.add(backMesh);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.set(0, garmentY + 0.08, 0);
      hitMesh.layers.set(1);
      hitMesh.userData.garmentIndex = idx;
      spinGroup.add(hitMesh);
      hitMeshes.push(hitMesh);

      rigs.push({
        productId: product.id,
        index: idx,
        baseZ,
        root,
        spinGroup,
        frontMat,
        backMat,
        defaultFrontTex: frontTex,
        defaultBackTex: backTex,
        hookMat,
        hookGroup,
        hitMesh,
        curX: wrappedX,
        curY: railY,
        curZ: baseZ,
        curScale: 1,
        curRotY: 0,
        curTiltZ: 0,
        curOpacity: 1,
      });
    });

    let overrideFrontTex: THREE.CanvasTexture | null = null;
    let overrideBackTex: THREE.CanvasTexture | null = null;
    let overrideRigIdx: number | null = null;

    const clearInspectColourOverrides = () => {
      if (overrideRigIdx !== null && rigs[overrideRigIdx]) {
        const prevRig = rigs[overrideRigIdx];
        prevRig.frontMat.map = prevRig.defaultFrontTex;
        prevRig.backMat.map = prevRig.defaultBackTex;
        prevRig.frontMat.needsUpdate = true;
        prevRig.backMat.needsUpdate = true;
      }
      overrideFrontTex?.dispose();
      overrideBackTex?.dispose();
      overrideFrontTex = null;
      overrideBackTex = null;
      overrideRigIdx = null;
    };

    swapInspectColourRef.current = (idx, cid) => {
      if (idx === null || !rigs[idx] || !products[idx]) {
        clearInspectColourOverrides();
        requestRender();
        return;
      }

      const rig = rigs[idx];
      const prod = products[idx];
      const targetCid = cid || prod.defaultColour;
      const defaultImgs = getProductImagesForColour(prod, prod.defaultColour);
      const targetImgs = getProductImagesForColour(prod, targetCid);

      if (
        targetImgs.frontImage === defaultImgs.frontImage &&
        targetImgs.backImage === defaultImgs.backImage
      ) {
        clearInspectColourOverrides();
        requestRender();
        return;
      }

      clearInspectColourOverrides();
      const isBottom = prod.category === 'Trousers' || prod.category === 'Denim';
      const isLongCoat = prod.id.includes('overcoat');
      const colObj = getColourFromList(colours, targetCid);

      overrideFrontTex = createCutoutGarmentTexture(
        targetImgs.frontImage,
        colObj.hex,
        isBottom ? 'bottom' : 'top',
        isLongCoat,
        () => requestRenderRef.current?.()
      );
      overrideFrontTex.anisotropy = maxAnisotropy;

      overrideBackTex = createCutoutGarmentTexture(
        targetImgs.backImage || targetImgs.frontImage,
        colObj.secondaryHex || colObj.hex,
        isBottom ? 'bottom' : 'top',
        isLongCoat,
        () => requestRenderRef.current?.()
      );
      overrideBackTex.anisotropy = maxAnisotropy;

      rig.frontMat.map = overrideFrontTex;
      rig.backMat.map = overrideBackTex;
      rig.frontMat.needsUpdate = true;
      rig.backMat.needsUpdate = true;
      overrideRigIdx = idx;
      requestRender();
    };

    // Interaction:
    // - Overview Mode: infinite wrap-around horizontal drag & wheel glide, hover lifts forward, click inspects!
    // - Inspect Mode: drag smoothly spins 360° showing separated front & back views!
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const mouse = new THREE.Vector2();

    let isPointerDown = false;
    let pointerDragged = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastHoverTime = 0;

    const updateMouse = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      pointerDragged = false;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture?.(e.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - lastX;
      lastX = e.clientX;

      if (isPointerDown) {
        const totalDist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (totalDist > 5) pointerDragged = true;

        if (selectedIndexRef.current !== null) {
          // Inspect mode -> 360° spin around Y
          const deltaAngle = dx * 0.014;
          inspectTargetSpinYRef.current += deltaAngle;
          inspectVelocityYRef.current = deltaAngle * 14;
          requestRender();
        } else {
          // Infinite loop horizontal drag along rail (unbounded!)
          rackTargetScrollXRef.current -= dx * 0.012;
          requestRender();
        }
        return;
      }

      const now = performance.now();
      if (now - lastHoverTime < 40) return;
      lastHoverTime = now;

      updateMouse(e.clientX, e.clientY);
      raycaster.setFromCamera(mouse, camera);

      if (selectedIndexRef.current !== null) {
        const activeHit = rigs[selectedIndexRef.current]?.hitMesh;
        const hits = activeHit ? raycaster.intersectObject(activeHit, false) : [];
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
        return;
      }

      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.garmentIndex as number;
        renderer.domElement.style.cursor = 'pointer';
        if (hoveredIndexRef.current !== idx) {
          setHoveredIndex(idx);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        if (hoveredIndexRef.current !== null) {
          setHoveredIndex(null);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDrag = pointerDragged;
      isPointerDown = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);

      if (!wasDrag) {
        updateMouse(e.clientX, e.clientY);
        raycaster.setFromCamera(mouse, camera);

        if (selectedIndexRef.current !== null) {
          const selIdx = selectedIndexRef.current;
          const activeHit = rigs[selIdx]?.hitMesh;
          const hits = activeHit ? raycaster.intersectObject(activeHit, false) : [];
          if (hits.length > 0) {
            inspectTargetSpinYRef.current += Math.PI;
            requestRender();
          }
        } else {
          const hits = raycaster.intersectObjects(hitMeshes, false);
          if (hits.length > 0) {
            const idx = hits[0].object.userData.garmentIndex as number;
            setHoveredIndex(null);
            setSelectedIndex(idx);
          }
        }
      }
      renderer.domElement.style.cursor = 'grab';
    };

    const onPointerLeave = () => {
      if (!isPointerDown) {
        setHoveredIndex(null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (selectedIndexRef.current === null) {
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
        if (delta !== 0) {
          e.preventDefault();
          rackTargetScrollXRef.current += delta * 0.008;
          requestRender();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 1200;
      const nh = container.clientHeight || 600;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let curBarOpacity = 1;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const stepAndRender = () => {
      if (disposed) return;
      renderDirty = false;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const selIdx = selectedIndexRef.current;
      const hovIdx = hoveredIndexRef.current;
      const isInspect = selIdx !== null;
      let stillMoving = false;

      rackScrollXRef.current = THREE.MathUtils.damp(
        rackScrollXRef.current,
        rackTargetScrollXRef.current,
        8.5,
        dt
      );
      if (Math.abs(rackScrollXRef.current - rackTargetScrollXRef.current) > 0.002) {
        stillMoving = true;
      }

      if (!isPointerDown && isInspect && Math.abs(inspectVelocityYRef.current) > 0.002) {
        inspectTargetSpinYRef.current += inspectVelocityYRef.current * dt;
        inspectVelocityYRef.current *= Math.exp(-5.5 * dt);
        stillMoving = true;
      }
      inspectSpinYRef.current = THREE.MathUtils.damp(
        inspectSpinYRef.current,
        inspectTargetSpinYRef.current,
        11,
        dt
      );
      if (Math.abs(inspectSpinYRef.current - inspectTargetSpinYRef.current) > 0.002) {
        stillMoving = true;
      }

      const targetBarOpacity = isInspect ? 0 : 1;
      curBarOpacity = THREE.MathUtils.damp(curBarOpacity, targetBarOpacity, 9, dt);
      chromeMat.opacity = curBarOpacity;
      barMesh.visible = curBarOpacity > 0.02;
      if (Math.abs(curBarOpacity - targetBarOpacity) > 0.005) stillMoving = true;

      // Compute wrapped X for hovered item first so neighbouring parting is accurate across loop boundary
      const getWrappedX = (idx: number) => {
        const raw = idx * spacing - rackScrollXRef.current;
        return ((raw + loopWidth / 2) % loopWidth + loopWidth) % loopWidth - loopWidth / 2;
      };
      const hovWrappedX = hovIdx !== null ? getWrappedX(hovIdx) : 0;

      // Offset inspected garment to the left open stage center on desktop to leave room for the side purchase UI
      const cw = container.clientWidth || 1200;
      const ch = container.clientHeight || 640;
      const isDesktopInspect = cw >= 1024;
      const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const inspectZ = isDesktopInspect ? 1.55 : 1.95;
      const visibleHalfW = (camera.position.z - inspectZ) * Math.tan(halfFovRad) * (cw / ch);
      const panelWidth = cw >= 1280 ? 480 : 440;
      const inspectOffsetX = isDesktopInspect ? -(panelWidth / cw) * visibleHalfW : 0;

      for (let i = 0; i < rigs.length; i++) {
        const rig = rigs[i];
        const isSelected = selIdx === i;
        const isHovered = !isInspect && hovIdx === i;

        const wrappedX = getWrappedX(i);
        let targetX = wrappedX;
        let targetY = railY;
        let targetZ = rig.baseZ;
        let targetScale = 1;
        let targetRotY = 0;
        let targetTiltZ = 0;
        let targetOpacity = 1;

        if (isInspect) {
          if (isSelected) {
            targetX = inspectOffsetX;
            targetY = 1.52;
            targetZ = inspectZ;
            targetScale = isDesktopInspect ? 1.1 : 1.14;
            targetRotY = inspectSpinYRef.current;
            targetOpacity = 1;
          } else {
            targetZ = -1.6;
            targetScale = 0.85;
            targetOpacity = 0;
          }
        } else if (hovIdx !== null) {
          if (isHovered) {
            targetZ = 0.72;
            targetScale = 1.09;
            targetTiltZ = 0.015;
          } else {
            targetX += wrappedX < hovWrappedX ? -0.14 : 0.14;
            targetOpacity = 0.92;
          }
        }

        // Seamless infinite wrap snap: if an item wrapped around the far edge, snap X immediately off-screen
        if (Math.abs(targetX - rig.curX) > loopWidth * 0.5) {
          rig.curX = targetX;
        } else {
          rig.curX = THREE.MathUtils.damp(rig.curX, targetX, 8.5, dt);
        }

        rig.curY = THREE.MathUtils.damp(rig.curY, targetY, 8.5, dt);
        rig.curZ = THREE.MathUtils.damp(rig.curZ, targetZ, 8.5, dt);
        rig.curScale = THREE.MathUtils.damp(rig.curScale, targetScale, 8.5, dt);
        rig.curRotY =
          isInspect && isSelected
            ? inspectSpinYRef.current
            : THREE.MathUtils.damp(rig.curRotY, targetRotY, 8.5, dt);
        rig.curTiltZ = THREE.MathUtils.damp(rig.curTiltZ, targetTiltZ, 8.5, dt);
        rig.curOpacity = THREE.MathUtils.damp(rig.curOpacity, targetOpacity, 10, dt);

        rig.root.position.set(rig.curX, rig.curY, rig.curZ);
        rig.root.scale.setScalar(rig.curScale);
        rig.spinGroup.rotation.y = rig.curRotY;
        rig.spinGroup.rotation.z = rig.curTiltZ;

        rig.root.visible = rig.curOpacity > 0.02;
        rig.frontMat.opacity = rig.curOpacity;
        rig.backMat.opacity = rig.curOpacity;
        rig.hookMat.opacity = rig.curOpacity * curBarOpacity;
        rig.hookGroup.visible = rig.hookMat.opacity > 0.02;

        if (
          Math.abs(rig.curX - targetX) > 0.002 ||
          Math.abs(rig.curY - targetY) > 0.002 ||
          Math.abs(rig.curZ - targetZ) > 0.002 ||
          Math.abs(rig.curScale - targetScale) > 0.002 ||
          Math.abs(rig.curOpacity - targetOpacity) > 0.005
        ) {
          stillMoving = true;
        }
      }

      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (!disposed && (renderDirty || stillMoving)) {
          requestRender();
        }
      };
      if (isSoftwareGl) afterDraw(done);
      else done();
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(stepAndRender);
    };

    requestRenderRef.current = requestRender;
    requestRender();

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('wheel', onWheel);

      swapInspectColourRef.current = null;
      clearInspectColourOverrides();
      disposables.forEach((d) => d.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [rackSignature, colours]);

  useEffect(() => {
    swapInspectColourRef.current?.(selectedIndex, selectedColour);
  }, [selectedIndex, selectedColour, rackSignature]);

  if (products.length === 0) {
    return (
      <section className="w-full border-b border-[#141518]/12">
        <div
          className="relative w-full h-[300px] sm:h-[340px] flex flex-col items-center justify-center px-6 text-center"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, #eef2f5 0%, #d8e1e8 60%, #c6d2dc 100%)',
          }}
        >
          <div className="absolute top-12 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-[#141518]/25 to-transparent" />
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#141518]/65 font-semibold">
            Giá treo đồ 3D · 0 sản phẩm
          </p>
          <h3 className="halcy-heading text-[24px] sm:text-[28px] text-[#141518] mt-3">
            Giá treo hiện đang trống
          </h3>
          <p className="mt-2 text-[14px] text-[#5e6066] max-w-md">
            Thêm sản phẩm mới trong mục Quản trị SP để treo lên giá 3D với mặt trước và mặt sau tự động tách nền.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'admin' })}
            className="mt-5 px-5 py-2.5 bg-[#141518] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#6b2230] transition-colors cursor-pointer"
          >
            Vào Quản trị SP để thêm sản phẩm
          </button>
        </div>
      </section>
    );
  }

  const inspectProduct = selectedIndex !== null ? products[selectedIndex] : null;
  const activeColObj = inspectProduct
    ? getColourFromList(colours, selectedColour)
    : null;

  const slideRack = (direction: -1 | 1) => {
    const spacing = 1.08;
    rackTargetScrollXRef.current += direction * spacing * 2;
    requestRenderRef.current?.();
  };

  const flipInspectBackFront = () => {
    inspectTargetSpinYRef.current += Math.PI;
    requestRenderRef.current?.();
  };

  const handleQuickAdd = () => {
    if (!inspectProduct) return;
    onAddItemsToBag([
      {
        productId: inspectProduct.id,
        colourId: selectedColour,
        size: selectedSize,
        quantity: 1,
      },
    ]);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const renderPurchasePanel = (prod: HalcyProduct, colObj: HalcyColour) => {
    const activeImgs = getProductImagesForColour(prod, selectedColour);
    const activeFront = activeImgs.frontImage;
    const activeBack = activeImgs.backImage;
    const extraImgs = activeImgs.extraImages;
    const hasBack = Boolean(activeBack && activeBack !== activeFront);
    return (
      <div className="space-y-5 text-left">
        <div>
          <div className="flex items-start justify-between gap-4">
            <h3 className="halcy-heading text-[26px] sm:text-[32px] text-[#141518] leading-tight">
              {prod.name}
            </h3>
            <span className="text-[18px] sm:text-[20px] font-normal tabular-nums text-[#141518] shrink-0 pt-1">
              {formatVnd(prod.price)}
            </span>
          </div>
          <p className="mt-2.5 text-[14px] sm:text-[15px] text-[#5e6066] leading-relaxed">
            {prod.shortDescription}
          </p>
          <p className="mt-2.5 text-[13px] text-[#141518]">{prod.fabricBadge}</p>
        </div>

        {(activeFront || hasBack || extraImgs.length > 0) && (
          <div className="pt-4 border-t border-[#141518]/12 space-y-2.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#141518]">
                Hình ảnh sản phẩm ({(activeFront ? 1 : 0) + (hasBack ? 1 : 0) + extraImgs.length})
              </span>
              {activeExtraImage && (
                <button
                  type="button"
                  onClick={() => setActiveExtraImage(null)}
                  className="text-[#6b2230] hover:underline underline-offset-4 font-medium cursor-pointer"
                >
                  Quay lại 3D
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {activeFront && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveExtraImage(null);
                    inspectTargetSpinYRef.current = 0;
                    requestRenderRef.current?.();
                  }}
                  title="Mặt trước (3D)"
                  className={`w-12 h-16 rounded-[3px] bg-[#eceae6] overflow-hidden border transition-all cursor-pointer ${
                    activeExtraImage === null
                      ? 'border-[#141518] ring-1 ring-[#141518]'
                      : 'border-[#141518]/15 hover:border-[#141518]/50'
                  }`}
                >
                  <img src={activeFront} alt="Mặt trước" className="w-full h-full object-contain p-0.5" />
                </button>
              )}
              {hasBack && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveExtraImage(null);
                    inspectTargetSpinYRef.current = Math.PI;
                    requestRenderRef.current?.();
                  }}
                  title="Mặt sau (3D)"
                  className="w-12 h-16 rounded-[3px] bg-[#eceae6] overflow-hidden border border-[#141518]/15 hover:border-[#141518]/50 transition-all cursor-pointer"
                >
                  <img src={activeBack} alt="Mặt sau" className="w-full h-full object-contain p-0.5" />
                </button>
              )}
              {extraImgs.map((imgUrl, idx) => (
                <button
                  key={`panel-extra-${idx}`}
                  type="button"
                  onClick={() => setActiveExtraImage(imgUrl)}
                  title={`Ảnh khác ${idx + 1}`}
                  className={`w-12 h-16 rounded-[3px] bg-[#eceae6] overflow-hidden border transition-all cursor-pointer ${
                    activeExtraImage === imgUrl
                      ? 'border-[#6b2230] ring-1 ring-[#6b2230]'
                      : 'border-[#141518]/15 hover:border-[#141518]/50'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${prod.name} ảnh ${idx + 1}`}
                    className="w-full h-full object-contain p-0.5"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-[#141518]/12">
          <div className="flex items-center justify-between text-[13px] mb-2.5">
            <span className="font-medium text-[#141518]">Màu sắc: {colObj.name}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {prod.colours.map((cid) => {
              const c = getColourFromList(colours, cid);
              const active = cid === selectedColour;
              const varImgs = getProductImagesForColour(prod, cid);
              const hasVarPhoto =
                Boolean(prod.colourImages?.[cid]?.frontImage?.trim()) ||
                (cid === prod.defaultColour && Boolean(prod.frontImage));

              if (hasVarPhoto && varImgs.frontImage) {
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      setSelectedColour(cid);
                      setActiveExtraImage(null);
                    }}
                    title={c.name}
                    aria-label={c.name}
                    className={`relative w-11 h-14 rounded-[3px] bg-[#eceae6] overflow-hidden border transition-all cursor-pointer ${
                      active
                        ? 'border-[#141518] ring-2 ring-[#141518] ring-offset-1 ring-offset-[#f6f5f2]'
                        : 'border-[#141518]/18 hover:border-[#141518]/60'
                    }`}
                  >
                    <img
                      src={varImgs.frontImage}
                      alt={c.name}
                      className="w-full h-full object-contain p-0.5"
                    />
                    <span
                      className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white shadow-sm"
                      style={{ backgroundColor: c.hex }}
                    />
                  </button>
                );
              }

              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    setSelectedColour(cid);
                    setActiveExtraImage(null);
                  }}
                  title={c.name}
                  aria-label={c.name}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                    active
                      ? 'ring-2 ring-[#141518] ring-offset-2 ring-offset-[#f6f5f2] scale-105'
                      : 'hover:scale-110'
                  } ${cid === 'chalk' || cid === 'ecru' ? 'border border-[#141518]/20' : ''}`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#141518]/12">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[13px] font-medium text-[#141518]">
              Kích cỡ: {selectedSize}
            </span>
            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="inline-flex items-center gap-1.5 text-[13px] text-[#5e6066] hover:text-[#141518] underline underline-offset-4 cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5" />
              Hướng dẫn chọn size
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {prod.sizes.map((sz) => {
              const active = sz === selectedSize;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`py-2.5 text-[13px] font-medium border rounded-[4px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#141518] text-[#f6f5f2] border-[#141518]'
                      : 'bg-[#f6f5f2] text-[#141518] border-[#141518]/18 hover:border-[#141518]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] text-[#5e6066]">{prod.modelNote}</p>
        </div>

        <div>
          <button
            type="button"
            onClick={handleQuickAdd}
            className="w-full py-3.5 bg-[#141518] text-[#f6f5f2] text-[15px] font-semibold rounded-[4px] hover:bg-[#6b2230] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {addedFeedback ? (
              <>
                <Check className="w-4 h-4" /> Đã thêm vào giỏ hàng
              </>
            ) : (
              <>Thêm vào giỏ hàng · {formatVnd(prod.price)}</>
            )}
          </button>
        </div>

        <div className="pt-3 border-t border-[#141518]/12">
          <div className="flex items-center gap-6 border-b border-[#141518]/12">
            {(
              [
                ['details', 'Chi tiết'],
                ['fabric', 'Chất liệu & Bảo quản'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`pb-2.5 text-[13px] font-medium border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                  activeTab === key
                    ? 'border-[#6b2230] text-[#141518]'
                    : 'border-transparent text-[#5e6066] hover:text-[#141518]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pt-4 text-[13.5px] text-[#5e6066] leading-relaxed">
            {activeTab === 'details' && (
              <ul className="space-y-1.5">
                {prod.details.map((d, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[#141518]">
                    <span className="text-[#6b2230]">•</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            )}

            {activeTab === 'fabric' && (
              <div className="space-y-2.5">
                <p>
                  <strong className="text-[#141518] font-medium">Trọng lượng:</strong>{' '}
                  {prod.weightOrGauge}
                </p>
                <p>
                  <strong className="text-[#141518] font-medium">Thành phần:</strong>{' '}
                  {prod.composition}
                </p>
                <p>
                  <strong className="text-[#141518] font-medium">Bảo quản:</strong> {prod.care}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between text-[12px] text-[#5e6066]">
          <span>{getCategoryLabel(categories, prod.category)}</span>
          <button
            type="button"
            onClick={() =>
              onNavigate({
                name: 'product',
                productId: prod.id,
                colourId: selectedColour,
              })
            }
            className="text-[#141518] hover:text-[#6b2230] underline underline-offset-4 font-medium cursor-pointer"
          >
            Xem trang đầy đủ
          </button>
        </div>
      </div>
    );
  };

  return (
    <section className="w-full border-b border-[#141518]/12">
      <div
        className={`relative w-full overflow-hidden select-none transition-[height] duration-300 ${
          inspectProduct
            ? 'h-[430px] sm:h-[510px] lg:h-[680px]'
            : 'h-[460px] sm:h-[560px] lg:h-[600px]'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, #eef2f5 0%, #d8e1e8 60%, #c6d2dc 100%)',
        }}
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Selected Extra Photo Viewer inside Inspect Stage */}
        {inspectProduct && activeExtraImage && (
          <div
            className={`absolute inset-0 flex items-center justify-center p-10 sm:p-16 ${
              inspectProduct ? 'lg:right-[470px] xl:right-[510px]' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle at 50% 42%, #eef2f5 0%, #d8e1e8 60%, #c6d2dc 100%)',
            }}
          >
            <img
              src={activeExtraImage}
              alt={inspectProduct.name}
              className="max-w-full max-h-full object-contain rounded-[4px]"
            />
          </div>
        )}

        {/* Overlay stage scoped to open 3D garment area (shifts left of purchase panel on desktop Inspect mode) */}
        <div
          className={`pointer-events-none absolute inset-0 ${
            inspectProduct ? 'lg:right-[470px] xl:right-[510px]' : ''
          }`}
        >
          {/* Top-Left Title / Back-to-Rack Control styled cleanly to match The Mantis editorial palette */}
          <div className="absolute top-4 left-4 sm:top-6 sm:left-8 flex items-center gap-3">
            {inspectProduct && (
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                title="Quay lại toàn bộ giá treo (Esc)"
                aria-label="Quay lại giá treo đồ"
                className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] bg-[#f6f5f2] border border-[#141518]/15 text-[#141518] text-[12px] font-medium hover:border-[#6b2230] hover:text-[#6b2230] shadow-sm transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại giá treo</span>
                <span className="text-[#5e6066] tabular-nums pl-1 border-l border-[#141518]/15">
                  {selectedIndex! + 1} / {products.length}
                </span>
              </button>
            )}
          </div>

          {/* Left & Right Circular Navigation Arrows */}
          <button
            type="button"
            onClick={() => {
              if (selectedIndex !== null) {
                setSelectedIndex((prev) =>
                  prev === null ? 0 : (prev - 1 + products.length) % products.length
                );
              } else {
                slideRack(-1);
              }
            }}
            aria-label="Sản phẩm trước"
            className="pointer-events-auto absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#141518]/25 bg-[#f6f5f2] hover:bg-[#141518] hover:text-[#f6f5f2] text-[#141518] flex items-center justify-center transition-colors shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedIndex !== null) {
                setSelectedIndex((prev) =>
                  prev === null ? 0 : (prev + 1) % products.length
                );
              } else {
                slideRack(1);
              }
            }}
            aria-label="Sản phẩm tiếp theo"
            className="pointer-events-auto absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#141518]/25 bg-[#f6f5f2] hover:bg-[#141518] hover:text-[#f6f5f2] text-[#141518] flex items-center justify-center transition-colors shadow-sm cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Centered Bottom 360° Flip / View Mode Controls (Inspect Mode only) */}
          {inspectProduct && (
            <div className="absolute bottom-5 inset-x-0 flex flex-col items-center justify-center px-4 text-center">
              <div className="pointer-events-auto inline-flex items-center gap-2.5">
                {activeExtraImage ? (
                  <button
                    type="button"
                    onClick={() => setActiveExtraImage(null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#f6f5f2] border border-[#141518]/18 text-[#141518] text-[12px] font-medium hover:bg-[#141518] hover:text-[#f6f5f2] transition-colors shadow-sm cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Quay lại mô hình 3D</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={flipInspectBackFront}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#f6f5f2] border border-[#141518]/18 text-[#141518] text-[12px] font-medium hover:bg-[#141518] hover:text-[#f6f5f2] transition-colors shadow-sm cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Lật mặt trước / sau</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Side Purchase UI (Inspect Mode) — solid surface, zero backdrop-blur */}
        {inspectProduct && activeColObj && (
          <div className="hidden lg:block absolute top-4 bottom-4 right-5 w-[440px] xl:w-[480px] bg-[#f6f5f2] border border-[#141518]/15 rounded-[4px] shadow-xl overflow-y-auto p-6">
            {renderPurchasePanel(inspectProduct, activeColObj)}
          </div>
        )}
      </div>

      {/* Mobile / Tablet Purchase UI stacked cleanly below the 3D stage */}
      {inspectProduct && activeColObj && (
        <div className="lg:hidden bg-[#f6f5f2] border-t border-[#141518]/12 px-4 sm:px-8 py-6">
          <div className="max-w-xl mx-auto">
            {renderPurchasePanel(inspectProduct, activeColObj)}
          </div>
        </div>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && inspectProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn chọn size"
          className="fixed inset-0 z-50 bg-[#141518]/50 flex items-center justify-center p-4"
        >
          <div className="bg-[#f6f5f2] max-w-xl w-full p-6 sm:p-8 border border-[#141518]/15 rounded-[4px]">
            <div className="flex items-center justify-between pb-4 border-b border-[#141518]/12">
              <h3 className="text-[20px] font-medium text-[#141518]">
                Bảng hướng dẫn kích thước · {inspectProduct.name}
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Đóng bảng size"
                className="p-1 text-[#5e6066] hover:text-[#141518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-4 text-[13px] text-[#5e6066] leading-relaxed">
              Số đo trải phẳng trên mặt bàn tính bằng cm (vòng ngực nhân đôi). Đồ len có phom suông thoải mái; nếu ở giữa hai size, hãy giữ size thường mặc cho đồ len và tăng lên một size cho áo sơ mi.
            </p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[#141518]/15 text-[#5e6066]">
                    <th className="py-2 pr-4 font-medium">Size</th>
                    <th className="py-2 pr-4 font-medium">Ngực / Eo</th>
                    <th className="py-2 pr-4 font-medium">Chiều dài</th>
                    <th className="py-2 font-medium">Tay áo / Sườn trong</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141518]/10 text-[#141518]">
                  {inspectProduct.sizes.map((sz, i) => (
                    <tr key={sz}>
                      <td className="py-2.5 pr-4 font-medium">{sz}</td>
                      <td className="py-2.5 pr-4">{96 + i * 6} cm</td>
                      <td className="py-2.5 pr-4">{64 + i * 2} cm</td>
                      <td className="py-2.5">{61 + i * 1.5} cm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="px-5 py-2.5 bg-[#141518] text-[#f6f5f2] text-[13px] font-medium rounded-[4px]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

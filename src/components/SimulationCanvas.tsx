import { useEffect, useMemo, useRef, useState } from 'react';
import type { VectorId } from '../data/challenges';
import type { SkinConfig } from '../data/skins';
import type { PhysicsParams, SimulationState } from '../physics/engine';
import { VehicleArt } from './VehicleArt';

interface SimulationCanvasProps {
  skin: SkinConfig;
  params: PhysicsParams;
  state: SimulationState;
  showVectors: boolean;
  fbdIsolation: boolean;
  showThirdLaw: boolean;
  highlightVectors: VectorId[];
  isRunning: boolean;
  isDark?: boolean;
  lockedForPrediction?: boolean;
  onDragForce?: (newForce: number) => void;
}

const SURFACE_RATIO = 0.72;
const PX_PER_METER = 48;

export function SimulationCanvas({
  skin,
  params,
  state,
  showVectors,
  fbdIsolation,
  showThirdLaw,
  highlightVectors,
  isRunning,
  isDark = false,
  lockedForPrediction = false,
  onDragForce,
}: SimulationCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 780, height: 390 });
  const [isDragging, setIsDragging] = useState(false);
  const [isHandleHovered, setIsHandleHovered] = useState(false);
  const dragStartRef = useRef<{ x: number; startForce: number } | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isCompact = size.width < 560;
  const bodyW = Math.round((isCompact ? 80 : 108) + (params.mass - 5) * (isCompact ? 0.35 : 0.55));
  const bodyH = Math.round(
    skin.id === 'lunar_rover'
      ? (isCompact ? 50 : 60) + (params.mass - 5) * 0.2
      : skin.id === 'ice_sled'
        ? (isCompact ? 42 : 50) + (params.mass - 5) * 0.2
        : (isCompact ? 56 : 70) + (params.mass - 5) * 0.35,
  );
  const groundY = Math.round(size.height * SURFACE_RATIO);
  const centerX = Math.round(size.width * 0.49);
  const wheelClearance = skin.id === 'lunar_rover' ? 14 : skin.id === 'ice_sled' ? 10 : 0;
  const centerY = Math.round(groundY - wheelClearance - bodyH / 2);

  // Subtle stiction strain tremble when pushing below breakaway
  const strainRatio =
    state.regime === 'static' && state.staticMaxFriction > 0.5
      ? Math.min(1, Math.abs(params.appliedForce) / state.staticMaxFriction)
      : 0;
  const strainShiftX =
    strainRatio > 0.15
      ? Math.sign(params.appliedForce) * (strainRatio * 1.6) +
        (isRunning ? Math.sin(state.time * 48) * strainRatio * 0.65 : 0)
      : 0;
  const drawCenterX = centerX + strainShiftX;

  // Vehicle exterior bounding box (accounts for mast/solar wing/runners)
  const mastHeadroom = skin.id === 'lunar_rover' ? 34 : skin.id === 'ice_sled' ? 6 : 4;
  const boxLeft = drawCenterX - bodyW / 2 - (skin.id === 'ice_sled' ? 12 : 4);
  const boxRight = drawCenterX + bodyW / 2 + (skin.id === 'ice_sled' ? 20 : 4);
  const boxTop = groundY - wheelClearance - bodyH - mastHeadroom;

  // Paint Lush Atmospheric HiDPI Canvas Backdrop & Terrain
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = size.width;
    const h = size.height;
    const scrollPx = state.position * PX_PER_METER;
    const bgAlpha = fbdIsolation ? 0.1 : 1;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = fbdIsolation
      ? isDark
        ? '#0F172A'
        : '#FAF9F6'
      : isDark
        ? '#0B1120'
        : '#F4F3EE';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalAlpha = bgAlpha;

    if (skin.id === 'lunar_rover') {
      // Deep space twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#0B1221');
      sky.addColorStop(0.58, '#172338');
      sky.addColorStop(1, '#2D3C56');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, groundY);

      // Subtle starfield
      for (let i = 0; i < 54; i += 1) {
        const sx = (i * 113.7 + 19) % w;
        const sy = (i * 47.3 + 9) % (groundY * 0.72);
        const r = i % 11 === 0 ? 1.5 : i % 4 === 0 ? 1.05 : 0.7;
        ctx.fillStyle = `rgba(248, 250, 252, ${0.3 + (i % 6) * 0.11})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crescent Earthrise with atmospheric halo
      const earthX = w * 0.16;
      const earthY = groundY * 0.36;
      const earthR = isCompact ? 18 : 26;
      const halo = ctx.createRadialGradient(earthX, earthY, earthR * 0.65, earthX, earthY, earthR * 2.4);
      halo.addColorStop(0, 'rgba(96, 165, 250, 0.36)');
      halo.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
      ctx.clip();
      const eg = ctx.createLinearGradient(earthX - earthR, earthY - earthR, earthX + earthR, earthY + earthR);
      eg.addColorStop(0, '#93C5FD');
      eg.addColorStop(0.42, '#2563EB');
      eg.addColorStop(1, '#0F172A');
      ctx.fillStyle = eg;
      ctx.fillRect(earthX - earthR, earthY - earthR, earthR * 2, earthR * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(earthX - 6, earthY - 7, 12, 3.2, -0.32, 0, Math.PI * 2);
      ctx.ellipse(earthX + 5, earthY + 6, 9, 2.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(11, 18, 33, 0.78)';
      ctx.beginPath();
      ctx.arc(earthX + earthR * 0.56, earthY + earthR * 0.22, earthR * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Organic layered lunar mountain ridges (parallax)
      const drawRidge = (offset: number, color: string, amps: number[]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        const span = 180;
        const shift = -((scrollPx * offset) % (span * amps.length));
        for (let x = shift - span * amps.length; x < w + span * 2; x += span) {
          const idx = Math.abs(Math.round((x - shift) / span)) % amps.length;
          const h1 = amps[idx];
          const h2 = amps[(idx + 1) % amps.length];
          ctx.bezierCurveTo(x + span * 0.3, groundY - h1, x + span * 0.68, groundY - h2 * 0.85, x + span, groundY - h2 * 0.45);
        }
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();
      };
      drawRidge(0.07, '#3D4D66', [44, 62, 36, 52, 28]);
      drawRidge(0.15, '#59677E', [24, 34, 18, 28, 20]);
    } else if (skin.id === 'ice_sled') {
      // Soft atmospheric alpine dawn sky (or twilight arctic sky in dark mode)
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      if (isDark) {
        sky.addColorStop(0, '#0F172A');
        sky.addColorStop(0.55, '#1B3456');
        sky.addColorStop(1, '#294A73');
      } else {
        sky.addColorStop(0, '#A6D8FA');
        sky.addColorStop(0.55, '#DCF1FE');
        sky.addColorStop(1, '#F8FAFC');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, groundY);

      // Gentle low winter sun bloom (or silver arctic moon in dark mode)
      const sunX = w * 0.8;
      const sunY = groundY * 0.32;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
      if (isDark) {
        sunGlow.addColorStop(0, 'rgba(226, 232, 240, 0.82)');
        sunGlow.addColorStop(0.32, 'rgba(148, 163, 184, 0.24)');
        sunGlow.addColorStop(1, 'rgba(148, 163, 184, 0)');
      } else {
        sunGlow.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        sunGlow.addColorStop(0.32, 'rgba(224, 242, 254, 0.55)');
        sunGlow.addColorStop(1, 'rgba(224, 242, 254, 0)');
      }
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
      ctx.fill();

      // Soft cirrus cloud wisps
      const cloudOff = -((scrollPx * 0.03) % (w + 260));
      ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(255, 255, 255, 0.52)';
      for (let i = 0; i < 4; i += 1) {
        const cx = ((cloudOff + i * 280) % (w + 260) + (w + 260)) % (w + 260) - 100;
        const cy = 54 + (i % 2) * 32;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 58, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 26, cy - 5, 34, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Organic layered alpine mountain ranges (NO repeating identical triangles!)
      const drawRange = (factor: number, fill: string, snowFill: string | null, pts: number[]) => {
        const span = 150;
        const cycle = span * pts.length;
        const shift = -((scrollPx * factor) % cycle);

        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        for (let x = shift - cycle; x < w + cycle; x += span) {
          const i = ((Math.round((x - shift) / span) % pts.length) + pts.length) % pts.length;
          const p0 = pts[i];
          const p1 = pts[(i + 1) % pts.length];
          ctx.quadraticCurveTo(x + span * 0.42, groundY - p0, x + span * 0.72, groundY - (p0 + p1) * 0.38);
          ctx.quadraticCurveTo(x + span * 0.9, groundY - p1 * 0.6, x + span, groundY - p1 * 0.46);
        }
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();

        // Subtle sunlit snow ridge highlights on tallest peaks
        if (snowFill) {
          ctx.fillStyle = snowFill;
          for (let x = shift - cycle; x < w + cycle; x += span) {
            const i = ((Math.round((x - shift) / span) % pts.length) + pts.length) % pts.length;
            const p0 = pts[i];
            if (p0 < 78) continue;
            ctx.beginPath();
            ctx.moveTo(x + span * 0.42, groundY - p0 * 0.88);
            ctx.quadraticCurveTo(x + span * 0.56, groundY - p0 * 0.66, x + span * 0.68, groundY - p0 * 0.42);
            ctx.quadraticCurveTo(x + span * 0.52, groundY - p0 * 0.54, x + span * 0.38, groundY - p0 * 0.44);
            ctx.closePath();
            ctx.fill();
          }
        }
      };

      drawRange(0.05, isDark ? '#223C5E' : '#B2CCE0', null, [92, 68, 118, 76, 102, 58]);
      drawRange(0.11, isDark ? '#1A3150' : '#94B6D0', null, [56, 84, 48, 72, 42]);
      drawRange(0.18, isDark ? 'rgba(30, 58, 95, 0.65)' : 'rgba(126, 177, 210, 0.5)', null, [30, 42, 22, 36, 26]);
    } else {
      // Architectural Warehouse Bay (sunlit in light mode, moody evening studio in dark mode)
      const wall = ctx.createLinearGradient(0, 0, 0, groundY);
      if (isDark) {
        wall.addColorStop(0, '#161F30');
        wall.addColorStop(0.65, '#1E293B');
        wall.addColorStop(1, '#263348');
      } else {
        wall.addColorStop(0, '#E8E4DC');
        wall.addColorStop(0.65, '#F2EFE8');
        wall.addColorStop(1, '#FAF9F5');
      }
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, groundY);

      // Soft angled skylight shafts
      const beamSpacing = 270;
      const bOff = -((scrollPx * 0.14) % beamSpacing);
      for (let x = bOff - beamSpacing; x < w + beamSpacing; x += beamSpacing) {
        const beam = ctx.createLinearGradient(x + 30, 0, x + 90, groundY);
        if (isDark) {
          beam.addColorStop(0, 'rgba(148, 163, 184, 0.08)');
          beam.addColorStop(1, 'rgba(148, 163, 184, 0)');
        } else {
          beam.addColorStop(0, 'rgba(255, 252, 240, 0.65)');
          beam.addColorStop(1, 'rgba(255, 252, 240, 0)');
        }
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x + 42, 0);
        ctx.lineTo(x + 148, 0);
        ctx.lineTo(x + 210, groundY);
        ctx.lineTo(x + 82, groundY);
        ctx.closePath();
        ctx.fill();

        // Steel structural column
        ctx.fillStyle = isDark ? '#0F172A' : '#DCD7CB';
        ctx.fillRect(x, 0, 14, groundY);
        ctx.fillStyle = isDark ? '#334155' : '#C9C3B5';
        ctx.fillRect(x + 14, 0, 3, groundY);
      }
      // Subtle wainscoting rail
      ctx.fillStyle = isDark ? '#1A2438' : '#E4DFD4';
      ctx.fillRect(0, groundY - 40, w, 40);
      ctx.fillStyle = isDark ? '#334155' : '#D0C9BC';
      ctx.fillRect(0, groundY - 42, w, 2);
    }
    ctx.restore();

    // Very subtle drafting grid on background (keeps studio precision without noise)
    ctx.save();
    ctx.strokeStyle = fbdIsolation
      ? isDark
        ? '#1E293B'
        : '#E5E2D9'
      : isDark || skin.id === 'lunar_rover'
        ? 'rgba(255,255,255,0.04)'
        : 'rgba(17,24,39,0.03)';
    ctx.lineWidth = 1;
    const gridStep = 40;
    const gridOff = -((scrollPx * 0.4) % gridStep);
    for (let x = gridOff; x < w; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, groundY);
      ctx.stroke();
    }
    for (let y = groundY; y > 0; y -= gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // Surface Slab
    ctx.save();
    ctx.globalAlpha = fbdIsolation ? 0.18 : 1;
    if (skin.id === 'warehouse_crate') {
      const slab = ctx.createLinearGradient(0, groundY, 0, h);
      if (isDark) {
        slab.addColorStop(0, '#1B2434');
        slab.addColorStop(1, '#131B28');
      } else {
        slab.addColorStop(0, '#D4CFC4');
        slab.addColorStop(0.2, '#C7C1B5');
        slab.addColorStop(1, '#B4AEA1');
      }
      ctx.fillStyle = slab;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = isDark ? '#475569' : '#686259';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      const tile = 82;
      const off = -(scrollPx % tile);
      for (let x = off - tile; x < w + tile; x += tile) {
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(87, 83, 78, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x - 16, h);
        ctx.stroke();
      }
    } else if (skin.id === 'lunar_rover') {
      const reg = ctx.createLinearGradient(0, groundY, 0, h);
      reg.addColorStop(0, '#BCC2CC');
      reg.addColorStop(0.32, '#99A2B2');
      reg.addColorStop(1, '#798294');
      ctx.fillStyle = reg;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      const craterStep = 132;
      const off = -(scrollPx % craterStep);
      for (let x = off - craterStep; x < w + craterStep; x += craterStep) {
        ctx.fillStyle = 'rgba(51, 65, 85, 0.3)';
        ctx.beginPath();
        ctx.ellipse(x + 42, groundY + 26, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x + 42, groundY + 27.5, 20, 6, 0, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(x + 98, groundY + 18, 2.5, 0, Math.PI * 2);
        ctx.arc(x + 112, groundY + 38, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Translucent multi-layered glacier ice
      const ice = ctx.createLinearGradient(0, groundY, 0, h);
      if (isDark) {
        ice.addColorStop(0, '#1E3A5F');
        ice.addColorStop(1, '#142942');
      } else {
        ice.addColorStop(0, '#E8F6FE');
        ice.addColorStop(0.2, '#C2E8FC');
        ice.addColorStop(0.68, '#85D4F8');
        ice.addColorStop(1, '#4BBCEB');
      }
      ctx.fillStyle = ice;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = isDark ? '#7DD3FC' : '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      // Subtle diagonal specular light sheen across ice
      const sheenStep = 140;
      const off = -(scrollPx % sheenStep);
      ctx.fillStyle = isDark ? 'rgba(186, 230, 253, 0.08)' : 'rgba(255, 255, 255, 0.26)';
      for (let x = off - sheenStep; x < w + sheenStep; x += sheenStep) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x + 30, groundY);
        ctx.lineTo(x + 68, h);
        ctx.lineTo(x + 38, h);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Clean Distance Ticks (shifted slightly lower inside slab so Weight arrow never collides!)
    ctx.save();
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const metersHalf = Math.ceil(w / PX_PER_METER / 2) + 2;
    const baseMeter = Math.floor(state.position);
    for (let m = baseMeter - metersHalf; m <= baseMeter + metersHalf; m += 1) {
      if (m % 2 !== 0) continue;
      const x = centerX + (m - state.position) * PX_PER_METER;
      if (x < -20 || x > w + 20) continue;
      ctx.strokeStyle = fbdIsolation
        ? isDark
          ? '#64748B'
          : '#BDB8AC'
        : isDark
          ? 'rgba(203, 213, 225, 0.45)'
          : 'rgba(30, 41, 59, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.lineTo(x, groundY + 6);
      ctx.stroke();
      ctx.fillStyle = fbdIsolation
        ? isDark
          ? '#94A3B8'
          : '#6B7280'
        : isDark
          ? skin.id === 'ice_sled'
            ? '#CBD5E1'
            : '#94A3B8'
          : 'rgba(15, 23, 42, 0.72)';
      ctx.fillText(`${m} m`, x, groundY + 17);
    }
    ctx.restore();

    // Speed lines when moving swiftly
    if (!fbdIsolation && Math.abs(state.velocity) > 2.0) {
      const dir = Math.sign(state.velocity);
      ctx.save();
      ctx.strokeStyle =
        skin.id === 'lunar_rover'
          ? 'rgba(226, 232, 240, 0.34)'
          : skin.id === 'ice_sled'
            ? 'rgba(255, 255, 255, 0.76)'
            : 'rgba(100, 116, 139, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i += 1) {
        const y = centerY - bodyH * 0.55 + i * (bodyH * 0.28);
        const phase = (state.time * 3.8 + i * 0.33) % 1;
        const x1 = drawCenterX - dir * (bodyW * 0.65 + phase * 115);
        ctx.globalAlpha = (1 - phase) * Math.min(0.85, Math.abs(state.velocity) / 6.5);
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x1 - dir * 34, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Contact dust / lunar regolith / ice spray particles
    if (!fbdIsolation && Math.abs(state.velocity) > 0.14) {
      const dir = Math.sign(state.velocity);
      const count = Math.min(9, Math.round(Math.abs(state.velocity) * 1.4 + 2));
      ctx.save();
      for (let i = 0; i < count; i += 1) {
        const phase = (state.time * 7.2 + i * 0.31) % 1;
        const px = drawCenterX - dir * (bodyW * 0.45 + phase * 48);
        const py = groundY - 2 - phase * (skin.id === 'lunar_rover' ? 22 : 12);
        ctx.globalAlpha = (1 - phase) * 0.7;
        ctx.fillStyle = skin.id === 'ice_sled' ? '#FFFFFF' : skin.id === 'lunar_rover' ? '#CBD5E1' : '#A8A29E';
        ctx.beginPath();
        ctx.arc(px, py, 1.8 + (1 - phase) * 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }, [size, skin, params, state.position, state.velocity, state.time, fbdIsolation, isDark, isCompact, bodyW, bodyH, groundY, centerX, drawCenterX, centerY]);

  // Direct Manipulation Drag-to-Push Handlers
  const handlePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    if (lockedForPrediction || !onDragForce) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, startForce: params.appliedForce };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!isDragging || !dragStartRef.current || !onDragForce) return;
    const dx = e.clientX - dragStartRef.current.x;
    const sensitivity = isCompact ? 1.85 : 1.45;
    const raw = dragStartRef.current.startForce + dx * sensitivity;
    const snapped = Math.round(Math.max(-250, Math.min(250, raw)) / 5) * 5;
    onDragForce(snapped);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Proportional vector lengths calibrated for exterior zero-overlap layout
  const vectorLayout = useMemo(() => {
    const availRight = Math.max(82, size.width - boxRight - 96);
    const availLeft = Math.max(82, boxLeft - 96);
    const availUp = Math.max(46, boxTop - 78);
    const availDown = Math.max(38, size.height - groundY - 46);

    const maxHorizPx = Math.min(165, Math.min(availRight, availLeft));
    const maxVertUp = Math.min(82, availUp);
    const maxVertDown = Math.min(68, availDown);

    const hDenom = Math.max(Math.abs(params.appliedForce), Math.abs(state.frictionForce), Math.abs(state.netForce), 80);
    const vDenom = Math.max(state.normalForce, state.weightForce, 80);
    const pxPerNewton = Math.min(maxHorizPx / hDenom, maxVertUp / vDenom, maxVertDown / vDenom, 1.15);

    const minVisible = 20;
    const len = (mag: number) => (Math.abs(mag) < 0.2 ? 0 : Math.max(minVisible, Math.abs(mag) * pxPerNewton));

    return {
      newtonsPerPx: 1 / pxPerNewton,
      fAppLen: len(params.appliedForce),
      fAppDir: params.appliedForce >= 0 ? 1 : -1,
      fFricLen: len(state.frictionForce),
      fFricDir: state.frictionForce >= 0 ? 1 : -1,
      normalLen: len(state.normalForce),
      weightLen: len(state.weightForce),
      netLen: len(state.netForce),
      netDir: state.netForce >= 0 ? 1 : -1,
    };
  }, [params.appliedForce, state.frictionForce, state.normalForce, state.weightForce, state.netForce, size.width, size.height, boxLeft, boxRight, boxTop, groundY]);

  const isHighlighted = (id: VectorId) => highlightVectors.includes(id);

  // Adaptive dark/light vector palette for crisp contrast against both themes
  const vc = {
    applied: isDark ? '#60A5FA' : '#1D4ED8',
    friction: isDark ? '#F87171' : '#DC2626',
    normal: isDark ? '#34D399' : '#047857',
    weight: isDark ? '#FBBF24' : '#B45309',
    net: isDark ? '#818CF8' : '#4338CA',
    react: isDark ? '#E2E8F0' : '#1E293B',
  };
  const pillFill = isDark ? '#0F172A' : '#FFFFFF';
  const pillOpacity = isDark ? 0.93 : 0.97;

  const renderPill = (
    x: number,
    y: number,
    text: string,
    color: string,
    anchor: 'start' | 'middle' | 'end' = 'middle',
  ) => {
    const estW = text.length * 6.6 + 14;
    let rx = x - estW / 2;
    if (anchor === 'start') rx = x;
    if (anchor === 'end') rx = x - estW;
    rx = Math.max(8, Math.min(size.width - estW - 8, rx));
    const ry = Math.max(isCompact ? 48 : 38, Math.min(size.height - 32, y - 10));
    return (
      <g>
        <rect
          x={rx}
          y={ry}
          width={estW}
          height={20}
          rx={5}
          fill={pillFill}
          fillOpacity={pillOpacity}
          stroke={color}
          strokeWidth={1.2}
          filter="url(#pill-shadow)"
        />
        <text
          x={rx + estW / 2}
          y={ry + 10.6}
          fill={color}
          fontSize="10.6"
          fontWeight="600"
          fontFamily='"JetBrains Mono", monospace'
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {text}
        </text>
      </g>
    );
  };

  const renderArrow = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    markerId: string,
    opts?: { dashed?: boolean; width?: number; pulse?: boolean },
  ) => (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={opts?.width ?? 3}
      strokeDasharray={opts?.dashed ? '6 4' : undefined}
      strokeLinecap="round"
      markerEnd={`url(#${markerId})`}
      className={opts?.pulse ? 'vector-pulse' : undefined}
      style={opts?.pulse ? { color } : undefined}
    />
  );

  // Exterior anchor points in Scene Mode vs Center-of-Mass in Pure FBD Mode
  const nStartY = fbdIsolation ? centerY : boxTop - 8;
  const nEndY = nStartY - vectorLayout.normalLen;

  const wStartY = fbdIsolation ? centerY : groundY + 12;
  const wEndY = Math.min(size.height - 28, wStartY + vectorLayout.weightLen);

  const pushStartX = fbdIsolation
    ? drawCenterX
    : vectorLayout.fAppDir > 0
      ? boxRight + 10
      : boxLeft - 10;
  const pushEndX = pushStartX + vectorLayout.fAppDir * vectorLayout.fAppLen;
  const pushY = centerY - (showThirdLaw && !fbdIsolation ? 6 : 0);

  const fricStartX = fbdIsolation
    ? drawCenterX
    : vectorLayout.fFricDir < 0
      ? boxLeft - 10
      : boxRight + 10;
  const fricEndX = fricStartX + vectorLayout.fFricDir * vectorLayout.fFricLen;
  const fricY = fbdIsolation ? centerY + 12 : groundY - 9;

  const netY = Math.max(
    isCompact ? 62 : 52,
    Math.min(nEndY - 26, boxTop - 60),
  );

  // Clean exterior drag handle coordinates (never covers vehicle art!)
  const handleX =
    vectorLayout.fAppLen > 0
      ? Math.max(20, Math.min(size.width - 20, pushEndX + (vectorLayout.fAppDir > 0 ? 12 : -12)))
      : Math.min(size.width - 26, boxRight + 24);
  const handleY = pushY;

  return (
    <div
      ref={wrapperRef}
      className="relative w-full h-[350px] sm:h-[405px] rounded-xl border border-line bg-surface overflow-hidden select-none shadow-[0_1px_3px_rgba(17,24,39,0.05)]"
      role="img"
      aria-label={`Interactive Newton's Laws scene showing ${skin.name}, mass ${params.mass} kg, push force ${params.appliedForce} N, friction ${state.frictionForce.toFixed(1)} N, and acceleration ${state.acceleration.toFixed(2)} meters per second squared.`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Crisp Infinitely Sharp SVG Layer: Bespoke Vehicles + Exterior Zero-Overlap Vectors */}
      <svg
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="absolute inset-0 w-full h-full"
        style={{ pointerEvents: 'none' }}
      >
        <defs>
          <filter id="pill-shadow" x="-12%" y="-18%" width="124%" height="145%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.4" floodColor="#0F172A" floodOpacity="0.12" />
          </filter>
          {[
            { id: 'arrow-applied', color: vc.applied },
            { id: 'arrow-friction', color: vc.friction },
            { id: 'arrow-normal', color: vc.normal },
            { id: 'arrow-weight', color: vc.weight },
            { id: 'arrow-net', color: vc.net },
            { id: 'arrow-react', color: vc.react },
            { id: 'arrow-react-light', color: '#E2E8F0' },
          ].map(({ id, color }) => (
            <marker
              key={id}
              id={id}
              viewBox="0 0 10 10"
              refX="8.2"
              refY="5"
              markerWidth="6.2"
              markerHeight="6.2"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill={color} />
            </marker>
          ))}
        </defs>

        {/* Bespoke Illustrated Vehicle SVG */}
        <VehicleArt
          skinId={skin.id}
          centerX={drawCenterX}
          groundY={groundY}
          bodyW={bodyW}
          bodyH={bodyH}
          mass={params.mass}
          position={state.position}
          appliedForce={params.appliedForce}
          acceleration={state.acceleration}
          regime={state.regime}
          time={state.time}
          opacity={fbdIsolation ? 0.14 : 1}
        />

        {/* Pure FBD Textbook Axes */}
        {fbdIsolation && (
          <g opacity="0.7">
            <line x1={drawCenterX - 180} y1={centerY} x2={drawCenterX + 180} y2={centerY} stroke={isDark ? '#94A3B8' : '#6B7280'} strokeWidth="1" strokeDasharray="4 4" />
            <line x1={drawCenterX} y1={centerY - 120} x2={drawCenterX} y2={centerY + 120} stroke={isDark ? '#94A3B8' : '#6B7280'} strokeWidth="1" strokeDasharray="4 4" />
            <text x={drawCenterX + 186} y={centerY + 4} fontSize="11" fill={isDark ? '#CBD5E1' : '#4B5563'} fontFamily='"JetBrains Mono", monospace'>+x</text>
            <text x={drawCenterX + 7} y={centerY - 112} fontSize="11" fill={isDark ? '#CBD5E1' : '#4B5563'} fontFamily='"JetBrains Mono", monospace'>+y</text>
          </g>
        )}

        {/* Force Vectors Layer (Exterior-anchored in Scene Mode → ZERO overlap with artwork!) */}
        {showVectors && (
          <g>
            {/* Normal N (above vehicle roof) */}
            {vectorLayout.normalLen > 0 && (
              <g>
                {renderArrow(drawCenterX, nStartY, drawCenterX, nEndY, vc.normal, 'arrow-normal', { pulse: isHighlighted('N') })}
                {renderPill(
                  drawCenterX + 12,
                  (nStartY + nEndY) / 2,
                  `N ${state.normalForce.toFixed(0)} N`,
                  vc.normal,
                  'start',
                )}
              </g>
            )}

            {/* Weight W (cleanly below ground line in Scene Mode) */}
            {vectorLayout.weightLen > 0 && (
              <g>
                {renderArrow(drawCenterX, wStartY, drawCenterX, wEndY, vc.weight, 'arrow-weight', { pulse: isHighlighted('W') })}
                {renderPill(
                  drawCenterX + 14,
                  (wStartY + wEndY) / 2 + 4,
                  `W ${state.weightForce.toFixed(0)} N`,
                  vc.weight,
                  'start',
                )}
              </g>
            )}

            {/* Applied Push Force (100% outside front/back face!) */}
            {vectorLayout.fAppLen > 0 && (
              <g>
                {renderArrow(pushStartX, pushY, pushEndX, pushY, vc.applied, 'arrow-applied', {
                  pulse: isHighlighted('F_app'),
                  width: 3.4,
                })}
                {renderPill(
                  isCompact
                    ? pushEndX + vectorLayout.fAppDir * 8
                    : pushEndX + vectorLayout.fAppDir * (onDragForce && !lockedForPrediction ? 28 : 10),
                  isCompact ? pushY - 22 : pushY,
                  `Push ${Math.abs(params.appliedForce).toFixed(0)} N`,
                  vc.applied,
                  isCompact ? (vectorLayout.fAppDir > 0 ? 'end' : 'start') : vectorLayout.fAppDir > 0 ? 'start' : 'end',
                )}
              </g>
            )}

            {/* Friction Force (100% outside trailing edge along ground!) */}
            {vectorLayout.fFricLen > 0 && (
              <g>
                {renderArrow(fricStartX, fricY, fricEndX, fricY, vc.friction, 'arrow-friction', {
                  pulse: isHighlighted('f'),
                  width: 3.1,
                })}
                {renderPill(
                  fricEndX + vectorLayout.fFricDir * 10,
                  fricY - 2,
                  `${state.regime === 'static' ? 'Grip' : 'Friction'} ${Math.abs(state.frictionForce).toFixed(1)} N`,
                  vc.friction,
                  vectorLayout.fFricDir > 0 ? 'start' : 'end',
                )}
              </g>
            )}

            {/* Net Force F_net (dedicated clean sky lane above Normal tip) */}
            {vectorLayout.netLen > 0 && (
              <g>
                {renderArrow(drawCenterX, netY, drawCenterX + vectorLayout.netDir * vectorLayout.netLen, netY, vc.net, 'arrow-net', {
                  dashed: true,
                  width: 2.6,
                  pulse: isHighlighted('F_net'),
                })}
                {renderPill(
                  drawCenterX + vectorLayout.netDir * (vectorLayout.netLen + 10),
                  netY,
                  `Net ${state.netForce.toFixed(1)} N`,
                  vc.net,
                  vectorLayout.netDir > 0 ? 'start' : 'end',
                )}
              </g>
            )}

            {/* Newton's 3rd Law Twin Reaction Forces (clearly spaced away from primary forces!) */}
            {showThirdLaw && (
              <g opacity={0.96}>
                {vectorLayout.normalLen > 0 && (
                  <g>
                    {renderArrow(
                      drawCenterX - 34,
                      groundY + 12,
                      drawCenterX - 34,
                      Math.min(size.height - 28, groundY + 12 + Math.max(24, vectorLayout.weightLen * 0.85)),
                      vc.react,
                      'arrow-react',
                      { dashed: true, width: 2.2 },
                    )}
                    {renderPill(
                      drawCenterX - 46,
                      Math.min(size.height - 32, groundY + 26 + vectorLayout.weightLen * 0.3),
                      '−N on ground',
                      vc.react,
                      'end',
                    )}
                  </g>
                )}
                {vectorLayout.fAppLen > 0 && (
                  <g>
                    {renderArrow(
                      boxLeft - (vectorLayout.fAppDir > 0 ? 12 : -bodyW - 12),
                      centerY - 26,
                      boxLeft - (vectorLayout.fAppDir > 0 ? 12 + Math.min(58, vectorLayout.fAppLen * 0.65) : -(bodyW + 12 + Math.min(58, vectorLayout.fAppLen * 0.65))),
                      centerY - 26,
                      (isDark || skin.id === 'lunar_rover') && !fbdIsolation ? '#E2E8F0' : vc.react,
                      (isDark || skin.id === 'lunar_rover') && !fbdIsolation ? 'arrow-react-light' : 'arrow-react',
                      { dashed: true, width: 2.3 },
                    )}
                    {renderPill(
                      vectorLayout.fAppDir > 0
                        ? boxLeft - 22 - Math.min(58, vectorLayout.fAppLen * 0.65)
                        : boxRight + 22 + Math.min(58, vectorLayout.fAppLen * 0.65),
                      centerY - 26,
                      `−Push on ${skin.id === 'lunar_rover' ? 'jet' : 'ram'}`,
                      vc.react,
                      vectorLayout.fAppDir > 0 ? 'end' : 'start',
                    )}
                  </g>
                )}
              </g>
            )}
          </g>
        )}

        {/* Textbook Center-of-Mass Dot ONLY in Pure FBD Mode (keeps vehicle art clean!) */}
        {fbdIsolation && (
          <circle cx={drawCenterX} cy={centerY} r={6} fill={isDark ? '#F1F5F9' : '#111827'} stroke={isDark ? '#0F172A' : '#FFFFFF'} strokeWidth={2} />
        )}

        {/* Sleek Exterior Drag-to-Push Handle (no blocking black tooltip over art!) */}
        {!lockedForPrediction && onDragForce && (
          <g
            style={{ pointerEvents: 'all', cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerEnter={() => setIsHandleHovered(true)}
            onPointerLeave={() => setIsHandleHovered(false)}
            role="slider"
            aria-label="Drag horizontally to push or pull object"
            aria-valuemin={-250}
            aria-valuemax={250}
            aria-valuenow={Math.round(params.appliedForce)}
          >
            <circle cx={handleX} cy={handleY} r={26} fill="transparent" />
            {(isHandleHovered || isDragging) && (
              <circle
                cx={handleX}
                cy={handleY}
                r={isDragging ? 18 : 16}
                fill="#1D4ED8"
                opacity={isDragging ? 0.2 : 0.12}
              />
            )}
            <circle
              cx={handleX}
              cy={handleY}
              r={isDragging ? 11.8 : isHandleHovered ? 11 : 9.5}
              fill={isDark ? '#0F172A' : '#FFFFFF'}
              stroke={vc.applied}
              strokeWidth={isDragging ? 3 : isHandleHovered ? 2.5 : 2.1}
              filter="url(#pill-shadow)"
              style={{ transition: 'r 120ms ease, stroke-width 120ms ease' }}
            />
            <path
              d={`M ${handleX - 4.4} ${handleY} L ${handleX + 4.4} ${handleY} M ${handleX - 2.2} ${handleY - 2.3} L ${handleX - 4.7} ${handleY} L ${handleX - 2.2} ${handleY + 2.3} M ${handleX + 2.2} ${handleY - 2.3} L ${handleX + 4.7} ${handleY} L ${handleX + 2.2} ${handleY + 2.3}`}
              fill="none"
              stroke={vc.applied}
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          </g>
        )}
      </svg>

      {/* Clean Top HUD Bar */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <span className="rounded-md bg-surface/92 border border-line/80 px-2.5 py-1 text-[11px] sm:text-xs font-medium text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
          {skin.environmentLabel}
        </span>

        <div className="rounded-md bg-surface/92 border border-line/80 px-2.5 py-1 flex items-center gap-2 font-mono text-[10.5px] sm:text-[11.5px] tabular-nums text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)] shrink-0">
          <span><strong>{state.velocity.toFixed(1)}</strong> m/s</span>
          <span className="text-line-strong">|</span>
          <span><strong>{state.position.toFixed(1)}</strong> m</span>
          <span className={`inline-block w-2 h-2 rounded-full ${isRunning ? 'bg-emerald-500' : 'bg-slate-400'}`} />
        </div>
      </div>

      {/* Clean Bottom Metadata Strip */}
      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <span className="text-[10.5px] sm:text-[11px] font-medium text-ink bg-surface/92 px-2 py-0.5 rounded border border-line/70 truncate">
          {skin.name} · g = {params.gravity.toFixed(2)} m/s²
          {!lockedForPrediction && onDragForce && !isCompact ? ' · Drag ↔ handle to push' : ''}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {state.breakawayTime !== null && state.breakawayTime > 0.01 && (
            <span className="hidden sm:inline text-[10.5px] font-mono tabular-nums text-red-800 dark:text-red-200 bg-red-50/95 dark:bg-red-950/90 border border-red-200 dark:border-red-800/80 px-2 py-0.5 rounded">
              Breakaway {state.breakawayTime.toFixed(2)}s
            </span>
          )}
          {showVectors && (
            <span className="rounded bg-surface/92 border border-line/70 px-2 py-0.5 font-mono text-[10px] tabular-nums text-ink-subtle">
              1 px = {vectorLayout.newtonsPerPx.toFixed(1)} N
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

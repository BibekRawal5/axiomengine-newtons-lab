import type { SkinId } from '../data/skins';

interface VehicleArtProps {
  skinId: SkinId;
  centerX: number;
  groundY: number;
  bodyW: number;
  bodyH: number;
  mass: number;
  position: number;
  appliedForce: number;
  acceleration: number;
  regime: 'static' | 'kinetic' | 'cruising';
  time: number;
  opacity: number;
}

/**
 * Designer-grade inline SVG vehicle artwork with gradients, subtle physics tilt,
 * rotating treaded wheels, and articulated thruster / hydraulic ram details.
 * Returns crisp infinitely scalable shapes at any DPR.
 */
export function VehicleArt({
  skinId,
  centerX,
  groundY,
  bodyW,
  bodyH,
  mass,
  position,
  appliedForce,
  acceleration,
  regime,
  time,
  opacity,
}: VehicleArtProps) {
  const wheelClearance = skinId === 'lunar_rover' ? 14 : skinId === 'ice_sled' ? 10 : 0;
  const objLeft = centerX - bodyW / 2;
  const objTop = groundY - wheelClearance - bodyH;
  const midY = objTop + bodyH / 2;

  // Subtle realistic inertial pitch/squat during acceleration (clamped gently)
  const pitchDeg =
    skinId === 'warehouse_crate'
      ? 0
      : Math.max(-2.6, Math.min(2.6, -acceleration * 0.42));
  const pivotY = groundY - wheelClearance;

  if (skinId === 'warehouse_crate') {
    const pushDir = Math.sign(appliedForce);
    const showRam = Math.abs(appliedForce) > 0.5;
    const faceX = pushDir > 0 ? objLeft : objLeft + bodyW;

    return (
      <g opacity={opacity} style={{ transition: 'opacity 180ms ease' }}>
        <defs>
          <linearGradient id="crate-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECC588" />
            <stop offset="48%" stopColor="#D7A762" />
            <stop offset="100%" stopColor="#B88240" />
          </linearGradient>
          <linearGradient id="crate-bevel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FDE6B8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FDE6B8" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="ram-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id="ram-rod" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="50%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>

        {/* Grounded ambient occlusion shadow */}
        <ellipse cx={centerX} cy={groundY + 2} rx={bodyW * 0.55} ry={4.5} fill="#0F172A" opacity={0.2} />

        {/* Subtle pallet skids resting cleanly on concrete */}
        <rect x={objLeft + 4} y={groundY - 5} width={bodyW - 8} height={5} rx={1} fill="#78350F" />
        <rect x={objLeft + 10} y={groundY - 5} width={10} height={5} fill="#451A03" opacity={0.65} />
        <rect x={objLeft + bodyW - 20} y={groundY - 5} width={10} height={5} fill="#451A03" opacity={0.65} />

        {/* Outer wooden crate frame */}
        <rect
          x={objLeft}
          y={objTop}
          width={bodyW}
          height={bodyH - 4}
          rx={4}
          fill="url(#crate-wood)"
          stroke="#713F12"
          strokeWidth={1.8}
        />

        {/* Top bevel highlight */}
        <rect x={objLeft + 2} y={objTop + 2} width={bodyW - 4} height={5} rx={2} fill="url(#crate-bevel)" />

        {/* Recessed plank lines */}
        {[0.25, 0.5, 0.75].map((t) => (
          <line
            key={t}
            x1={objLeft + 7}
            y1={objTop + (bodyH - 4) * t}
            x2={objLeft + bodyW - 7}
            y2={objTop + (bodyH - 4) * t}
            stroke="#78350F"
            strokeOpacity={0.32}
            strokeWidth={1.1}
          />
        ))}

        {/* Diagonal structural cross-brace */}
        <line
          x1={objLeft + 11}
          y1={objTop + bodyH - 14}
          x2={objLeft + bodyW - 11}
          y2={objTop + 10}
          stroke="#92400E"
          strokeOpacity={0.28}
          strokeWidth={6}
          strokeLinecap="round"
        />

        {/* Dark steel shipping straps */}
        <rect x={objLeft + bodyW * 0.22} y={objTop} width={3} height={bodyH - 4} fill="#334155" opacity={0.75} />
        <rect x={objLeft + bodyW * 0.78 - 3} y={objTop} width={3} height={bodyH - 4} fill="#334155" opacity={0.75} />

        {/* Brushed steel corner brackets + rivets */}
        {[
          [objLeft, objTop],
          [objLeft + bodyW - 10, objTop],
          [objLeft, objTop + bodyH - 14],
          [objLeft + bodyW - 10, objTop + bodyH - 14],
        ].map(([bx, by], i) => (
          <g key={i}>
            <rect x={bx} y={by} width={10} height={10} rx={1.2} fill="#334155" />
            <circle cx={bx + 5} cy={by + 5} r={1.6} fill="#CBD5E1" />
          </g>
        ))}

        {/* Crisp stenciled mass plate centered cleanly inside crate */}
        <rect
          x={centerX - 24}
          y={midY - 11}
          width={48}
          height={20}
          rx={3.5}
          fill="#FFFDF7"
          stroke="#92400E"
          strokeWidth={1.1}
        />
        <text
          x={centerX}
          y={midY - 0.5}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="11"
          fontWeight="600"
          fill="#111827"
          fontFamily='"JetBrains Mono", monospace'
        >
          {mass.toFixed(0)} kg
        </text>

        {/* Articulated pneumatic hydraulic pusher */}
        {showRam && (
          <g>
            {/* Contact pad flush against crate */}
            <rect
              x={pushDir > 0 ? faceX - 6 : faceX}
              y={midY - 13}
              width={6}
              height={26}
              rx={1.5}
              fill="#1E293B"
            />
            {/* Chrome piston rod */}
            <rect
              x={pushDir > 0 ? faceX - 22 : faceX + 6}
              y={midY - 3.5}
              width={16}
              height={7}
              fill="url(#ram-rod)"
              stroke="#475569"
              strokeWidth={0.8}
            />
            {/* Cobalt hydraulic housing */}
            <rect
              x={pushDir > 0 ? faceX - 40 : faceX + 22}
              y={midY - 8}
              width={18}
              height={16}
              rx={2.5}
              fill="url(#ram-body)"
              stroke="#1E3A8A"
              strokeWidth={0.9}
            />
            {/* Pressure LED (amber when static strain, emerald when sliding) */}
            <circle
              cx={pushDir > 0 ? faceX - 31 : faceX + 31}
              cy={midY}
              r={2.8}
              fill={regime === 'static' ? '#FBBF24' : '#34D399'}
              stroke="#0F172A"
              strokeWidth={0.6}
            />
          </g>
        )}
      </g>
    );
  }

  if (skinId === 'lunar_rover') {
    const wheelAngleDeg = (position * 145) % 360;
    const thrustDir = Math.sign(appliedForce);
    const showPlume = Math.abs(appliedForce) > 1;
    const flicker = Math.sin(time * 42) * 3;
    const plumeLen = Math.min(54, 16 + Math.abs(appliedForce) * 0.22) + flicker;
    const nozzleX = thrustDir > 0 ? objLeft - 1 : objLeft + bodyW + 1;
    const nozzleY = midY + 1;
    const wheels = [objLeft + 18, objLeft + bodyW - 18];

    return (
      <g opacity={opacity} style={{ transition: 'opacity 180ms ease' }}>
        <defs>
          <linearGradient id="rover-hull" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="rover-foil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FCD34D" />
            <stop offset="35%" stopColor="#D97706" />
            <stop offset="68%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id="rover-solar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="plume-outer" x1={thrustDir > 0 ? '1' : '0'} y1="0" x2={thrustDir > 0 ? '0' : '1'} y2="0">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#60A5FA" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx={centerX} cy={groundY + 2} rx={bodyW * 0.56} ry={4.5} fill="#0F172A" opacity={0.32} />

        <g transform={`rotate(${pitchDeg.toFixed(2)} ${centerX} ${pivotY})`}>
          {/* Angled solar panel array */}
          <line x1={objLeft + 26} y1={objTop} x2={objLeft + 26} y2={objTop - 11} stroke="#94A3B8" strokeWidth={2.5} />
          <g transform={`rotate(-12 ${objLeft + 26} ${objTop - 16})`}>
            <rect
              x={objLeft + 4}
              y={objTop - 24}
              width={bodyW * 0.48}
              height={13}
              rx={2}
              fill="url(#rover-solar)"
              stroke="#E2E8F0"
              strokeWidth={1.1}
            />
            {[0.25, 0.5, 0.75].map((t) => (
              <line
                key={t}
                x1={objLeft + 4 + bodyW * 0.48 * t}
                y1={objTop - 24}
                x2={objLeft + 4 + bodyW * 0.48 * t}
                y2={objTop - 11}
                stroke="#93C5FD"
                strokeOpacity={0.55}
                strokeWidth={0.8}
              />
            ))}
          </g>

          {/* Stereo navigation mast camera */}
          <line x1={objLeft + bodyW - 18} y1={objTop} x2={objLeft + bodyW - 18} y2={objTop - 23} stroke="#E2E8F0" strokeWidth={2.4} />
          <rect
            x={objLeft + bodyW - 28}
            y={objTop - 32}
            width={20}
            height={11}
            rx={2.5}
            fill="#F8FAFC"
            stroke="#334155"
            strokeWidth={1.2}
          />
          <circle cx={objLeft + bodyW - 14} cy={objTop - 26.5} r={2.8} fill="#0EA5E9" stroke="#0F172A" strokeWidth={0.7} />
          <circle cx={objLeft + bodyW - 22} cy={objTop - 26.5} r={1.8} fill="#334155" />

          {/* Rocker-bogie suspension struts */}
          <polyline
            points={`${wheels[0]},${groundY - 13} ${centerX - 10},${objTop + bodyH - 2} ${centerX + 10},${objTop + bodyH - 2} ${wheels[1]},${groundY - 13}`}
            fill="none"
            stroke="#475569"
            strokeWidth={3.2}
            strokeLinejoin="round"
          />

          {/* Main sculpted composite rover chassis */}
          <rect
            x={objLeft}
            y={objTop}
            width={bodyW}
            height={bodyH - 2}
            rx={8}
            fill="url(#rover-hull)"
            stroke="#334155"
            strokeWidth={1.8}
          />
          {/* Roof highlight */}
          <rect x={objLeft + 8} y={objTop + 2} width={bodyW - 16} height={4} rx={2} fill="#FFFFFF" opacity={0.85} />

          {/* Faceted gold Kapton MLI thermal blanket bay */}
          <rect
            x={objLeft + 8}
            y={objTop + bodyH - 18}
            width={bodyW - 16}
            height={11}
            rx={2}
            fill="url(#rover-foil)"
            stroke="#92400E"
            strokeWidth={0.9}
          />
          <line x1={objLeft + 26} y1={objTop + bodyH - 18} x2={objLeft + 34} y2={objTop + bodyH - 7} stroke="#FEF3C7" strokeOpacity={0.55} strokeWidth={1} />
          <line x1={objLeft + 54} y1={objTop + bodyH - 18} x2={objLeft + 46} y2={objTop + bodyH - 7} stroke="#78350F" strokeOpacity={0.4} strokeWidth={1} />

          {/* Mass badge */}
          <rect x={centerX - 23} y={objTop + 11} width={46} height={17} rx={3} fill="#0F172A" opacity={0.9} />
          <text
            x={centerX}
            y={objTop + 20}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="10"
            fontWeight="600"
            fill="#F8FAFC"
            fontFamily='"JetBrains Mono", monospace'
          >
            {mass.toFixed(0)} kg
          </text>

          {/* Animated multi-layered thruster plume */}
          {showPlume && (
            <g>
              <polygon
                points={`${nozzleX},${nozzleY - 10} ${nozzleX - thrustDir * plumeLen},${nozzleY} ${nozzleX},${nozzleY + 10}`}
                fill="url(#plume-outer)"
              />
              <polygon
                points={`${nozzleX},${nozzleY - 4.5} ${nozzleX - thrustDir * plumeLen * 0.5},${nozzleY} ${nozzleX},${nozzleY + 4.5}`}
                fill="#E0F2FE"
                opacity={0.92}
              />
              {/* Thruster nozzle bell */}
              <polygon
                points={`${nozzleX},${nozzleY - 7} ${nozzleX + thrustDir * 6},${nozzleY - 3.5} ${nozzleX + thrustDir * 6},${nozzleY + 3.5} ${nozzleX},${nozzleY + 7}`}
                fill="#334155"
                stroke="#0F172A"
                strokeWidth={0.8}
              />
            </g>
          )}
        </g>

        {/* Treaded lunar mesh wheels rotating smoothly */}
        {wheels.map((wx, i) => {
          const wy = groundY - 13;
          return (
            <g key={i} transform={`rotate(${wheelAngleDeg.toFixed(1)} ${wx} ${wy})`}>
              <circle cx={wx} cy={wy} r={13} fill="#1E293B" stroke="#64748B" strokeWidth={1.6} />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1={wx + Math.cos((deg * Math.PI) / 180) * 10}
                  y1={wy + Math.sin((deg * Math.PI) / 180) * 10}
                  x2={wx + Math.cos((deg * Math.PI) / 180) * 13}
                  y2={wy + Math.sin((deg * Math.PI) / 180) * 13}
                  stroke="#CBD5E1"
                  strokeWidth={1.4}
                />
              ))}
              <circle cx={wx} cy={wy} r={5.5} fill="#475569" stroke="#CBD5E1" strokeWidth={1.1} />
              <line x1={wx - 9} y1={wy} x2={wx + 9} y2={wy} stroke="#94A3B8" strokeWidth={1.3} />
              <circle cx={wx} cy={wy} r={2.2} fill="#E2E8F0" />
            </g>
          );
        })}
      </g>
    );
  }

  // Streamlined Alpine Ice Sled (Olympic / Cryogenic test bobsled)
  return (
    <g opacity={opacity} style={{ transition: 'opacity 180ms ease' }}>
      <defs>
        <linearGradient id="sled-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="52%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0C4A6E" />
        </linearGradient>
        <linearGradient id="sled-visor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="55%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="sled-runner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="45%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
      </defs>

      {/* Soft cool mirror reflection on glossy ice */}
      <g opacity={0.18} transform={`translate(0 ${groundY * 2}) scale(1 -0.38)`}>
        <path
          d={`M ${objLeft + 4} ${groundY - 12} L ${objLeft + 4} ${objTop + 14} Q ${objLeft + bodyW * 0.5} ${objTop - 6} ${objLeft + bodyW + 10} ${groundY - 14} Z`}
          fill="#0284C7"
        />
      </g>

      {/* Ground contact shadow */}
      <ellipse cx={centerX + 2} cy={groundY + 1.5} rx={bodyW * 0.56} ry={3.5} fill="#0369A1" opacity={0.24} />

      <g transform={`rotate(${pitchDeg.toFixed(2)} ${centerX} ${pivotY})`}>
        {/* Struts connecting chassis to runners */}
        <rect x={objLeft + 18} y={groundY - 13} width={5} height={11} rx={1} fill="#1E293B" />
        <rect x={objLeft + bodyW - 22} y={groundY - 13} width={5} height={11} rx={1} fill="#1E293B" />

        {/* Brushed steel curved ice runner */}
        <path
          d={`M ${objLeft - 10} ${groundY - 2} L ${objLeft + bodyW + 4} ${groundY - 2} Q ${objLeft + bodyW + 20} ${groundY - 2} ${objLeft + bodyW + 19} ${groundY - 15}`}
          fill="none"
          stroke="url(#sled-runner)"
          strokeWidth={4.2}
          strokeLinecap="round"
        />
        <path
          d={`M ${objLeft - 7} ${groundY - 3.6} L ${objLeft + bodyW + 4} ${groundY - 3.6}`}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.8}
          strokeWidth={1.1}
        />

        {/* Sculpted aerodynamic sled shell */}
        <path
          d={`M ${objLeft} ${objTop + bodyH - 4}
              L ${objLeft} ${objTop + 10}
              Q ${objLeft + 14} ${objTop} ${objLeft + 34} ${objTop + 1}
              Q ${objLeft + bodyW * 0.72} ${objTop + 2} ${objLeft + bodyW + 12} ${objTop + bodyH - 10}
              Q ${objLeft + bodyW + 14} ${objTop + bodyH - 3} ${objLeft + bodyW} ${objTop + bodyH - 3}
              Z`}
          fill="url(#sled-body)"
          stroke="#082F49"
          strokeWidth={1.8}
        />

        {/* Rear spoiler fin */}
        <path
          d={`M ${objLeft - 2} ${objTop + 12} L ${objLeft - 10} ${objTop + 2} L ${objLeft + 10} ${objTop + 4} L ${objLeft + 8} ${objTop + 12} Z`}
          fill="#0C4A6E"
          stroke="#082F49"
          strokeWidth={1.1}
        />

        {/* Tinted aerodynamic cockpit visor with specular streak */}
        <path
          d={`M ${objLeft + bodyW * 0.36} ${objTop + 4}
              Q ${objLeft + bodyW * 0.62} ${objTop + 3} ${objLeft + bodyW * 0.78} ${objTop + 15}
              L ${objLeft + bodyW * 0.34} ${objTop + 15} Z`}
          fill="url(#sled-visor)"
        />
        <line
          x1={objLeft + bodyW * 0.44}
          y1={objTop + 7}
          x2={objLeft + bodyW * 0.66}
          y2={objTop + 13}
          stroke="#BAE6FD"
          strokeOpacity={0.75}
          strokeWidth={2}
          strokeLinecap="round"
        />

        {/* Crisp racing stripe */}
        <path
          d={`M ${objLeft + 3} ${objTop + bodyH - 21} L ${objLeft + bodyW + 4} ${objTop + bodyH - 18}`}
          stroke="#E0F2FE"
          strokeWidth={3.5}
          strokeLinecap="round"
        />

        {/* Crisp mass stencil plate */}
        <rect
          x={objLeft + 12}
          y={objTop + bodyH - 18}
          width={42}
          height={14}
          rx={3}
          fill="#082F49"
          opacity={0.78}
        />
        <text
          x={objLeft + 33}
          y={objTop + bodyH - 10.5}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="9.5"
          fontWeight="600"
          fill="#F0F9FF"
          fontFamily='"JetBrains Mono", monospace'
        >
          {mass.toFixed(0)} kg
        </text>
      </g>
    </g>
  );
}

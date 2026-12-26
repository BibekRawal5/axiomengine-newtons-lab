import type { TelemetryPoint } from '../physics/engine';

interface TelemetryChartsProps {
  history: TelemetryPoint[];
  ghostTrace: TelemetryPoint[] | null;
  ghostLabel: string | null;
  breakawayTime: number | null;
  isDark?: boolean;
  predictedAccel?: number | null;
  predictedAccelLabel?: string;
}

interface MiniPlotProps {
  title: string;
  unit: string;
  color: string;
  history: TelemetryPoint[];
  ghostTrace: TelemetryPoint[] | null;
  accessor: (pt: TelemetryPoint) => number;
  breakawayTime: number | null;
  isDark: boolean;
  referenceLine?: { value: number; label: string; color: string } | null;
  defaultRange: [number, number];
  latestValue: number;
}

function MiniPlot({
  title,
  unit,
  color,
  history,
  ghostTrace,
  accessor,
  breakawayTime,
  isDark,
  referenceLine,
  defaultRange,
  latestValue,
}: MiniPlotProps) {
  const gridStroke = isDark ? '#1E293B' : '#ECEAE3';
  const axisStroke = isDark ? '#334155' : '#C8C4B9';
  const zeroStroke = isDark ? '#475569' : '#9CA3AF';
  const tickFill = isDark ? '#94A3B8' : '#6B7280';
  const endpointRing = isDark ? '#111827' : '#FFFFFF';
  const refPillBg = isDark ? '#0F172A' : '#FFFFFF';
  const breakColor = isDark ? '#F87171' : '#DC2626';
  const breakLabelFill = isDark ? '#FCA5A5' : '#B91C1C';
  const width = 460;
  const height = 148;
  const pad = { top: 14, right: 16, bottom: 26, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxT = Math.max(
    4,
    history[history.length - 1]?.t ?? 0,
    ghostTrace ? ghostTrace[ghostTrace.length - 1]?.t ?? 0 : 0,
  );
  const minT = Math.max(0, maxT - 12);
  const spanT = Math.max(1, maxT - minT);

  const vals: number[] = [...defaultRange];
  for (const pt of history) vals.push(accessor(pt));
  if (ghostTrace) for (const pt of ghostTrace) vals.push(accessor(pt));
  if (referenceLine) vals.push(referenceLine.value);

  const rawMin = Math.min(...vals);
  const rawMax = Math.max(...vals);
  const minY = rawMin <= 0 ? Math.floor(rawMin) : Math.max(0, Math.floor(rawMin));
  const maxY = Math.ceil(rawMax + 0.4);
  const spanY = Math.max(1, maxY - minY);

  const mapX = (t: number) => pad.left + ((t - minT) / spanT) * plotW;
  const mapY = (v: number) => pad.top + (1 - (v - minY) / spanY) * plotH;

  const toPath = (pts: TelemetryPoint[]) => {
    const visible = pts.filter((pt) => pt.t >= minT - 0.1);
    if (visible.length === 0) return '';
    return visible
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.t).toFixed(1)} ${mapY(accessor(pt)).toFixed(1)}`)
      .join(' ');
  };

  const livePath = toPath(history);
  const ghostPath = ghostTrace ? toPath(ghostTrace) : '';
  const zeroY = mapY(0);
  const showZero = zeroY >= pad.top && zeroY <= height - pad.bottom;

  const yTicks = [minY, (minY + maxY) / 2, maxY];
  const lastPt = history[history.length - 1];

  return (
    <div className="rounded-lg border border-line bg-surface p-3.5 flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
          <h3 className="text-xs font-semibold text-ink">{title}</h3>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums" style={{ color }}>
          {latestValue.toFixed(2)} {unit}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[142px] overflow-visible"
        role="img"
        aria-label={`${title} graph, current value ${latestValue.toFixed(2)} ${unit}`}
      >
        {/* Horizontal gridlines */}
        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={pad.left}
              y1={mapY(tick)}
              x2={width - pad.right}
              y2={mapY(tick)}
              stroke={gridStroke}
              strokeWidth={1}
            />
            <text
              x={pad.left - 6}
              y={mapY(tick) + 3.5}
              textAnchor="end"
              fontSize="10"
              fill={tickFill}
              fontFamily='"JetBrains Mono", monospace'
            >
              {tick.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Axes */}
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} stroke={axisStroke} strokeWidth={1} />
        <line x1={pad.left} y1={height - pad.bottom} x2={width - pad.right} y2={height - pad.bottom} stroke={axisStroke} strokeWidth={1} />

        {/* Zero reference */}
        {showZero && (
          <line
            x1={pad.left}
            y1={zeroY}
            x2={width - pad.right}
            y2={zeroY}
            stroke={zeroStroke}
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}

        {/* Breakaway vertical marker */}
        {breakawayTime !== null && breakawayTime >= minT && breakawayTime <= maxT && (
          <g>
            <line
              x1={mapX(breakawayTime)}
              y1={pad.top}
              x2={mapX(breakawayTime)}
              y2={height - pad.bottom}
              stroke={breakColor}
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.75}
            />
            <text
              x={Math.min(width - pad.right - 2, mapX(breakawayTime) + 4)}
              y={pad.top + 10}
              fontSize="9.5"
              fill={breakLabelFill}
              fontFamily='"Plus Jakarta Sans", sans-serif'
              fontWeight="600"
            >
              Breakaway
            </text>
          </g>
        )}

        {/* Ghost / Baseline curve */}
        {ghostPath && (
          <path
            d={ghostPath}
            fill="none"
            stroke="#94A3B8"
            strokeWidth={2}
            strokeDasharray="5 4"
            strokeLinejoin="round"
          />
        )}

        {/* Predicted reference line (Challenge mode) */}
        {referenceLine && (
          <g>
            <line
              x1={pad.left}
              y1={mapY(referenceLine.value)}
              x2={width - pad.right}
              y2={mapY(referenceLine.value)}
              stroke={referenceLine.color}
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
            <rect
              x={width - pad.right - 134}
              y={Math.max(pad.top, mapY(referenceLine.value) - 18)}
              width={132}
              height={15}
              rx={3}
              fill={refPillBg}
              fillOpacity={0.94}
              stroke={referenceLine.color}
              strokeWidth={0.8}
            />
            <text
              x={width - pad.right - 68}
              y={Math.max(pad.top, mapY(referenceLine.value) - 18) + 10.5}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill={referenceLine.color}
              fontFamily='"JetBrains Mono", monospace'
            >
              {referenceLine.label}
            </text>
          </g>
        )}

        {/* Live trace */}
        {livePath && (
          <path
            d={livePath}
            fill="none"
            stroke={color}
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Live endpoint dot */}
        {lastPt && lastPt.t >= minT && (
          <circle
            cx={mapX(lastPt.t)}
            cy={mapY(accessor(lastPt))}
            r={3.5}
            fill={color}
            stroke={endpointRing}
            strokeWidth={1.4}
          />
        )}

        {/* Time axis labels */}
        {[minT, minT + spanT / 2, maxT].map((t, idx) => (
          <text
            key={idx}
            x={mapX(t)}
            y={height - 8}
            textAnchor={idx === 0 ? 'start' : idx === 2 ? 'end' : 'middle'}
            fontSize="10"
            fill={tickFill}
            fontFamily='"JetBrains Mono", monospace'
          >
            {t.toFixed(1)}s
          </text>
        ))}
      </svg>
    </div>
  );
}

export function TelemetryCharts({
  history,
  ghostTrace,
  ghostLabel,
  breakawayTime,
  isDark = false,
  predictedAccel,
  predictedAccelLabel,
}: TelemetryChartsProps) {
  const latest = history[history.length - 1] ?? { v: 0, a: 0 };

  return (
    <section aria-label="Live velocity and acceleration graphs" className="space-y-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <MiniPlot
          title="Velocity v(t)"
          unit="m/s"
          color={isDark ? '#60A5FA' : '#1D4ED8'}
          history={history}
          ghostTrace={ghostTrace}
          accessor={(pt) => pt.v}
          breakawayTime={breakawayTime}
          isDark={isDark}
          defaultRange={[0, 8]}
          latestValue={latest.v}
        />
        <MiniPlot
          title="Acceleration a(t)"
          unit="m/s²"
          color={isDark ? '#818CF8' : '#4338CA'}
          history={history}
          ghostTrace={ghostTrace}
          accessor={(pt) => pt.a}
          breakawayTime={breakawayTime}
          isDark={isDark}
          referenceLine={
            predictedAccel !== null && predictedAccel !== undefined
              ? {
                  value: predictedAccel,
                  label: predictedAccelLabel ?? `Predicted: ${predictedAccel.toFixed(2)} m/s²`,
                  color: isDark ? '#F87171' : '#DC2626',
                }
              : null
          }
          defaultRange={[-1, 5]}
          latestValue={latest.a}
        />
      </div>
      {ghostTrace && (
        <p className="text-[11.5px] text-ink-muted flex items-center gap-2 px-1">
          <span className="inline-block w-5 border-t-2 border-dashed border-slate-400" />
          Dashed reference curve: <strong className="font-medium text-ink">{ghostLabel ?? 'Previous run'}</strong>
        </p>
      )}
    </section>
  );
}

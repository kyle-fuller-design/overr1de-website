import { useEffect, useId, useMemo, useState } from 'react';
import {
  projectionSeries,
  publicModelWeeklyCapKg,
  WEEKLY_RATES,
  type TimeframeResult,
} from '../../lib/physique-projection';
import { formatWeightKg, type WeightUnit } from '../../lib/physique-projection';

type Props = {
  startKg?: number | null;
  goalKg?: number | null;
  timeframe?: TimeframeResult | null;
  weightUnit: WeightUnit;
  reduceMotion?: boolean;
  /** Grid-only dormant state before a timeframe projection is revealed. */
  inactive?: boolean;
  /** Remount / replay left-to-right draw when this key changes. */
  drawKey?: string | number;
};

function buildPath(
  points: { week: number; weightKg: number }[],
  xScale: (week: number) => number,
  yScale: (kg: number) => number,
) {
  if (!points.length) return '';
  return points
    .map((point, index) => {
      const command = index === 0 ? 'M' : 'L';
      return `${command}${xScale(point.week).toFixed(2)} ${yScale(point.weightKg).toFixed(2)}`;
    })
    .join(' ');
}

export default function ProjectionGraph({
  startKg = null,
  goalKg = null,
  timeframe = null,
  weightUnit,
  reduceMotion = false,
  inactive = false,
  drawKey = 0,
}: Props) {
  const width = 640;
  const height = 176;
  const pad = { top: 20, right: 56, bottom: 28, left: 8 };
  const clipId = useId().replace(/:/g, '');
  const [drawn, setDrawn] = useState(reduceMotion || inactive);
  const hasStart = startKg != null && Number.isFinite(startKg);
  const hasGoal = goalKg != null && Number.isFinite(goalKg);
  const isActive = !inactive && hasStart && hasGoal && timeframe != null;

  // Full left-to-right draw only on reveal / inactive toggle — not on every measurement tweak.
  useEffect(() => {
    if (inactive || reduceMotion) {
      setDrawn(true);
      return;
    }
    setDrawn(false);
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, [drawKey, inactive, reduceMotion]);

  const chart = useMemo(() => {
    const maxWeek = isActive && timeframe != null
      ? Math.max(timeframe.maxWeeks, timeframe.slowerWeeks, 1)
      : 24;
    const start = hasStart ? startKg! : 90;
    const goal = isActive && hasGoal ? goalKg! : start * 0.9;
    const yMax = Math.max(start, goal) * 1.02;
    const yMin = Math.min(start, goal) * 0.96;

    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const xScale = (week: number) => pad.left + (week / maxWeek) * innerW;
    const yScale = (kg: number) => pad.top + ((yMax - kg) / (yMax - yMin || 1)) * innerH;

    if (!isActive || timeframe == null) {
      return {
        active: false as const,
        hasStart,
        midPath: '',
        bandPath: '',
        xScale,
        yScale,
        maxWeek,
        yMax,
        yMin,
        goalY: yScale(goal),
        startY: yScale(start),
        minWeeks: 0,
        maxWeeks: maxWeek,
      };
    }

    const seriesOpts = {
      startKg: start,
      goalKg: goal,
      weeklyCapKg: publicModelWeeklyCapKg(),
      maxPoints: Math.max(timeframe.maxWeeks, timeframe.slowerWeeks) + 4,
    } as const;

    const slower = projectionSeries({
      ...seriesOpts,
      weeklyRate: WEEKLY_RATES.slower,
    });
    const faster = projectionSeries({
      ...seriesOpts,
      weeklyRate: WEEKLY_RATES.faster,
    });
    const mid = projectionSeries({
      ...seriesOpts,
      weeklyRate: WEEKLY_RATES.midpoint,
    });

    const band = [
      ...faster.map((p) => ({ week: p.week, weightKg: p.weightKg })),
      ...[...slower].reverse().map((p) => ({ week: p.week, weightKg: p.weightKg })),
    ];

    const bandPath =
      band.length > 1
        ? `M${band
            .map(
              (p, i) =>
                `${i === 0 ? '' : 'L'}${xScale(p.week).toFixed(2)} ${yScale(p.weightKg).toFixed(2)}`,
            )
            .join(' ')} Z`
        : '';

    return {
      active: true as const,
      hasStart: true as const,
      midPath: buildPath(mid, xScale, yScale),
      bandPath,
      xScale,
      yScale,
      maxWeek,
      yMax,
      yMin,
      goalY: yScale(goal),
      startY: yScale(start),
      minWeeks: timeframe.minWeeks,
      maxWeeks: timeframe.maxWeeks,
    };
  }, [
    isActive,
    hasStart,
    hasGoal,
    startKg,
    goalKg,
    timeframe,
    pad.left,
    pad.right,
    pad.top,
    pad.bottom,
  ]);

  const startLabel = hasStart && startKg != null ? formatWeightKg(startKg, weightUnit) : null;
  const goalLabel =
    chart.active && goalKg != null ? formatWeightKg(goalKg, weightUnit) : null;
  const showMidWeekLabel =
    chart.active &&
    chart.minWeeks > 0 &&
    chart.minWeeks < chart.maxWeek &&
    Math.abs(chart.minWeeks - chart.maxWeek) >= 3;

  const gridStroke = inactive ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.08)';
  const gridStrokeSubtle = inactive ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.055)';
  const labelMuted = inactive ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.72)';
  const labelStrong = inactive ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.92)';

  return (
    <div className={`projection-graph ${inactive ? 'projection-graph--inactive' : ''}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full"
        role="img"
        aria-label={
          chart.active && goalLabel && timeframe && startLabel
            ? timeframe.minWeeks === timeframe.maxWeeks
              ? `Illustrative projection from ${startLabel} to ${goalLabel} over approximately ${timeframe.minWeeks} ${timeframe.minWeeks === 1 ? 'week' : 'weeks'}`
              : `Illustrative projection from ${startLabel} to ${goalLabel} over approximately ${timeframe.minWeeks} to ${timeframe.maxWeeks} weeks`
            : startLabel
              ? `Projection graph awaiting a timeframe estimate. Current weight ${startLabel}.`
              : 'Projection graph awaiting measurements.'
        }
      >
        <defs>
          <clipPath id={clipId}>
            <rect
              x={pad.left}
              y={0}
              height={height}
              style={{
                width: drawn || reduceMotion || inactive ? width - pad.left : 0,
                transition:
                  reduceMotion || inactive
                    ? undefined
                    : 'width 700ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </clipPath>
        </defs>

        {[0, 0.5, 1].map((t) => {
          const week = Math.round(chart.maxWeek * t);
          return (
            <line
              key={`v-${week}`}
              x1={chart.xScale(week)}
              x2={chart.xScale(week)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke={gridStroke}
              strokeWidth="1"
            />
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const kg = chart.yMax - t * (chart.yMax - chart.yMin);
          const edge = t === 0 || t === 1;
          return (
            <line
              key={`h-${t}`}
              x1={pad.left}
              x2={width - pad.right}
              y1={chart.yScale(kg)}
              y2={chart.yScale(kg)}
              stroke={edge ? gridStroke : gridStrokeSubtle}
              strokeWidth="1"
            />
          );
        })}

        {chart.active ? (
          <g clipPath={`url(#${clipId})`}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={chart.goalY}
              y2={chart.goalY}
              stroke="rgba(89,255,252,0.28)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />

            <path
              d={chart.bandPath}
              fill="rgba(89,255,252,0.24)"
              className={reduceMotion ? undefined : 'projection-graph__band'}
            />

            <path
              d={chart.midPath}
              fill="none"
              stroke="#59FFFC"
              strokeWidth="2"
              strokeLinejoin="miter"
              strokeLinecap="square"
              className={reduceMotion ? undefined : 'projection-graph__line'}
            />

            <circle cx={pad.left} cy={chart.startY} r="2.75" fill="#59FFFC" />
            <circle
              cx={chart.xScale(chart.maxWeek)}
              cy={chart.goalY}
              r="2.75"
              fill="none"
              stroke="#59FFFC"
              strokeWidth="1.35"
            />

            <text
              x={pad.left}
              y={Math.max(pad.top - 6, chart.startY - 10)}
              fill={labelStrong}
              fontSize="11"
              fontFamily="var(--font-body)"
              fontWeight="500"
            >
              {startLabel}
            </text>

            {goalLabel ? (
              <text
                x={width - pad.right + 6}
                y={chart.goalY + 4}
                fill="#59FFFC"
                fontSize="11"
                fontFamily="var(--font-body)"
                fontWeight="600"
              >
                {goalLabel}
              </text>
            ) : null}

            <text
              x={pad.left}
              y={height - 8}
              fill={labelMuted}
              fontSize="10"
              fontFamily="var(--font-body)"
              fontWeight="500"
            >
              0
            </text>
            {showMidWeekLabel ? (
              <text
                x={chart.xScale(chart.minWeeks)}
                y={height - 8}
                fill={labelMuted}
                fontSize="10"
                fontFamily="var(--font-body)"
                fontWeight="500"
                textAnchor="middle"
              >
                {chart.minWeeks} {chart.minWeeks === 1 ? 'wk' : 'wks'}
              </text>
            ) : null}
            <text
              x={width - pad.right}
              y={height - 8}
              fill={labelMuted}
              fontSize="10"
              fontFamily="var(--font-body)"
              fontWeight="500"
              textAnchor="end"
            >
              {chart.maxWeeks} {chart.maxWeeks === 1 ? 'wk' : 'wks'}
            </text>
          </g>
        ) : chart.hasStart && startLabel ? (
          <>
            <text
              x={pad.left}
              y={Math.max(pad.top - 6, chart.startY - 10)}
              fill="rgba(255,255,255,0.35)"
              fontSize="11"
              fontFamily="var(--font-body)"
              fontWeight="500"
            >
              {startLabel}
            </text>
            <circle cx={pad.left} cy={chart.startY} r="2.75" fill="rgba(255,255,255,0.22)" />
          </>
        ) : null}
      </svg>

      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .projection-graph__band,
          .projection-graph__line {
            transition: d 280ms cubic-bezier(0.22, 1, 0.36, 1);
          }
        }
      `}</style>
    </div>
  );
}

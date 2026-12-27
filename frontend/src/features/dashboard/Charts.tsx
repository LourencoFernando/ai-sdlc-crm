import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Dashboard } from '../../api/types';
import { formatMoney, formatMoneyShort, formatMonth, plural } from '../../lib/format';

/** Leaves room to the right of the last point for its label, and keeps the months of both charts in step. */
const LABEL_SPACE = 64;

const axis = { fontSize: 12, fill: 'var(--color-text-muted)', fontFamily: 'var(--font-poppins)' };

/**
 * Ticks from 0 in 4 to 6 even steps that cover `max`, each step a round 1, 2, 2.5 or 5 times a
 * power of ten. Picks the lowest top, so the line uses most of the chart's height.
 */
export function moneyTicks(max: number): number[] {
  if (max <= 0) return [0, 25_000, 50_000, 75_000, 100_000];
  let best = { steps: 0, step: Infinity };
  for (const steps of [4, 5, 6]) {
    const power = 10 ** Math.floor(Math.log10(max / steps));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s * steps >= max)!;
    if (steps * step < best.steps * best.step || best.steps === 0) best = { steps, step };
  }
  return Array.from({ length: best.steps + 1 }, (_, i) => i * best.step);
}

function ChartTooltip({
  active,
  payload,
  label,
  money,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
  money?: boolean;
}) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="chart-tooltip">
      <p className="caption">
        {formatMonth(label)} {label.slice(0, 4)}
      </p>
      {payload.map((p) => (
        <p key={p.name} className="num">
          <i style={{ background: p.color }} aria-hidden="true" /> {p.name}: {money ? formatMoney(p.value) : p.value}
        </p>
      ))}
    </div>
  );
}

/** Revenue won month by month (B2) and deals won and lost (B3), over the last 12 months. */
export function LastTwelveMonths({ data }: { data: Dashboard }) {
  const months = data.months;
  const last = months[months.length - 1];
  const ticks = moneyTicks(Math.max(...months.map((m) => m.revenueWon)));
  return (
    <section className="panel" aria-labelledby="months-title">
      <div className="panel-head">
        <h2 className="panel-title" id="months-title">
          Last 12 months
        </h2>
        <p className="panel-note num">
          {formatMoney(data.yearTotals.revenueWon)} won from {plural(data.yearTotals.won, 'deal')}
        </p>
      </div>
      <h3 className="chart-title">Revenue won</h3>
      <div
        className="chart"
        role="img"
        aria-label={`Revenue won per month. This month ${formatMoney(last.revenueWon)}.`}
      >
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={months} margin={{ top: 16, right: LABEL_SPACE, bottom: 0, left: 8 }}>
            <CartesianGrid vertical={false} stroke="var(--color-divider)" />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonth}
              tick={axis}
              axisLine={false}
              tickLine={false}
              interval={0}
              tickMargin={10}
              padding={{ left: 12, right: 12 }}
            />
            <YAxis
              tickFormatter={(v: number) => formatMoneyShort(v)}
              tick={axis}
              axisLine={false}
              tickLine={false}
              width={72}
              ticks={ticks}
              domain={[0, ticks[ticks.length - 1]]}
            />
            <Tooltip content={<ChartTooltip money />} cursor={{ stroke: 'var(--color-border)' }} />
            <Area
              type="linear"
              dataKey="revenueWon"
              name="Revenue won"
              stroke="var(--color-violet)"
              strokeWidth={2.5}
              fill="var(--color-violet)"
              fillOpacity={0.07}
              dot={{ r: 3, fill: 'var(--color-surface)', stroke: 'var(--color-violet)', strokeWidth: 2 }}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="revenueWon"
                content={({ x, y, index }) =>
                  index === months.length - 1 ? (
                    <text x={Number(x) + 10} y={Number(y)} dominantBaseline="middle" className="chart-label">
                      {formatMoneyShort(last.revenueWon)}
                    </text>
                  ) : null
                }
              />
            </Area>
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-title-row">
        <h3 className="chart-title">Deals won and lost</h3>
        <p className="legend">
          <span>
            <i style={{ background: 'var(--color-forest)' }} aria-hidden="true" />
            Won
          </span>
          <span>
            <i style={{ background: 'var(--color-text-muted)' }} aria-hidden="true" />
            Lost
          </span>
        </p>
      </div>
      <div className="chart" role="img" aria-label="Deals won and lost per month">
        <ResponsiveContainer width="100%" height={170}>
          <BarChart
            data={months}
            margin={{ top: 8, right: LABEL_SPACE, bottom: 0, left: 8 }}
            barGap={3}
            barCategoryGap="28%"
          >
            <CartesianGrid vertical={false} stroke="var(--color-divider)" />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonth}
              tick={axis}
              axisLine={false}
              tickLine={false}
              interval={0}
              tickMargin={10}
            />
            <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} width={72} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--color-surface-hover)', opacity: 0.5 }} />
            <Bar
              dataKey="won"
              name="Won"
              fill="var(--color-forest)"
              radius={[6, 6, 0, 0]}
              maxBarSize={14}
              isAnimationActive={false}
            />
            <Bar
              dataKey="lost"
              name="Lost"
              fill="var(--color-text-muted)"
              radius={[6, 6, 0, 0]}
              maxBarSize={14}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import type { DatasetColumn } from '@/lib/dataset-types';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

interface Props {
  data: Record<string, unknown>[];
  columns: DatasetColumn[];
}

type ChartType = 'bar' | 'line' | 'pie' | 'histogram';

const CHART_OPTIONS: { value: ChartType; label: string }[] = [
  { value: 'bar', label: 'Bar Chart' },
  { value: 'line', label: 'Line Chart' },
  { value: 'pie', label: 'Pie Chart' },
  { value: 'histogram', label: 'Histogram' },
];

const PALETTE = [
  'hsl(220 70% 55%)',
  'hsl(160 60% 45%)',
  'hsl(30 85% 55%)',
  'hsl(280 65% 58%)',
  'hsl(340 75% 55%)',
  'hsl(45 93% 50%)',
  'hsl(195 80% 48%)',
  'hsl(120 45% 48%)',
  'hsl(10 78% 54%)',
  'hsl(260 50% 65%)',
  'hsl(80 55% 45%)',
  'hsl(315 60% 50%)',
  'hsl(175 65% 42%)',
  'hsl(50 70% 42%)',
  'hsl(0 60% 45%)',
  'hsl(210 55% 62%)',
  'hsl(140 50% 40%)',
  'hsl(25 90% 48%)',
  'hsl(290 45% 52%)',
  'hsl(65 60% 40%)',
];

function buildHistogramBins(values: number[], binCount = 15) {
  if (!values.length) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [{ range: `${min}`, count: values.length }];
  const step = (max - min) / binCount;
  const bins = Array.from({ length: binCount }, (_, i) => ({
    range: `${(min + i * step).toFixed(1)}`,
    count: 0,
  }));
  values.forEach(v => {
    let idx = Math.floor((v - min) / step);
    if (idx >= binCount) idx = binCount - 1;
    bins[idx].count++;
  });
  return bins;
}

function buildCategoryData(data: Record<string, unknown>[], col: string, limit = 20) {
  const counts: Record<string, number> = {};
  data.forEach(row => {
    const val = String(row[col] ?? 'null');
    counts[val] = (counts[val] || 0) + 1;
  });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value]) => ({ name, value }));
}

export function VisualizationPanel({ data, columns }: Props) {
  const isMobile = useIsMobile();
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [selectedCol, setSelectedCol] = useState<string>(columns[0]?.name || '');
  const [groupCol, setGroupCol] = useState<string>('');

  const numericCols = useMemo(() => columns.filter(c => c.type === 'number'), [columns]);
  const allCols = columns;

  const colForChart = selectedCol || columns[0]?.name || '';
  const colMeta = columns.find(c => c.name === colForChart);
  const isNumeric = colMeta?.type === 'number';

  const chartData = useMemo(() => {
    if (!colForChart || !data.length) return [];

    if (chartType === 'histogram') {
      const nums = data
        .map(r => Number(r[colForChart]))
        .filter(n => !isNaN(n));
      return buildHistogramBins(nums);
    }

    if (chartType === 'pie') {
      return buildCategoryData(data, colForChart);
    }

    // Bar / Line: if groupCol is set, aggregate numeric col by group
    if (groupCol && isNumeric) {
      const agg: Record<string, { sum: number; count: number }> = {};
      data.forEach(row => {
        const key = String(row[groupCol] ?? 'null');
        if (!agg[key]) agg[key] = { sum: 0, count: 0 };
        const v = Number(row[colForChart]);
        if (!isNaN(v)) {
          agg[key].sum += v;
          agg[key].count++;
        }
      });
      return Object.entries(agg)
        .sort((a, b) => b[1].sum - a[1].sum)
        .slice(0, 30)
        .map(([name, { sum, count }]) => ({ name, value: Math.round((sum / count) * 100) / 100 }));
    }

    if (isNumeric) {
      // Show first 50 rows as-is for line/bar
      return data.slice(0, 50).map((row, i) => ({
        name: String(row[groupCol] || i + 1),
        value: Number(row[colForChart]) || 0,
      }));
    }

    return buildCategoryData(data, colForChart);
  }, [data, colForChart, groupCol, chartType, isNumeric]);

  const renderChart = () => {
    if (!chartData.length) {
      return (
        <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
          No data to display for this selection.
        </div>
      );
    }

    const h = isMobile ? 280 : 380;

    switch (chartType) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={h}>
            <BarChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12, color: 'hsl(var(--popover-foreground))' }} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={h}>
            <LineChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12, color: 'hsl(var(--popover-foreground))' }} />
              <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3, fill: 'hsl(var(--primary))' }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        );
      case 'pie': {
        const outerR = isMobile ? 90 : 140;
        const innerR = isMobile ? 35 : 60;
        const chartH = isMobile ? 320 : 380;
        return (
          <ResponsiveContainer width="100%" height={chartH}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx={isMobile ? '50%' : '40%'}
                cy="50%"
                outerRadius={outerR}
                innerRadius={innerR}
                paddingAngle={2}
                label={false}
                labelLine={false}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--popover))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 13,
                  color: 'hsl(var(--popover-foreground))',
                  padding: '8px 12px',
                }}
                formatter={(value: number, name: string) => {
                  const total = chartData.reduce((sum, d) => sum + (d as any).value, 0);
                  const pct = total ? ((value / total) * 100).toFixed(1) : '0';
                  return [`${value} (${pct}%)`, name];
                }}
              />
              <Legend
                layout={isMobile ? 'horizontal' : 'vertical'}
                align={isMobile ? 'center' : 'right'}
                verticalAlign={isMobile ? 'bottom' : 'middle'}
                wrapperStyle={{ fontSize: 11 }}
                formatter={(value: string) => {
                  const total = chartData.reduce((sum, d) => sum + (d as any).value, 0);
                  const item = chartData.find((d: any) => d.name === value) as any;
                  const pct = item && total ? ((item.value / total) * 100).toFixed(1) : '0';
                  const label = value.length > 14 ? value.slice(0, 14) + '…' : value;
                  return `${label}  ${pct}%`;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        );
      }
      case 'histogram':
        return (
          <ResponsiveContainer width="100%" height={h}>
            <BarChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="range" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12, color: 'hsl(var(--popover-foreground))' }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} fill="hsl(var(--primary))" />
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="data-card p-4 space-y-4"
      >
        <h3 className="font-bold text-sm">Chart Settings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Chart Type */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-medium">Chart Type</label>
            <select
              value={chartType}
              onChange={e => setChartType(e.target.value as ChartType)}
              className="premium-input w-full text-sm"
            >
              {CHART_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Column */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-medium">
              {chartType === 'histogram' ? 'Numeric Column' : 'Column'}
            </label>
            <select
              value={colForChart}
              onChange={e => setSelectedCol(e.target.value)}
              className="premium-input w-full text-sm"
            >
              {(chartType === 'histogram' ? numericCols : allCols).map(c => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Group By (bar/line only) */}
          {(chartType === 'bar' || chartType === 'line') && (
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground font-medium">Group By (optional)</label>
              <select
                value={groupCol}
                onChange={e => setGroupCol(e.target.value)}
                className="premium-input w-full text-sm"
              >
                <option value="">None</option>
                {allCols.filter(c => c.type === 'string').map(c => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </motion.div>

      {/* Chart */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="data-card p-4"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm">
            {CHART_OPTIONS.find(o => o.value === chartType)?.label} — {colForChart}
          </h3>
          <span className="text-[10px] text-muted-foreground font-mono">
            {chartData.length} data points
          </span>
        </div>
        {renderChart()}
      </motion.div>
    </div>
  );
}

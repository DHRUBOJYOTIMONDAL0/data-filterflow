import { motion } from 'framer-motion';
import type { DatasetColumn } from '@/lib/dataset-types';

interface Props {
  columns: DatasetColumn[];
  totalRows: number;
}

export function ProfilingPanel({ columns, totalRows }: Props) {
  return (
    <div className="data-card p-0">
      <div className="p-3 border-b border-border">
        <h3 className="font-bold text-sm">Column Profiling</h3>
      </div>
      <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
        {columns.map((col, i) => {
          const missingPct = totalRows > 0 ? ((col.missingCount / totalRows) * 100).toFixed(1) : '0';
          const completeness = totalRows > 0 ? ((1 - col.missingCount / totalRows) * 100) : 100;

          return (
            <motion.div
              key={col.name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.02 }}
              className="p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm truncate max-w-[150px]">{col.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">{col.type}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unique</span>
                  <span className="font-mono">{col.uniqueCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Missing</span>
                  <span className="font-mono">{missingPct}%</span>
                </div>
                {col.stats && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Mean</span>
                      <span className="font-mono">{col.stats.mean?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Median</span>
                      <span className="font-mono">{col.stats.median?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Std Dev</span>
                      <span className="font-mono">{col.stats.stdDev?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Range</span>
                      <span className="font-mono">{col.stats.min?.toFixed(1)}–{col.stats.max?.toFixed(1)}</span>
                    </div>
                  </>
                )}
              </div>
              <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${completeness}%`,
                    background: completeness >= 90 ? 'hsl(var(--success))' : completeness >= 60 ? 'hsl(var(--warning))' : 'hsl(var(--destructive))',
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

import { Rows3, Columns3, AlertTriangle, Copy, Activity, BarChart3, Globe, FileUp, Sheet, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import type { DatasetColumn, DatasetIssue, DatasetSource } from '@/lib/dataset-types';

interface Props {
  rowCount: number;
  columns: DatasetColumn[];
  issues: DatasetIssue[];
  qualityScore: number;
  source?: DatasetSource;
  sourceUrl?: string;
  importTime?: number;
}

const SOURCE_LABELS: Record<DatasetSource, { label: string; icon: typeof Globe }> = {
  'file': { label: 'File Upload', icon: FileUp },
  'url': { label: 'URL Import', icon: Globe },
  'google-sheets': { label: 'Google Sheets', icon: Sheet },
};

export function DatasetOverview({ rowCount, columns, issues, qualityScore, source, sourceUrl, importTime }: Props) {
  const totalMissing = columns.reduce((s, c) => s + c.missingCount, 0);
  const duplicates = issues.find(i => i.type === 'duplicate')?.count ?? 0;
  const outliers = issues.filter(i => i.type === 'outlier').reduce((s, i) => s + i.count, 0);

  const qualityClass = qualityScore >= 90 ? 'quality-excellent' : qualityScore >= 70 ? 'quality-good' : qualityScore >= 50 ? 'quality-fair' : 'quality-poor';

  const stats = [
    { label: 'Rows', value: rowCount.toLocaleString(), icon: Rows3, color: 'text-primary' },
    { label: 'Columns', value: columns.length, icon: Columns3, color: 'text-info' },
    { label: 'Missing', value: totalMissing.toLocaleString(), icon: AlertTriangle, color: totalMissing > 0 ? 'text-warning' : 'text-success' },
    { label: 'Duplicates', value: duplicates, icon: Copy, color: duplicates > 0 ? 'text-warning' : 'text-success' },
    { label: 'Outliers', value: outliers, icon: Activity, color: outliers > 0 ? 'text-warning' : 'text-success' },
    { label: 'Quality', value: `${qualityScore}%`, icon: BarChart3, color: '', badge: qualityClass },
  ];

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.4 }}
            className="data-card flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="stat-label">{s.label}</span>
              <div className="w-7 h-7 rounded-lg bg-muted/60 flex items-center justify-center">
                <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
              </div>
            </div>
            {s.badge ? (
              <span className={`stat-value ${s.badge}`}>{s.value}</span>
            ) : (
              <span className="stat-value">{s.value}</span>
            )}
          </motion.div>
        ))}
      </div>

      {source && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.3 }}
          className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground bg-muted/40 rounded-lg px-4 py-2.5 border border-border/30"
        >
          <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
            {(() => { const S = SOURCE_LABELS[source]; return <S.icon className="w-3.5 h-3.5 text-primary" />; })()}
            {SOURCE_LABELS[source].label}
          </span>
          {sourceUrl && (
            <span className="truncate max-w-xs" title={sourceUrl}>
              <Globe className="w-3 h-3 inline mr-1" />{sourceUrl}
            </span>
          )}
          {importTime && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(importTime).toLocaleString()}
            </span>
          )}
        </motion.div>
      )}
    </>
  );
}

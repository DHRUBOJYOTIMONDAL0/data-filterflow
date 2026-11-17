import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import type { DatasetIssue } from '@/lib/dataset-types';

interface Props {
  issues: DatasetIssue[];
}

const SEVERITY_CONFIG = {
  high: { icon: AlertTriangle, className: 'quality-poor', label: 'High' },
  medium: { icon: AlertCircle, className: 'quality-fair', label: 'Medium' },
  low: { icon: Info, className: 'quality-good', label: 'Low' },
};

export function IssuesPanel({ issues }: Props) {
  if (issues.length === 0) {
    return (
      <div className="data-card text-center py-6">
        <p className="text-success font-bold">✓ No issues detected</p>
        <p className="text-muted-foreground text-sm mt-1">Your dataset looks clean!</p>
      </div>
    );
  }

  return (
    <div className="data-card p-0">
      <div className="p-3 border-b border-border">
        <h3 className="font-bold text-sm">Dataset Health</h3>
        <p className="text-xs text-muted-foreground mt-0.5">{issues.length} issues found</p>
      </div>
      <div className="divide-y divide-border max-h-[300px] overflow-y-auto">
        {issues.map((issue, i) => {
          const config = SEVERITY_CONFIG[issue.severity];
          const Icon = config.icon;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="flex items-start gap-3 p-3 text-sm"
            >
              <span className={`quality-badge ${config.className} mt-0.5`}>
                <Icon className="w-3 h-3 mr-1" />
                {config.label}
              </span>
              <p className="text-foreground flex-1 font-medium">{issue.description}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

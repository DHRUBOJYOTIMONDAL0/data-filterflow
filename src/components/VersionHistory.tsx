import { History, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import type { DatasetVersion } from '@/lib/dataset-types';

interface Props {
  versions: DatasetVersion[];
  onRestore: (version: DatasetVersion) => void;
  currentVersionId?: string;
}

export function VersionHistory({ versions, onRestore, currentVersionId }: Props) {
  return (
    <div className="data-card p-0">
      <div className="p-3 border-b border-border flex items-center gap-2">
        <History className="w-4 h-4 text-primary" />
        <h3 className="font-bold text-sm">Version History</h3>
      </div>
      {versions.length === 0 ? (
        <div className="p-4 text-center text-muted-foreground text-sm">No versions yet</div>
      ) : (
        <div className="divide-y divide-border max-h-[250px] overflow-y-auto">
          {versions.map((v) => {
            const isCurrent = v.id === currentVersionId;

            return (
              <motion.div
                key={v.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-between p-3"
              >
                <div>
                  <p className="text-sm font-bold">{v.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {v.data.length} rows · {new Date(v.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <button
                  onClick={() => onRestore(v)}
                  disabled={isCurrent}
                  className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 disabled:text-muted-foreground disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-3 h-3" /> {isCurrent ? 'Current' : 'Restore'}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { Check, X, Undo2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  beforeCount: number;
  afterCount: number;
  beforeColCount?: number;
  afterColCount?: number;
  description: string;
  onApply: () => void;
  onCancel: () => void;
}

export function BeforeAfterPreview({ beforeCount, afterCount, beforeColCount, afterColCount, description, onApply, onCancel }: Props) {
  const rowDiff = beforeCount - afterCount;
  const colDiff = (beforeColCount ?? 0) - (afterColCount ?? 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="data-card shadow-lg border-primary/20 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3"
    >
      <div className="text-sm">
        <p className="font-bold">{description}</p>
        <p className="text-muted-foreground text-xs">
          {beforeCount} → {afterCount} rows {rowDiff > 0 && <span className="text-destructive">(-{rowDiff})</span>}
          {beforeColCount !== undefined && afterColCount !== undefined && (
            <span className="ml-2">
              {beforeColCount} → {afterColCount} cols {colDiff > 0 && <span className="text-destructive">(-{colDiff})</span>}
            </span>
          )}
          {rowDiff === 0 && colDiff === 0 && <span className="ml-2 text-primary">Values modified</span>}
        </p>
      </div>
      <div className="flex gap-2">
        <button onClick={onApply} className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90">
          <Check className="w-3 h-3" /> Apply
        </button>
        <button onClick={onCancel} className="flex items-center gap-1 px-3 py-1.5 rounded-md border border-border text-xs font-medium hover:bg-muted">
          <X className="w-3 h-3" /> Cancel
        </button>
      </div>
    </motion.div>
  );
}

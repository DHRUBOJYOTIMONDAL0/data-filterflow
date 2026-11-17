import { GripVertical, X, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { CleaningStep } from '@/lib/dataset-types';

interface Props {
  steps: CleaningStep[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onApplyAll: () => void;
}

export function PipelinePanel({ steps, onRemove, onClear, onApplyAll }: Props) {
  return (
    <div className="data-card p-0">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm">Cleaning Pipeline</h3>
          <p className="text-xs text-muted-foreground">{steps.length} steps</p>
        </div>
        {steps.length > 0 && (
          <div className="flex gap-2">
            <button onClick={onClear} className="text-xs text-muted-foreground hover:text-destructive transition-colors">
              Clear
            </button>
            <button onClick={onApplyAll} className="text-xs px-3 py-1 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">
              Apply All
            </button>
          </div>
        )}
      </div>
      {steps.length === 0 ? (
        <div className="p-6 text-center text-muted-foreground text-sm">
          No cleaning steps yet. Use the tools above to add steps.
        </div>
      ) : (
        <div className="p-2 space-y-1.5">
          <AnimatePresence>
            {steps.map((step, i) => (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                className="pipeline-step group"
              >
                <GripVertical className="w-4 h-4 text-muted-foreground/30" />
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate font-medium">{step.description}</p>
                </div>
                <button
                  onClick={() => onRemove(step.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

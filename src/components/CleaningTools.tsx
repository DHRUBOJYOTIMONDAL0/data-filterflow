import { useState, useEffect } from 'react';
import { Eraser, Copy, Type, Activity, Columns3, Wrench, ChevronDown, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { DatasetColumn, CleaningStep } from '@/lib/dataset-types';

interface Props {
  columns: DatasetColumn[];
  onApply: (step: Omit<CleaningStep, 'id' | 'timestamp'>) => void;
}

type ToolCategory = 'missing' | 'duplicates' | 'text' | 'outliers' | 'columns';

interface ToolConfig {
  key: ToolCategory;
  label: string;
  icon: typeof Eraser;
}

const TOOLS: ToolConfig[] = [
  { key: 'missing', label: 'Missing Values', icon: Eraser },
  { key: 'duplicates', label: 'Duplicates', icon: Copy },
  { key: 'text', label: 'Text Cleaning', icon: Type },
  { key: 'outliers', label: 'Outliers', icon: Activity },
  { key: 'columns', label: 'Column Ops', icon: Columns3 },
];

export function CleaningTools({ columns, onApply }: Props) {
  const [expanded, setExpanded] = useState<ToolCategory | null>(null);
  const [selectedCol, setSelectedCol] = useState(columns[0]?.name ?? '');
  const [customValue, setCustomValue] = useState('');
  const [newColName, setNewColName] = useState('');
  const [renameRowField, setRenameRowField] = useState(columns[0]?.name ?? '');
  const [renameRowOld, setRenameRowOld] = useState('');
  const [renameRowNew, setRenameRowNew] = useState('');

  // Keep state in sync when columns change
  useEffect(() => {
    if (columns.length > 0) {
      setSelectedCol(prev => columns.find(c => c.name === prev) ? prev : columns[0].name);
      setRenameRowField(prev => columns.find(c => c.name === prev) ? prev : columns[0].name);
    }
  }, [columns]);

  const numericCols = columns.filter(c => c.type === 'number');
  const textCols = columns.filter(c => c.type === 'string');
  const missingCols = columns.filter(c => c.missingCount > 0);

  const getRelevantCols = (key: ToolCategory) => {
    if (key === 'missing') return missingCols.length > 0 ? missingCols : columns;
    if (key === 'text') return textCols.length > 0 ? textCols : columns;
    if (key === 'outliers') return numericCols.length > 0 ? numericCols : columns;
    return columns;
  };

  const toggle = (key: ToolCategory) => {
    const next = expanded === key ? null : key;
    setExpanded(next);
    if (next) {
      const relevantCols = getRelevantCols(next);
      if (!relevantCols.find(c => c.name === selectedCol) && relevantCols.length > 0) {
        setSelectedCol(relevantCols[0].name);
      }
    }
  };

  const ColSelect = ({ cols, value, onChange }: { cols: DatasetColumn[]; value: string; onChange: (v: string) => void }) => (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full text-sm rounded-md border border-border bg-card px-2 py-1.5 text-foreground"
    >
      {cols.map(c => <option key={c.name} value={c.name}>{c.name} ({c.type})</option>)}
    </select>
  );

  const ActionBtn = ({ label, onClick }: { label: string; onClick: () => void }) => (
    <button
      onClick={onClick}
      className="text-xs px-3 py-1.5 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-medium"
    >
      {label}
    </button>
  );

  return (
    <div className="data-card p-0">
      <div className="p-3 border-b border-border flex items-center gap-2">
        <Wrench className="w-4 h-4 text-primary" />
        <h3 className="font-bold text-sm">Cleaning Tools</h3>
      </div>
      <div className="divide-y divide-border">
        {TOOLS.map(tool => (
          <div key={tool.key}>
            <button
              onClick={() => toggle(tool.key)}
              className="w-full flex items-center gap-3 p-3 hover:bg-muted/30 transition-colors text-sm"
            >
              <tool.icon className="w-4 h-4 text-muted-foreground" />
              <span className="flex-1 text-left font-bold">{tool.label}</span>
              {expanded === tool.key ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            <AnimatePresence>
              {expanded === tool.key && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-3 pt-0 space-y-2">
                    {tool.key === 'missing' && (
                      <>
                        <ColSelect cols={missingCols.length > 0 ? missingCols : columns} value={selectedCol} onChange={setSelectedCol} />
                        <div className="flex flex-wrap gap-1.5">
                          {['zero', 'mean', 'median', 'mode', 'ffill', 'bfill', 'delete'].map(m => (
                            <ActionBtn key={m} label={m === 'ffill' ? 'Forward Fill' : m === 'bfill' ? 'Backward Fill' : m === 'delete' ? 'Delete Rows' : `Replace: ${m}`}
                              onClick={() => onApply({ action: 'fix_missing', description: `Fix missing in "${selectedCol}" → ${m}`, column: selectedCol, params: { method: m } })} />
                          ))}
                        </div>
                        <div className="flex gap-1.5">
                          <input value={customValue} onChange={e => setCustomValue(e.target.value)} placeholder="Custom value" className="text-xs px-2 py-1.5 rounded-md border border-border bg-card flex-1 text-foreground" />
                          <ActionBtn label="Apply Custom" onClick={() => onApply({ action: 'fix_missing', description: `Fix missing in "${selectedCol}" → "${customValue}"`, column: selectedCol, params: { method: 'custom', value: customValue } })} />
                        </div>
                      </>
                    )}
                    {tool.key === 'duplicates' && (
                      <div className="flex flex-wrap gap-1.5">
                        <ActionBtn label="Remove (keep first)" onClick={() => onApply({ action: 'remove_duplicates', description: 'Remove duplicates (keep first)', params: { keep: 'first' } })} />
                        <ActionBtn label="Remove (keep last)" onClick={() => onApply({ action: 'remove_duplicates', description: 'Remove duplicates (keep last)', params: { keep: 'last' } })} />
                      </div>
                    )}
                    {tool.key === 'text' && (
                      <>
                        <ColSelect cols={textCols.length > 0 ? textCols : columns} value={selectedCol} onChange={setSelectedCol} />
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { m: 'lowercase', l: 'Lowercase' },
                            { m: 'uppercase', l: 'Uppercase' },
                            { m: 'trim_spaces', l: 'Trim Spaces' },
                            { m: 'remove_special', l: 'Remove Special Chars' },
                          ].map(({ m, l }) => (
                            <ActionBtn key={m} label={l} onClick={() => onApply({ action: 'clean_text', description: `${l} on "${selectedCol}"`, column: selectedCol, params: { method: m } })} />
                          ))}
                        </div>
                      </>
                    )}
                    {tool.key === 'outliers' && (
                      <>
                        <ColSelect cols={numericCols.length > 0 ? numericCols : columns} value={selectedCol} onChange={setSelectedCol} />
                        <div className="flex flex-wrap gap-1.5">
                          <ActionBtn label="Remove" onClick={() => onApply({ action: 'remove_outliers', description: `Remove outliers in "${selectedCol}"`, column: selectedCol, params: { method: 'remove' } })} />
                          <ActionBtn label="Replace with Median" onClick={() => onApply({ action: 'remove_outliers', description: `Cap outliers in "${selectedCol}" → median`, column: selectedCol, params: { method: 'median' } })} />
                          <ActionBtn label="Cap Values" onClick={() => onApply({ action: 'remove_outliers', description: `Cap extreme values in "${selectedCol}"`, column: selectedCol, params: { method: 'cap' } })} />
                        </div>
                      </>
                    )}
                    {tool.key === 'columns' && (
                      <>
                        {/* Rename Column */}
                        <p className="text-xs text-muted-foreground font-bold">Rename Column</p>
                        <ColSelect cols={columns} value={selectedCol} onChange={setSelectedCol} />
                        <div className="flex gap-1.5">
                          <input value={newColName} onChange={e => setNewColName(e.target.value)} placeholder="New column name" className="text-xs px-2 py-1.5 rounded-md border border-border bg-card flex-1 text-foreground" />
                          <ActionBtn label="Rename Column" onClick={() => { if (newColName) onApply({ action: 'rename_column', description: `Rename column "${selectedCol}" → "${newColName}"`, column: selectedCol, params: { oldName: selectedCol, newName: newColName } }); }} />
                        </div>

                        {/* Rename Row Values */}
                        <div className="border-t border-border pt-2 mt-1 space-y-1.5">
                          <p className="text-xs text-muted-foreground font-bold">Rename Row Values</p>
                          <ColSelect cols={columns} value={renameRowField} onChange={setRenameRowField} />
                          <div className="flex gap-1.5">
                            <input value={renameRowOld} onChange={e => setRenameRowOld(e.target.value)} placeholder="Old value" className="text-xs px-2 py-1.5 rounded-md border border-border bg-card flex-1 text-foreground" />
                            <input value={renameRowNew} onChange={e => setRenameRowNew(e.target.value)} placeholder="New value" className="text-xs px-2 py-1.5 rounded-md border border-border bg-card flex-1 text-foreground" />
                          </div>
                          <ActionBtn label="Rename Values" onClick={() => {
                            const col = renameRowField || columns[0]?.name || '';
                            if (col && renameRowOld) onApply({ action: 'rename_row_values', description: `Replace "${renameRowOld}" → "${renameRowNew}" in "${col}"`, column: col, params: { oldValue: renameRowOld, newValue: renameRowNew } });
                          }} />
                        </div>

                        {/* Delete Column */}
                        <div className="border-t border-border pt-2 mt-1 space-y-1.5">
                          <p className="text-xs text-muted-foreground font-bold">Delete Column</p>
                          <ColSelect cols={columns} value={selectedCol} onChange={setSelectedCol} />
                          <ActionBtn label="Delete Column" onClick={() => onApply({ action: 'delete_column', description: `Delete column "${selectedCol}"`, column: selectedCol })} />
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}

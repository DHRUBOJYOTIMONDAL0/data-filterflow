import { useState, useMemo, useCallback } from 'react';
import { ChevronLeft, ChevronRight, CheckSquare, FileSpreadsheet, Upload, X, Columns, Rows } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';

interface ImportPreviewProps {
  data: Record<string, unknown>[];
  fileName: string;
  onConfirm: (selectedData: Record<string, unknown>[]) => void;
  onCancel: () => void;
}

const PREVIEW_PAGE_SIZE = 50;
const MAX_PREVIEW_ROWS = 500;

export function ImportPreview({ data, fileName, onConfirm, onCancel }: ImportPreviewProps) {
  const previewData = useMemo(() => data.slice(0, MAX_PREVIEW_ROWS), [data]);
  const allColumns = useMemo(() => (data.length > 0 ? Object.keys(data[0]) : []), [data]);

  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [selectedCols, setSelectedCols] = useState<Set<string>>(() => new Set(allColumns));
  const [page, setPage] = useState(0);

  const totalPages = Math.ceil(previewData.length / PREVIEW_PAGE_SIZE);
  const pageData = previewData.slice(page * PREVIEW_PAGE_SIZE, (page + 1) * PREVIEW_PAGE_SIZE);

  const allRowsSelected = selectedRows.size === previewData.length && previewData.length > 0;
  const allColsSelected = selectedCols.size === allColumns.length && allColumns.length > 0;

  const visibleColumns = useMemo(() => allColumns.filter(c => selectedCols.has(c)), [allColumns, selectedCols]);

  // Row selection
  const toggleAllRows = useCallback(() => {
    if (allRowsSelected) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(previewData.map((_, i) => i)));
    }
  }, [allRowsSelected, previewData]);

  const toggleRow = useCallback((globalIndex: number) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (next.has(globalIndex)) next.delete(globalIndex);
      else next.add(globalIndex);
      return next;
    });
  }, []);

  const selectRange = useCallback((start: number, end: number) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      for (let i = start; i <= end; i++) next.add(i);
      return next;
    });
  }, []);

  // Column selection
  const toggleAllCols = useCallback(() => {
    if (allColsSelected) {
      setSelectedCols(new Set());
    } else {
      setSelectedCols(new Set(allColumns));
    }
  }, [allColsSelected, allColumns]);

  const toggleCol = useCallback((col: string) => {
    setSelectedCols(prev => {
      const next = new Set(prev);
      if (next.has(col)) next.delete(col);
      else next.add(col);
      return next;
    });
  }, []);

  // Filter data by selected columns
  const filterColumns = useCallback((rows: Record<string, unknown>[]) => {
    if (selectedCols.size === allColumns.length) return rows;
    const cols = Array.from(selectedCols);
    return rows.map(row => {
      const filtered: Record<string, unknown> = {};
      for (const col of cols) filtered[col] = row[col];
      return filtered;
    });
  }, [selectedCols, allColumns]);

  const handleImportSelected = () => {
    const rows = Array.from(selectedRows).sort((a, b) => a - b).map(i => data[i]);
    onConfirm(filterColumns(rows));
  };

  const handleImportAll = () => {
    onConfirm(filterColumns(data));
  };

  const hasSelection = selectedRows.size > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-5xl mx-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary/10 border border-primary/20">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-foreground font-bold text-base tracking-tight">{fileName}</h3>
            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
              <span className="inline-flex items-center gap-1"><Rows className="w-3 h-3" /> {data.length.toLocaleString()} rows</span>
              <span className="inline-flex items-center gap-1"><Columns className="w-3 h-3" /> {allColumns.length} columns</span>
            </div>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onCancel} className="text-muted-foreground hover:text-foreground">
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Column selection */}
      <div className="px-4 py-3 rounded-t-xl border border-border bg-muted/40">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={allColsSelected}
              onCheckedChange={toggleAllCols}
              aria-label="Select all columns"
            />
            <span className="text-xs font-bold text-muted-foreground">
              Columns: {selectedCols.size} of {allColumns.length} selected
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {allColumns.map(col => {
            const isActive = selectedCols.has(col);
            return (
              <Badge
                key={col}
                variant={isActive ? 'default' : 'outline'}
                className={`cursor-pointer text-[11px] font-bold transition-all select-none ${
                  isActive
                    ? 'bg-primary/15 text-primary border-primary/30 hover:bg-primary/25'
                    : 'text-muted-foreground opacity-50 hover:opacity-80'
                }`}
                onClick={() => toggleCol(col)}
              >
                {col}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* Row selection bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-x border-border bg-card">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={allRowsSelected}
            onCheckedChange={toggleAllRows}
            aria-label="Select all rows"
          />
          <span className="text-xs font-bold text-muted-foreground">
            {selectedRows.size > 0
              ? `${selectedRows.size.toLocaleString()} of ${previewData.length.toLocaleString()} rows selected`
              : 'Select rows to import'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7"
            onClick={() => selectRange(0, Math.min(99, previewData.length - 1))}
          >
            First 100
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7"
            onClick={() => selectRange(0, Math.min(499, previewData.length - 1))}
          >
            First 500
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="border-x border-border">
        <ScrollArea className="h-[400px]">
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-card">
              <tr>
                <th className="data-table-header w-12 text-center">
                  <Checkbox
                    checked={allRowsSelected}
                    onCheckedChange={toggleAllRows}
                    aria-label="Select all"
                  />
                </th>
                <th className="data-table-header w-12 text-center">#</th>
                {visibleColumns.map(col => (
                  <th key={col} className="data-table-header">
                    <span className="truncate max-w-[150px]">{col}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageData.map((row, idx) => {
                const globalIndex = page * PREVIEW_PAGE_SIZE + idx;
                const isSelected = selectedRows.has(globalIndex);
                return (
                  <tr
                    key={globalIndex}
                    className={`transition-colors cursor-pointer ${isSelected ? 'bg-primary/[0.06]' : 'hover:bg-muted/30'}`}
                    onClick={() => toggleRow(globalIndex)}
                  >
                    <td className="data-table-cell text-center" onClick={e => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleRow(globalIndex)}
                      />
                    </td>
                    <td className="data-table-cell text-center text-muted-foreground text-xs tabular-nums">
                      {globalIndex + 1}
                    </td>
                    {visibleColumns.map(col => (
                      <td key={col} className="data-table-cell truncate max-w-[200px]">
                        {row[col] === null || row[col] === undefined || row[col] === ''
                          ? <span className="italic opacity-40 text-xs">null</span>
                          : String(row[col])}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollArea>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-2.5 border-x border-border">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground disabled:opacity-25 transition-colors font-medium"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-[11px] text-muted-foreground font-medium tabular-nums">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground disabled:opacity-25 transition-colors font-medium"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {data.length > MAX_PREVIEW_ROWS && (
        <div className="px-4 py-1.5 border-x border-border">
          <p className="text-[11px] text-muted-foreground text-center">
            Showing first {MAX_PREVIEW_ROWS.toLocaleString()} of {data.length.toLocaleString()} rows in preview. "Import All" will include all rows.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between px-4 py-3 rounded-b-xl border border-border bg-muted/40">
        <Button variant="ghost" size="sm" onClick={onCancel} className="text-muted-foreground">
          Cancel
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleImportSelected}
            disabled={selectedRows.size === 0 || selectedCols.size === 0}
            className="gap-1.5"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Import Selected ({selectedRows.size.toLocaleString()})
          </Button>
          <Button size="sm" onClick={handleImportAll} disabled={selectedCols.size === 0} className="gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            Import All ({data.length.toLocaleString()})
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

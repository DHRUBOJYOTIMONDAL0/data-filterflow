import { useState, useMemo, useEffect } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import type { DatasetColumn } from '@/lib/dataset-types';

interface Props {
  data: Record<string, unknown>[];
  columns: DatasetColumn[];
  maxRows?: number;
}

const PAGE_SIZE = 50;

export function DataTable({ data, columns }: Props) {
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!filter) return data;
    const lower = filter.toLowerCase();
    return data.filter(row =>
      Object.values(row).some(v => String(v ?? '').toLowerCase().includes(lower))
    );
  }, [data, filter]);

  const sorted = useMemo(() => {
    if (!sortCol) return filtered;
    return [...filtered].sort((a, b) => {
      const av = a[sortCol], bv = b[sortCol];
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortCol, sortDir]);

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);

  useEffect(() => {
    setPage(0);
  }, [data]);

  useEffect(() => {
    setPage(prev => {
      const nextTotalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
      return Math.min(prev, nextTotalPages - 1);
    });
  }, [sorted.length]);

  useEffect(() => {
    if (sortCol && !columns.some(col => col.name === sortCol)) {
      setSortCol(null);
      setSortDir('asc');
    }
  }, [columns, sortCol]);

  const pageData = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  };

  const getCellClass = (_col: DatasetColumn, value: unknown) => {
    if (value === null || value === undefined || value === '') return 'bg-warning/5 text-warning';
    return '';
  };

  return (
    <div className="data-card p-0 overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <div className="w-8 h-8 rounded-lg bg-muted/60 flex items-center justify-center">
          <Search className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
        <input
          type="text"
          placeholder="Search across all columns..."
          value={filter}
          onChange={e => { setFilter(e.target.value); setPage(0); }}
          className="bg-transparent text-sm outline-none flex-1 text-foreground placeholder:text-muted-foreground"
        />
        <span className="text-[11px] text-muted-foreground font-medium tabular-nums px-2 py-1 rounded-md bg-muted/50">
          {sorted.length.toLocaleString()} rows
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="data-table-header w-12 text-center font-bold">#</th>
              {columns.map(col => (
                <th
                  key={col.name}
                  className="data-table-header cursor-pointer hover:bg-muted/80 select-none transition-colors"
                  onClick={() => toggleSort(col.name)}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="truncate max-w-[150px] font-bold">{col.name}</span>
                    <span className="text-[10px] opacity-50 font-bold">{col.type}</span>
                    {sortCol === col.name ? (
                      sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-primary" /> : <ArrowDown className="w-3 h-3 text-primary" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-20" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageData.map((row, idx) => (
              <tr key={idx} className="hover:bg-primary/[0.03] transition-colors">
                <td className="data-table-cell text-center text-muted-foreground text-xs tabular-nums">{page * PAGE_SIZE + idx + 1}</td>
                {columns.map(col => (
                  <td key={col.name} className={`data-table-cell truncate max-w-[200px] ${getCellClass(col, row[col.name])}`}>
                    {row[col.name] === null || row[col.name] === undefined || row[col.name] === ''
                      ? <span className="italic opacity-40 text-xs">null</span>
                      : String(row[col.name])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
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
    </div>
  );
}

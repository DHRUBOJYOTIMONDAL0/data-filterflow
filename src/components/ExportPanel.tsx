import { Download, FileSpreadsheet, FileJson, Code } from 'lucide-react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import type { CleaningStep } from '@/lib/dataset-types';
import { generatePandasCode } from '@/lib/dataset-utils';

interface Props {
  data: Record<string, unknown>[];
  pipeline: CleaningStep[];
  fileName: string;
}

export function ExportPanel({ data, pipeline, fileName }: Props) {
  const baseName = fileName.replace(/\.[^.]+$/, '') + '_cleaned';

  const downloadFile = (content: string, name: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };

  const downloadBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const csv = Papa.unparse(data);
    downloadFile(csv, `${baseName}.csv`, 'text/csv');
  };

  const exportJSON = () => {
    downloadFile(JSON.stringify(data, null, 2), `${baseName}.json`, 'application/json');
  };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(new Blob([buffer]), `${baseName}.xlsx`);
  };

  const exportPython = () => {
    const code = generatePandasCode(pipeline);
    downloadFile(code, `${baseName}_pipeline.py`, 'text/plain');
  };

  const exports = [
    { label: 'CSV', icon: FileSpreadsheet, action: exportCSV },
    { label: 'Excel', icon: FileSpreadsheet, action: exportExcel },
    { label: 'JSON', icon: FileJson, action: exportJSON },
    { label: 'Python', icon: Code, action: exportPython },
  ];

  return (
    <div className="data-card">
      <div className="flex items-center gap-2 mb-3">
        <Download className="w-4 h-4 text-primary" />
        <h3 className="font-bold text-sm">Export</h3>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {exports.map(e => (
          <button
            key={e.label}
            onClick={e.action}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border hover:bg-muted/50 transition-colors text-sm font-bold"
          >
            <e.icon className="w-4 h-4 text-muted-foreground" />
            {e.label}
          </button>
        ))}
      </div>
    </div>
  );
}

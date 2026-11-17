import { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, FileJson, FileText, Zap } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { motion } from 'framer-motion';
import { ImportPreview } from './ImportPreview';
import { UrlImport } from './UrlImport';
import { GoogleSheetsImport } from './GoogleSheetsImport';

interface FileUploadProps {
  onDataLoaded: (data: Record<string, unknown>[], fileName: string, source?: string, sourceUrl?: string) => void;
}

const SUPPORTED_FORMATS = [
  { ext: '.csv', icon: FileSpreadsheet, label: 'CSV' },
  { ext: '.xlsx', icon: FileSpreadsheet, label: 'Excel' },
  { ext: '.json', icon: FileJson, label: 'JSON' },
  { ext: '.tsv', icon: FileText, label: 'TSV' },
];

export function FileUpload({ onDataLoaded }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<Record<string, unknown>[] | null>(null);
  const [parsedFileName, setParsedFileName] = useState('');

  const processFile = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();

    try {
      if (ext === 'csv' || ext === 'tsv') {
        const text = await file.text();
        const result = Papa.parse(text, { header: true, skipEmptyLines: true, delimiter: ext === 'tsv' ? '\t' : undefined });
        if (result.errors.length > 0) console.warn('Parse warnings:', result.errors);
        setParsedData(result.data as Record<string, unknown>[]);
        setParsedFileName(file.name);
      } else if (ext === 'xlsx' || ext === 'xls') {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer);
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet) as Record<string, unknown>[];
        setParsedData(data);
        setParsedFileName(file.name);
      } else if (ext === 'json') {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const data = Array.isArray(parsed) ? parsed : [parsed];
        setParsedData(data as Record<string, unknown>[]);
        setParsedFileName(file.name);
      } else {
        setError(`Unsupported format: .${ext}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse file');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleConfirm = useCallback((selectedData: Record<string, unknown>[]) => {
    onDataLoaded(selectedData, parsedFileName);
    setParsedData(null);
    setParsedFileName('');
  }, [onDataLoaded, parsedFileName]);

  const handleCancel = useCallback(() => {
    setParsedData(null);
    setParsedFileName('');
  }, []);

  // Show preview step if data is parsed
  if (parsedData) {
    return (
      <ImportPreview
        data={parsedData}
        fileName={parsedFileName}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-2xl mx-auto">
      <div
        className={`drop-zone ${isDragging ? 'active' : ''} ${isLoading ? 'opacity-60 pointer-events-none' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input type="file" id="file-upload" className="hidden" accept=".csv,.xlsx,.xls,.json,.tsv" onChange={handleFileInput} />
        <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-5">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center relative" style={{ background: 'var(--gradient-neon)', boxShadow: 'var(--shadow-neon)' }}>
            <Upload className="w-8 h-8 text-primary-foreground" />
            <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-card border-2 border-border flex items-center justify-center" style={{ boxShadow: 'var(--shadow-neon-magenta)' }}>
              <Zap className="w-3.5 h-3.5 text-accent" />
            </div>
          </div>
          <div>
            <p className="text-foreground font-bold text-lg tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
              {isLoading ? 'Processing your data...' : 'Drop your dataset here'}
            </p>
            <p className="text-muted-foreground text-sm mt-1.5">or click to browse files</p>
          </div>
          <div className="flex gap-2 mt-1">
            {SUPPORTED_FORMATS.map(f => (
              <span key={f.ext} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted/80 text-muted-foreground text-xs font-bold border border-border/50 hover:border-primary/20 transition-colors">
                <f.icon className="w-3 h-3" /> {f.label}
              </span>
            ))}
          </div>
        </label>
      </div>
      {error && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-destructive text-sm mt-4 text-center font-bold">
          {error}
        </motion.p>
      )}

      {/* Divider */}
      <div className="flex items-center gap-4 my-6">
        <div className="flex-1 h-px bg-border/60" />
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">or</span>
        <div className="flex-1 h-px bg-border/60" />
      </div>

      {/* URL Import */}
      <div className="p-4 rounded-xl border border-border/50 bg-card/50">
        <UrlImport onDataLoaded={onDataLoaded} />
      </div>

      {/* Divider */}
      <div className="flex items-center gap-4 my-6">
        <div className="flex-1 h-px bg-border/60" />
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">or</span>
        <div className="flex-1 h-px bg-border/60" />
      </div>

      {/* Google Sheets Import */}
      <div className="p-4 rounded-xl border border-border/50 bg-card/50">
        <GoogleSheetsImport onDataLoaded={onDataLoaded} />
      </div>
    </motion.div>
  );
}

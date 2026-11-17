import { useState, useCallback } from 'react';
import { Link, Loader2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ImportPreview } from './ImportPreview';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { supabase } from '@/integrations/supabase/client';

interface UrlImportProps {
  onDataLoaded: (data: Record<string, unknown>[], fileName: string, source?: string, sourceUrl?: string) => void;
}

function detectFormat(url: string): string | null {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    if (pathname.endsWith('.csv')) return 'csv';
    if (pathname.endsWith('.tsv')) return 'tsv';
    if (pathname.endsWith('.json')) return 'json';
    if (pathname.endsWith('.xlsx') || pathname.endsWith('.xls')) return 'xlsx';
    return null;
  } catch {
    return null;
  }
}

async function fetchWithProxy(url: string): Promise<Response> {
  // Try direct fetch first
  try {
    const res = await fetch(url);
    if (res.ok) return res;
  } catch {
    // CORS or network error — fall through to proxy
  }

  // Fall back to edge function proxy
  const { data, error } = await supabase.functions.invoke('fetch-dataset', {
    body: { url },
  });

  if (error) throw new Error(error.message || 'Proxy fetch failed');

  // supabase.functions.invoke returns parsed data
  // We need to handle different response types
  if (typeof data === 'string') {
    return new Response(data);
  }
  if (data instanceof ArrayBuffer || data instanceof Blob) {
    return new Response(data);
  }
  // If it's already parsed JSON from the edge function error response
  if (data?.error) {
    throw new Error(data.error);
  }
  // Return as text
  return new Response(typeof data === 'object' ? JSON.stringify(data) : String(data));
}

export function UrlImport({ onDataLoaded }: UrlImportProps) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<Record<string, unknown>[] | null>(null);
  const [parsedFileName, setParsedFileName] = useState('');

  const handleLoad = useCallback(async () => {
    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    try {
      new URL(url);
    } catch {
      setError('Invalid URL format');
      return;
    }

    const format = detectFormat(url);
    if (!format) {
      setError('Unsupported format. URL must end with .csv, .tsv, .json, or .xlsx');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetchWithProxy(url);
      const fileName = url.split('/').pop() || `dataset.${format}`;

      if (format === 'csv' || format === 'tsv') {
        const text = await response.text();
        const result = Papa.parse(text, {
          header: true,
          skipEmptyLines: true,
          delimiter: format === 'tsv' ? '\t' : undefined,
        });
        if (result.data.length === 0) throw new Error('No data found in file');
        setParsedData(result.data as Record<string, unknown>[]);
        setParsedFileName(fileName);
      } else if (format === 'json') {
        const text = await response.text();
        const parsed = JSON.parse(text);
        const data = Array.isArray(parsed) ? parsed : [parsed];
        if (data.length === 0) throw new Error('No data found in file');
        setParsedData(data as Record<string, unknown>[]);
        setParsedFileName(fileName);
      } else if (format === 'xlsx') {
        const buffer = await response.arrayBuffer();
        const wb = XLSX.read(buffer);
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet) as Record<string, unknown>[];
        if (data.length === 0) throw new Error('No data found in file');
        setParsedData(data);
        setParsedFileName(fileName);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dataset');
    } finally {
      setIsLoading(false);
    }
  }, [url]);

  const handleConfirm = useCallback((selectedData: Record<string, unknown>[]) => {
    onDataLoaded(selectedData, parsedFileName, 'url', url);
    setParsedData(null);
    setParsedFileName('');
    setUrl('');
  }, [onDataLoaded, parsedFileName, url]);

  const handleCancel = useCallback(() => {
    setParsedData(null);
    setParsedFileName('');
  }, []);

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
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Link className="w-4 h-4 text-primary" />
        Import from URL
      </div>
      <div className="flex gap-2">
        <Input
          placeholder="https://example.com/dataset.csv"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(null); }}
          className="flex-1 bg-muted/50 border-border/50"
          disabled={isLoading}
        />
        <Button onClick={handleLoad} disabled={isLoading || !url.trim()} size="sm" className="shrink-0">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {isLoading ? 'Loading...' : 'Load Dataset'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Supports .csv, .tsv, .json, .xlsx files</p>
      {error && <p className="text-sm text-destructive font-medium">{error}</p>}
    </div>
  );
}

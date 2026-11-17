import { useState, useCallback } from 'react';
import { Sheet, Loader2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ImportPreview } from './ImportPreview';
import Papa from 'papaparse';
import { supabase } from '@/integrations/supabase/client';

interface GoogleSheetsImportProps {
  onDataLoaded: (data: Record<string, unknown>[], fileName: string, source?: string, sourceUrl?: string) => void;
}

function extractSheetId(url: string): string | null {
  const match = url.match(/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

export function GoogleSheetsImport({ onDataLoaded }: GoogleSheetsImportProps) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<Record<string, unknown>[] | null>(null);
  const [parsedFileName, setParsedFileName] = useState('');

  const handleLoad = useCallback(async () => {
    if (!url.trim()) {
      setError('Please enter a Google Sheets URL');
      return;
    }

    const sheetId = extractSheetId(url);
    if (!sheetId) {
      setError('Invalid Google Sheets URL. Expected format: https://docs.google.com/spreadsheets/d/{id}/...');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;

      // Use proxy since Google blocks direct browser fetch
      const { data, error: fnError } = await supabase.functions.invoke('fetch-dataset', {
        body: { url: csvUrl },
      });

      if (fnError) throw new Error(fnError.message || 'Failed to fetch sheet');
      if (typeof data === 'object' && data?.error) throw new Error(data.error);

      const csvText = typeof data === 'string' ? data : String(data);

      const result = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
      });

      if (result.data.length === 0) {
        throw new Error('No data found in sheet. Make sure the sheet is publicly accessible.');
      }

      setParsedData(result.data as Record<string, unknown>[]);
      setParsedFileName(`google-sheet-${sheetId.slice(0, 8)}.csv`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load sheet';
      if (msg.includes('403') || msg.includes('401')) {
        setError('Sheet is not accessible. Make sure it is shared as "Anyone with the link can view".');
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  }, [url]);

  const handleConfirm = useCallback((selectedData: Record<string, unknown>[]) => {
    onDataLoaded(selectedData, parsedFileName, 'google-sheets', url);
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
        <Sheet className="w-4 h-4 text-accent" />
        Import Google Sheet
      </div>
      <div className="flex gap-2">
        <Input
          placeholder="https://docs.google.com/spreadsheets/d/..."
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(null); }}
          className="flex-1 bg-muted/50 border-border/50"
          disabled={isLoading}
        />
        <Button onClick={handleLoad} disabled={isLoading || !url.trim()} size="sm" className="shrink-0">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {isLoading ? 'Loading...' : 'Load Sheet'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Sheet must be shared as "Anyone with the link can view"</p>
      {error && <p className="text-sm text-destructive font-medium">{error}</p>}
    </div>
  );
}

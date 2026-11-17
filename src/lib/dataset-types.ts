export interface DatasetColumn {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'mixed';
  missingCount: number;
  uniqueCount: number;
  stats?: {
    mean?: number;
    median?: number;
    stdDev?: number;
    min?: number;
    max?: number;
  };
}

export interface DatasetIssue {
  type: 'missing' | 'duplicate' | 'outlier' | 'inconsistent' | 'empty_column' | 'special_chars' | 'type_mismatch';
  severity: 'high' | 'medium' | 'low';
  column?: string;
  count: number;
  description: string;
}

export interface CleaningStep {
  id: string;
  action: string;
  description: string;
  column?: string;
  params?: Record<string, unknown>;
  timestamp: number;
}

export interface DatasetVersion {
  id: string;
  label: string;
  data: Record<string, unknown>[];
  columns: DatasetColumn[];
  timestamp: number;
}

export type DatasetSource = 'file' | 'url' | 'google-sheets';

export interface DatasetState {
  name: string;
  data: Record<string, unknown>[];
  columns: DatasetColumn[];
  issues: DatasetIssue[];
  pipeline: CleaningStep[];
  versions: DatasetVersion[];
  qualityScore: number;
  source?: DatasetSource;
  sourceUrl?: string;
  importTime?: number;
}

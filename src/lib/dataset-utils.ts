import type { DatasetColumn, DatasetIssue } from './dataset-types';

export function detectColumnType(values: unknown[]): DatasetColumn['type'] {
  const nonNull = values.filter(v => v !== null && v !== undefined && v !== '');
  if (nonNull.length === 0) return 'string';

  let numCount = 0, boolCount = 0, dateCount = 0;
  for (const v of nonNull) {
    const s = String(v).trim();
    if (s === 'true' || s === 'false') { boolCount++; continue; }
    if (!isNaN(Number(s)) && s !== '') { numCount++; continue; }
    if (!isNaN(Date.parse(s)) && s.length > 4) { dateCount++; continue; }
  }
  const total = nonNull.length;
  if (numCount / total > 0.8) return 'number';
  if (boolCount / total > 0.8) return 'boolean';
  if (dateCount / total > 0.5) return 'date';
  if (numCount + boolCount + dateCount > 0 && numCount / total < 0.5) return 'mixed';
  return 'string';
}

export function analyzeColumns(data: Record<string, unknown>[]): DatasetColumn[] {
  if (data.length === 0) return [];

  const keys = Array.from(
    data.reduce((allKeys, row) => {
      Object.keys(row).forEach((key) => allKeys.add(key));
      return allKeys;
    }, new Set<string>())
  );

  return keys.map(name => {
    const values = data.map(row => row[name]);
    const type = detectColumnType(values);
    const missingCount = values.filter(v => v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v))).length;
    const uniqueValues = new Set(values.filter(v => v !== null && v !== undefined && v !== ''));
    const col: DatasetColumn = { name, type, missingCount, uniqueCount: uniqueValues.size };

    if (type === 'number') {
      const nums = values.map(v => Number(v)).filter(n => !isNaN(n));
      if (nums.length > 0) {
        const sorted = [...nums].sort((a, b) => a - b);
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        const median = sorted.length % 2 === 0
          ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
          : sorted[Math.floor(sorted.length / 2)];
        const variance = nums.reduce((sum, n) => sum + (n - mean) ** 2, 0) / nums.length;
        col.stats = { mean, median, stdDev: Math.sqrt(variance), min: sorted[0], max: sorted[sorted.length - 1] };
      }
    }
    return col;
  });
}

export function cloneDataset(data: Record<string, unknown>[]): Record<string, unknown>[] {
  return data.map((row) => ({ ...row }));
}

export function detectIssues(data: Record<string, unknown>[], columns: DatasetColumn[]): DatasetIssue[] {
  const issues: DatasetIssue[] = [];

  // Missing values
  columns.forEach(col => {
    if (col.missingCount > 0) {
      const pct = ((col.missingCount / data.length) * 100).toFixed(1);
      issues.push({
        type: 'missing',
        severity: col.missingCount / data.length > 0.3 ? 'high' : col.missingCount / data.length > 0.1 ? 'medium' : 'low',
        column: col.name,
        count: col.missingCount,
        description: `${col.missingCount} missing values (${pct}%) in "${col.name}"`,
      });
    }
  });

  // Duplicates
  const serialized = data.map(r => JSON.stringify(r));
  const dupeCount = serialized.length - new Set(serialized).size;
  if (dupeCount > 0) {
    issues.push({
      type: 'duplicate',
      severity: dupeCount / data.length > 0.1 ? 'high' : 'medium',
      count: dupeCount,
      description: `${dupeCount} duplicate rows detected`,
    });
  }

  // Empty columns
  columns.forEach(col => {
    if (col.missingCount === data.length) {
      issues.push({ type: 'empty_column', severity: 'high', column: col.name, count: 1, description: `Column "${col.name}" is entirely empty` });
    }
  });

  // Outliers (IQR)
  columns.forEach(col => {
    if (col.type === 'number' && col.stats) {
      const nums = data.map(r => Number(r[col.name])).filter(n => !isNaN(n));
      const sorted = [...nums].sort((a, b) => a - b);
      const q1 = sorted[Math.floor(sorted.length * 0.25)];
      const q3 = sorted[Math.floor(sorted.length * 0.75)];
      const iqr = q3 - q1;
      const outliers = nums.filter(n => n < q1 - 1.5 * iqr || n > q3 + 1.5 * iqr).length;
      if (outliers > 0) {
        issues.push({ type: 'outlier', severity: outliers / nums.length > 0.05 ? 'high' : 'low', column: col.name, count: outliers, description: `${outliers} outliers in "${col.name}" (IQR method)` });
      }
    }
  });

  // Special characters in text columns
  columns.forEach(col => {
    if (col.type === 'string') {
      const specialCount = data.filter(r => {
        const v = String(r[col.name] ?? '');
        return /[^\w\s.,'-]/i.test(v) && v !== '';
      }).length;
      if (specialCount > data.length * 0.1) {
        issues.push({ type: 'special_chars', severity: 'low', column: col.name, count: specialCount, description: `${specialCount} values with special characters in "${col.name}"` });
      }
    }
  });

  return issues;
}

export function calculateQualityScore(data: Record<string, unknown>[], columns: DatasetColumn[], issues: DatasetIssue[]): number {
  if (data.length === 0 || columns.length === 0) return 0;
  const totalCells = data.length * columns.length;
  const missingCells = columns.reduce((s, c) => s + c.missingCount, 0);
  const completeness = 1 - missingCells / totalCells;

  const serialized = data.map(r => JSON.stringify(r));
  const uniqueness = new Set(serialized).size / serialized.length;

  const highIssues = issues.filter(i => i.severity === 'high').length;
  const medIssues = issues.filter(i => i.severity === 'medium').length;
  const consistency = Math.max(0, 1 - (highIssues * 0.15 + medIssues * 0.05));

  return Math.round((completeness * 40 + uniqueness * 30 + consistency * 30));
}

export function applyMissingValueFix(
  data: Record<string, unknown>[],
  column: string,
  method: string,
  customValue?: unknown
): Record<string, unknown>[] {
  const colData = analyzeColumns(data).find(c => c.name === column);
  return data.map(row => {
    const v = row[column];
    if (v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) {
      let replacement: unknown = v;
      switch (method) {
        case 'zero': replacement = 0; break;
        case 'mean': replacement = colData?.stats?.mean ?? 0; break;
        case 'median': replacement = colData?.stats?.median ?? 0; break;
        case 'mode': {
          const counts = new Map<string, number>();
          data.forEach(r => { const val = String(r[column] ?? ''); if (val) counts.set(val, (counts.get(val) ?? 0) + 1); });
          let maxCount = 0; let modeVal = '';
          counts.forEach((c, v) => { if (c > maxCount) { maxCount = c; modeVal = v; } });
          replacement = colData?.type === 'number' ? Number(modeVal) : modeVal;
          break;
        }
        case 'custom': replacement = customValue; break;
        case 'ffill': {
          const idx = data.indexOf(row);
          for (let i = idx - 1; i >= 0; i--) {
            const pv = data[i][column];
            if (pv !== null && pv !== undefined && pv !== '') { replacement = pv; break; }
          }
          break;
        }
        case 'bfill': {
          const idx = data.indexOf(row);
          for (let i = idx + 1; i < data.length; i++) {
            const nv = data[i][column];
            if (nv !== null && nv !== undefined && nv !== '') { replacement = nv; break; }
          }
          break;
        }
        case 'delete': return null as unknown as Record<string, unknown>;
      }
      return { ...row, [column]: replacement };
    }
    return row;
  }).filter(Boolean) as Record<string, unknown>[];
}

export function removeDuplicates(data: Record<string, unknown>[], keep: 'first' | 'last' = 'first', columns?: string[]): Record<string, unknown>[] {
  const seen = new Map<string, number>();
  const result: Record<string, unknown>[] = [];

  data.forEach((row, idx) => {
    const key = columns ? JSON.stringify(columns.map(c => row[c])) : JSON.stringify(row);
    if (keep === 'first') {
      if (!seen.has(key)) { seen.set(key, idx); result.push(row); }
    } else {
      seen.set(key, idx);
    }
  });

  if (keep === 'last') {
    const keepIndices = new Set(seen.values());
    return data.filter((_, idx) => keepIndices.has(idx));
  }
  return result;
}

export function cleanText(data: Record<string, unknown>[], column: string, method: string): Record<string, unknown>[] {
  return data.map(row => {
    let v = String(row[column] ?? '');
    switch (method) {
      case 'lowercase': v = v.toLowerCase(); break;
      case 'uppercase': v = v.toUpperCase(); break;
      case 'trim_spaces': v = v.replace(/\s+/g, ' ').trim(); break;
      case 'remove_special': v = v.replace(/[^\w\s]/gi, ''); break;
    }
    return { ...row, [column]: v };
  });
}

export function removeOutliers(data: Record<string, unknown>[], column: string, method: 'remove' | 'median' | 'cap'): Record<string, unknown>[] {
  const nums = data.map(r => Number(r[column])).filter(n => !isNaN(n));
  const sorted = [...nums].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;
  const median = sorted[Math.floor(sorted.length / 2)];

  return data.map(row => {
    const n = Number(row[column]);
    if (isNaN(n)) return row;
    if (n < lower || n > upper) {
      if (method === 'remove') return null as unknown as Record<string, unknown>;
      if (method === 'median') return { ...row, [column]: median };
      if (method === 'cap') return { ...row, [column]: Math.max(lower, Math.min(upper, n)) };
    }
    return row;
  }).filter(Boolean) as Record<string, unknown>[];
}

// DropNA functions
function isMissing(v: unknown): boolean {
  return v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v));
}

export function dropNARows(
  data: Record<string, unknown>[],
  mode: 'any' | 'all' | 'subset',
  subsetColumns?: string[],
  threshold?: number
): Record<string, unknown>[] {
  if (data.length === 0) return data;
  const allCols = Object.keys(data[0]);

  return data.filter(row => {
    const cols = mode === 'subset' && subsetColumns?.length ? subsetColumns : allCols;
    const missingCount = cols.filter(c => isMissing(row[c])).length;
    const nonNullCount = cols.length - missingCount;

    if (threshold !== undefined) return nonNullCount >= threshold;
    if (mode === 'all') return missingCount < cols.length;
    return missingCount === 0; // 'any' or 'subset'
  });
}

export function dropNAColumns(
  data: Record<string, unknown>[],
  mode: 'any' | 'all' | 'threshold',
  thresholdPct?: number
): Record<string, unknown>[] {
  if (data.length === 0) return data;
  const allCols = Object.keys(data[0]);
  const dropCols = allCols.filter(col => {
    const missingCount = data.filter(r => isMissing(r[col])).length;
    const missingPct = (missingCount / data.length) * 100;
    if (mode === 'all') return missingCount === data.length;
    if (mode === 'threshold') return missingPct > (thresholdPct ?? 50);
    return missingCount > 0; // 'any'
  });
  return data.map(row => {
    const newRow: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      if (!dropCols.includes(k)) newRow[k] = v;
    }
    return newRow;
  });
}

export function generatePandasCode(pipeline: { action: string; description: string; column?: string; params?: Record<string, unknown> }[]): string {
  const lines = ['import pandas as pd', '', '# Load dataset', 'df = pd.read_csv("your_dataset.csv")', ''];
  pipeline.forEach((step, i) => {
    lines.push(`# Step ${i + 1}: ${step.description}`);
    switch (step.action) {
      case 'fix_missing':
        if (step.params?.method === 'zero') lines.push(`df["${step.column}"].fillna(0, inplace=True)`);
        else if (step.params?.method === 'mean') lines.push(`df["${step.column}"].fillna(df["${step.column}"].mean(), inplace=True)`);
        else if (step.params?.method === 'median') lines.push(`df["${step.column}"].fillna(df["${step.column}"].median(), inplace=True)`);
        else if (step.params?.method === 'delete') lines.push(`df.dropna(subset=["${step.column}"], inplace=True)`);
        else if (step.params?.method === 'ffill') lines.push(`df["${step.column}"].fillna(method='ffill', inplace=True)`);
        else if (step.params?.method === 'bfill') lines.push(`df["${step.column}"].fillna(method='bfill', inplace=True)`);
        break;
      case 'remove_duplicates':
        lines.push(`df.drop_duplicates(keep="${step.params?.keep ?? 'first'}", inplace=True)`);
        break;
      case 'clean_text':
        if (step.params?.method === 'lowercase') lines.push(`df["${step.column}"] = df["${step.column}"].str.lower()`);
        else if (step.params?.method === 'uppercase') lines.push(`df["${step.column}"] = df["${step.column}"].str.upper()`);
        else if (step.params?.method === 'trim_spaces') lines.push(`df["${step.column}"] = df["${step.column}"].str.strip()`);
        break;
      case 'remove_outliers':
        lines.push(`Q1 = df["${step.column}"].quantile(0.25)`);
        lines.push(`Q3 = df["${step.column}"].quantile(0.75)`);
        lines.push(`IQR = Q3 - Q1`);
        if (step.params?.method === 'remove') lines.push(`df = df[(df["${step.column}"] >= Q1 - 1.5*IQR) & (df["${step.column}"] <= Q3 + 1.5*IQR)]`);
        break;
      case 'rename_column':
        lines.push(`df.rename(columns={"${step.params?.oldName}": "${step.params?.newName}"}, inplace=True)`);
        break;
      case 'delete_column':
        lines.push(`df.drop(columns=["${step.column}"], inplace=True)`);
        break;
      case 'rename_row_values':
        lines.push(`df["${step.column}"] = df["${step.column}"].replace("${step.params?.oldValue}", "${step.params?.newValue}")`);
        break;
      case 'dropna_rows':
        if (step.params?.threshold) lines.push(`df.dropna(thresh=${step.params.threshold}, inplace=True)`);
        else if (step.params?.mode === 'all') lines.push(`df.dropna(how='all', inplace=True)`);
        else if (step.params?.mode === 'subset' && step.params?.subsetColumns) lines.push(`df.dropna(subset=${JSON.stringify(step.params.subsetColumns)}, inplace=True)`);
        else lines.push(`df.dropna(how='any', inplace=True)`);
        break;
      case 'dropna_cols':
        if (step.params?.mode === 'all') lines.push(`df.dropna(axis=1, how='all', inplace=True)`);
        else if (step.params?.mode === 'threshold') lines.push(`threshold = len(df) * ${(step.params?.thresholdPct as number ?? 50) / 100}\ndf = df.loc[:, df.isnull().sum() <= threshold]`);
        else lines.push(`df.dropna(axis=1, how='any', inplace=True)`);
        break;
      default:
        lines.push(`# ${step.description}`);
    }
    lines.push('');
  });
  lines.push('# Export cleaned dataset');
  lines.push('df.to_csv("cleaned_dataset.csv", index=False)');
  return lines.join('\n');
}

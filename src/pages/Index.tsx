import { useState, useCallback } from 'react';
import { AppSidebar, type SidebarTab } from '@/components/AppSidebar';
import { FileUpload } from '@/components/FileUpload';
import { DatasetOverview } from '@/components/DatasetOverview';
import { DataTable } from '@/components/DataTable';
import { IssuesPanel } from '@/components/IssuesPanel';
import { CleaningTools } from '@/components/CleaningTools';

import { PipelinePanel } from '@/components/PipelinePanel';
import { ExportPanel } from '@/components/ExportPanel';
import { ProfilingPanel } from '@/components/ProfilingPanel';
import { VisualizationPanel } from '@/components/VisualizationPanel';
import { VersionHistory } from '@/components/VersionHistory';
import { BeforeAfterPreview } from '@/components/BeforeAfterPreview';
import { AIChatPanel, type ParsedAction } from '@/components/AIChatPanel';
import { analyzeColumns, detectIssues, calculateQualityScore, applyMissingValueFix, removeDuplicates, cleanText, removeOutliers, dropNARows, dropNAColumns, cloneDataset } from '@/lib/dataset-utils';
import type { DatasetColumn, DatasetIssue, CleaningStep, DatasetVersion, DatasetSource } from '@/lib/dataset-types';
import { motion } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from 'sonner';

const Index = () => {
  const isMobile = useIsMobile();
  const [tab, setTab] = useState<SidebarTab>('upload');
  const [fileName, setFileName] = useState('');
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [columns, setColumns] = useState<DatasetColumn[]>([]);
  const [issues, setIssues] = useState<DatasetIssue[]>([]);
  const [qualityScore, setQualityScore] = useState(0);
  const [pipeline, setPipeline] = useState<CleaningStep[]>([]);
  const [versions, setVersions] = useState<DatasetVersion[]>([]);
  const [datasetSource, setDatasetSource] = useState<DatasetSource>('file');
  const [datasetUrl, setDatasetUrl] = useState<string | undefined>();
  const [importTime, setImportTime] = useState<number | undefined>();

  // Before/after preview state
  const [pendingData, setPendingData] = useState<Record<string, unknown>[] | null>(null);
  const [pendingDesc, setPendingDesc] = useState('');

  const refreshAnalysis = useCallback((d: Record<string, unknown>[]) => {
    const cols = analyzeColumns(d);
    const iss = detectIssues(d, cols);
    const score = calculateQualityScore(d, cols, iss);
    setColumns(cols);
    setIssues(iss);
    setQualityScore(score);
  }, []);

  const handleDataLoaded = useCallback((newData: Record<string, unknown>[], name: string, source?: string, sourceUrl?: string) => {
    const snapshot = cloneDataset(newData);
    setData(snapshot);
    setFileName(name);
    setDatasetSource((source as DatasetSource) || 'file');
    setDatasetUrl(sourceUrl);
    setImportTime(Date.now());
    refreshAnalysis(snapshot);
    setPipeline([]);
    setVersions([{ id: crypto.randomUUID(), label: 'Raw dataset', data: cloneDataset(snapshot), columns: analyzeColumns(snapshot), timestamp: Date.now() }]);
    setTab('overview');
  }, [refreshAnalysis]);

  const applyStep = useCallback((step: Omit<CleaningStep, 'id' | 'timestamp'>) => {
    const workingData = cloneDataset(data);
    let newData = workingData;

    switch (step.action) {
      case 'fix_missing':
        newData = applyMissingValueFix(workingData, step.column!, step.params?.method as string, step.params?.value);
        break;
      case 'remove_duplicates':
        newData = removeDuplicates(workingData, step.params?.keep as 'first' | 'last');
        break;
      case 'clean_text':
        newData = cleanText(workingData, step.column!, step.params?.method as string);
        break;
      case 'remove_outliers':
        newData = removeOutliers(workingData, step.column!, step.params?.method as 'remove' | 'median' | 'cap');
        break;
      case 'rename_column': {
        const oldName = step.params?.oldName as string;
        const newName = step.params?.newName as string;
        newData = workingData.map(row => {
          const newRow: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(row)) {
            newRow[k === oldName ? newName : k] = v;
          }
          return newRow;
        });
        break;
      }
      case 'delete_column':
        newData = workingData.map(row => {
          const newRow = { ...row };
          delete newRow[step.column!];
          return newRow;
        });
        break;
      case 'rename_row_values': {
        const oldVal = String(step.params?.oldValue ?? '');
        const newVal = String(step.params?.newValue ?? '');
        const col = step.column!;
        newData = workingData.map(row => {
          if (String(row[col]) === oldVal) return { ...row, [col]: newVal };
          return row;
        });
        break;
      }
      case 'dropna_rows':
        newData = dropNARows(
          workingData,
          step.params?.mode as 'any' | 'all' | 'subset',
          step.params?.subsetColumns as string[] | undefined,
          step.params?.threshold as number | undefined
        );
        break;
      case 'dropna_cols':
        newData = dropNAColumns(
          workingData,
          step.params?.mode as 'any' | 'all' | 'threshold',
          step.params?.thresholdPct as number | undefined
        );
        break;
    }

    setPendingData(cloneDataset(newData));
    setPendingDesc(step.description);
  }, [data]);

  const confirmChange = useCallback(() => {
    if (!pendingData) return;
    const committedData = cloneDataset(pendingData);
    setData(committedData);
    refreshAnalysis(committedData);
    const stepId = crypto.randomUUID();
    const newStep: CleaningStep = { id: stepId, action: pendingDesc, description: pendingDesc, timestamp: Date.now() };
    setPipeline(prev => [...prev, newStep]);
    setVersions(prev => [...prev, { id: stepId, label: pendingDesc, data: cloneDataset(committedData), columns: analyzeColumns(committedData), timestamp: Date.now() }]);
    setPendingData(null);
    setPendingDesc('');
  }, [pendingData, pendingDesc, refreshAnalysis]);

  const cancelChange = useCallback(() => {
    setPendingData(null);
    setPendingDesc('');
  }, []);

  const removeStep = useCallback((id: string) => {
    setPipeline(prev => prev.filter(s => s.id !== id));
  }, []);

  const clearPipeline = useCallback(() => setPipeline([]), []);

  const restoreVersion = useCallback((version: DatasetVersion) => {
    const restoredData = cloneDataset(version.data);
    setData(restoredData);
    refreshAnalysis(restoredData);
    setVersions(prev => {
      // Don't restore if it's already the current (last) version
      if (prev.length > 0 && version.id === prev[prev.length - 1].id) return prev;
      return [...prev, {
        id: crypto.randomUUID(),
        label: `Restored: ${version.label}`,
        data: cloneDataset(restoredData),
        columns: analyzeColumns(restoredData),
        timestamp: Date.now(),
      }];
    });
    setPipeline([]);
    setPendingData(null);
    setPendingDesc('');
    toast.success(`Restored to "${version.label}"`);
    setTab('overview');
  }, [refreshAnalysis]);

  const handleAIAction = useCallback((parsed: ParsedAction) => {
    const step = {
      action: parsed.action,
      description: parsed.description || parsed.action,
      column: parsed.column,
      params: parsed.params,
    };

    // Apply directly without confirmation for AI actions
    const workingData = cloneDataset(data);
    let newData = workingData;

    switch (step.action) {
      case 'fix_missing':
        newData = applyMissingValueFix(workingData, step.column!, step.params?.method as string, step.params?.value);
        break;
      case 'remove_duplicates':
        newData = removeDuplicates(workingData, step.params?.keep as 'first' | 'last');
        break;
      case 'clean_text':
        newData = cleanText(workingData, step.column!, step.params?.method as string);
        break;
      case 'remove_outliers':
        newData = removeOutliers(workingData, step.column!, step.params?.method as 'remove' | 'median' | 'cap');
        break;
      case 'rename_column': {
        const oldName = step.params?.oldName as string;
        const newName = step.params?.newName as string;
        newData = workingData.map(row => {
          const newRow: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(row)) {
            newRow[k === oldName ? newName : k] = v;
          }
          return newRow;
        });
        break;
      }
      case 'delete_column':
        newData = workingData.map(row => {
          const newRow = { ...row };
          delete newRow[step.column!];
          return newRow;
        });
        break;
      case 'rename_row_values': {
        const oldVal = String(step.params?.oldValue ?? '');
        const newVal = String(step.params?.newValue ?? '');
        const col = step.column!;
        newData = workingData.map(row => {
          if (String(row[col]) === oldVal) return { ...row, [col]: newVal };
          return row;
        });
        break;
      }
      case 'dropna_rows':
        newData = dropNARows(
          workingData,
          step.params?.mode as 'any' | 'all' | 'subset',
          step.params?.subsetColumns as string[] | undefined,
          step.params?.threshold as number | undefined
        );
        break;
      case 'dropna_cols':
        newData = dropNAColumns(
          workingData,
          step.params?.mode as 'any' | 'all' | 'threshold',
          step.params?.thresholdPct as number | undefined
        );
        break;
    }

    const committedData = cloneDataset(newData);
    setData(committedData);
    refreshAnalysis(committedData);
    const stepId = crypto.randomUUID();
    const desc = step.description;
    const newStep: CleaningStep = { id: stepId, action: desc, description: desc, timestamp: Date.now() };
    setPipeline(prev => [...prev, newStep]);
    setVersions(prev => [...prev, { id: stepId, label: desc, data: cloneDataset(committedData), columns: analyzeColumns(committedData), timestamp: Date.now() }]);
    setPendingData(null);
    setPendingDesc('');
    toast.success(`Applied: ${desc}`);
  }, [data, refreshAnalysis]);

  const hasDataset = data.length > 0;

  const renderCenter = () => {
    if (!hasDataset) {
      return (
        <div className="flex items-center justify-center h-full">
          <FileUpload onDataLoaded={handleDataLoaded} />
        </div>
      );
    }

    switch (tab) {
      case 'upload':
        return (
          <div className="space-y-6">
            <FileUpload onDataLoaded={handleDataLoaded} />
            {hasDataset && (
              <div className="text-center text-sm text-muted-foreground">
                Current: <span className="font-semibold text-foreground">{fileName}</span> · {data.length} rows
              </div>
            )}
          </div>
        );
      case 'overview':
        return (
          <div className="space-y-4">
            <DatasetOverview rowCount={data.length} columns={columns} issues={issues} qualityScore={qualityScore} source={datasetSource} sourceUrl={datasetUrl} importTime={importTime} />
            <IssuesPanel issues={issues} />
            <DataTable data={data} columns={columns} />
          </div>
        );
      case 'cleaning':
        return (
          <div className="space-y-4">
            <CleaningTools columns={columns} onApply={applyStep} />
            {pendingData && (
              <BeforeAfterPreview
                beforeCount={data.length}
                afterCount={pendingData.length}
                beforeColCount={data.length > 0 ? Object.keys(data[0]).length : 0}
                afterColCount={pendingData.length > 0 ? Object.keys(pendingData[0]).length : 0}
                description={pendingDesc}
                onApply={confirmChange}
                onCancel={cancelChange}
              />
            )}
            <DataTable data={data} columns={columns} />
          </div>
        );
      case 'pipeline':
        return (
          <div className="space-y-4">
            <PipelinePanel steps={pipeline} onRemove={removeStep} onClear={clearPipeline} onApplyAll={() => {}} />
            <DataTable data={data} columns={columns} />
          </div>
        );
      case 'export':
        return (
          <div className="space-y-4">
            <ExportPanel data={data} pipeline={pipeline} fileName={fileName} />
            <DataTable data={data} columns={columns} />
          </div>
        );
      case 'versions':
        return (
          <div className="space-y-4">
            <VersionHistory versions={versions} currentVersionId={versions[versions.length - 1]?.id} onRestore={restoreVersion} />
            <DataTable data={data} columns={columns} />
          </div>
        );
      case 'profiling':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ProfilingPanel columns={columns} totalRows={data.length} />
              <IssuesPanel issues={issues} />
            </div>
            <DataTable data={data} columns={columns} />
          </div>
        );
      case 'visualize':
        return (
          <div className="space-y-4">
            <VisualizationPanel data={data} columns={columns} />
          </div>
        );
      default:
        return <DataTable data={data} columns={columns} />;
    }
  };

  return (
    <div className={`flex h-screen overflow-hidden bg-background ${isMobile ? 'flex-col' : ''}`}>
      <AppSidebar activeTab={tab} onTabChange={setTab} hasDataset={hasDataset} />
      <main className={`flex-1 overflow-y-auto p-4 sm:p-6 ${isMobile ? 'pt-16' : ''}`}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {renderCenter()}
        </motion.div>
      </main>




      {hasDataset && (
        <AIChatPanel
          columns={columns}
          issues={issues}
          rowCount={data.length}
          onAction={handleAIAction}
        />
      )}
    </div>
  );
};

export default Index;

'use client';

import { authFetch } from '@/lib/authFetch';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  UploadCloud, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertTriangle, 
  Download, 
  RefreshCw, 
  ArrowLeft, 
  Database,
  Layers,
  FileText,
  Clock,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';

interface ImportLog {
  id: string;
  import_category: string;
  file_name: string;
  total_rows: number;
  inserted_rows: number;
  updated_rows: number;
  failed_rows: number;
  status: string;
  created_at: string;
}

const TEMPLATES: Record<string, { label: string; filename: string; sampleCsv: string }> = {
  historical_cutoffs: {
    label: 'Historical Cutoffs (7-Decimal DTE)',
    filename: 'ttp_cutoffs_template.csv',
    sampleCsv: `choice_code,admission_year,cap_round,entrance_exam,merit_type,candidature_type,home_university,category,seat_type,closing_percentile,closing_merit_rank,source_document
310110110,2024,Round 1,MAH-MBA-CET,Maharashtra State,Type A,Mumbai University,OPEN,GOPENS,99.9876543,45,DTE Official Cutoff 2024
310110110,2024,Round 1,MAH-MBA-CET,Maharashtra State,Type A,Mumbai University,OBC,GOBCS,99.8512345,112,DTE Official Cutoff 2024
310110110,2024,Round 1,MAH-MBA-CET,Maharashtra State,Type A,Mumbai University,SC,GSCS,99.1234567,450,DTE Official Cutoff 2024
310210110,2024,Round 1,MAH-MBA-CET,Maharashtra State,Type A,Mumbai University,OPEN,GOPENS,99.7612345,180,DTE Official Cutoff 2024`,
  },
  colleges: {
    label: 'College Master Data',
    filename: 'ttp_colleges_template.csv',
    sampleCsv: `name,slug,city,state,type,highest_package,average_package,median_package,intake
Jamnalal Bajaj Institute of Management Studies,jbims-mumbai,Mumbai,Maharashtra,Government Aided,35.75,28.02,26.50,150
Sydenham Institute of Management Studies,simsree-mumbai,Mumbai,Maharashtra,Government,21.53,15.19,14.80,180
Prin. L. N. Welingkar Institute (WeSchool),welingkar-mumbai,Mumbai,Maharashtra,Private Autonomous,25.40,12.56,12.00,600`,
  },
};

export default function AdminDataImportPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('historical_cutoffs');
  const [file, setFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<any | null>(null);
  const [importLogs, setImportLogs] = useState<ImportLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const res = await authFetch('/api/admin/import');
      const data = await res.json();
      if (data.logs) setImportLogs(data.logs);
    } catch (e) {
      console.error('Failed to load logs:', e);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  const handleDownloadTemplate = () => {
    const tmpl = TEMPLATES[selectedCategory];
    if (!tmpl) return;
    const blob = new Blob([tmpl.sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', tmpl.filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      parseCsv(text);
    };
    reader.readAsText(f);
  };

  const parseCsv = (text: string) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return;

    const rawHeaders = lines[0].split(',').map((h) => h.trim());
    setHeaders(rawHeaders);

    const rows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const rowObj: any = {};
      rawHeaders.forEach((h, idx) => {
        rowObj[h] = cols[idx] !== undefined ? cols[idx] : '';
      });
      rows.push(rowObj);
    }
    setCsvPreview(rows);
  };

  const handleExecuteImport = async () => {
    if (!file || csvPreview.length === 0) return;
    setIsProcessing(true);
    setImportResult(null);

    try {
      const res = await authFetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          fileName: file.name,
          records: csvPreview,
          mode: 'upsert',
        }),
      });
      const data = await res.json();
      setImportResult(data);
      fetchLogs();
    } catch (err: any) {
      setImportResult({ error: err.message });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-28 pb-20 text-[#172126]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        {/* Breadcrumb & Navigation */}
        <div className="flex items-center gap-2 text-xs font-semibold text-[#556960] mb-4">
          <Link href="/admin" className="hover:text-[#123C35] flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Admin Control Centre</span>
          </Link>
          <span>/</span>
          <span className="text-[#123C35] font-bold">Data Import Centre</span>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4EDE6] text-[#123C35] text-xs font-bold uppercase tracking-wider mb-2">
              <Database className="w-3.5 h-3.5" />
              <span>Bulk Institutional Data Pipeline</span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#123C35] tracking-tight">
              Admin Data Import Centre
            </h1>
            <p className="text-sm text-[#556960] mt-1">
              Upload, validate, and bulk import 300+ colleges and 7-decimal CAP cutoffs without developer dependency.
            </p>
          </div>

          <button
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-xs font-bold text-[#123C35] shadow-xs self-start sm:self-auto transition-colors"
          >
            <Download className="w-4 h-4 text-[#123C35]" />
            <span>Download CSV Template</span>
          </button>
        </div>

        {/* Step 1: Category Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <button
            onClick={() => {
              setSelectedCategory('historical_cutoffs');
              setFile(null);
              setCsvPreview([]);
              setImportResult(null);
            }}
            className={`p-5 rounded-2xl text-left border transition-all ${
              selectedCategory === 'historical_cutoffs'
                ? 'bg-white border-[#123C35] shadow-md ring-2 ring-[#123C35]/10'
                : 'bg-white/70 border-[#E2DDD2] hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 rounded-xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center font-black">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              {selectedCategory === 'historical_cutoffs' && (
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#123C35] text-[#D9F36D]">
                  Active
                </span>
              )}
            </div>
            <h3 className="text-sm font-bold text-[#123C35]">Historical CAP Cutoffs</h3>
            <p className="text-xs text-[#556960] mt-1">
              7-decimal percentiles, choice codes, admission years (2023–2026), rounds, and seat types.
            </p>
          </button>

          <button
            onClick={() => {
              setSelectedCategory('colleges');
              setFile(null);
              setCsvPreview([]);
              setImportResult(null);
            }}
            className={`p-5 rounded-2xl text-left border transition-all ${
              selectedCategory === 'colleges'
                ? 'bg-white border-[#123C35] shadow-md ring-2 ring-[#123C35]/10'
                : 'bg-white/70 border-[#E2DDD2] hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 rounded-xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center font-black">
                <Layers className="w-5 h-5" />
              </div>
              {selectedCategory === 'colleges' && (
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#123C35] text-[#D9F36D]">
                  Active
                </span>
              )}
            </div>
            <h3 className="text-sm font-bold text-[#123C35]">Colleges & Placements Master</h3>
            <p className="text-xs text-[#556960] mt-1">
              Institutional names, slugs, city, highest/average CTCs, intake, and autonomous status.
            </p>
          </button>
        </div>

        {/* Step 2: File Upload Zone */}
        <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 sm:p-8 shadow-xs mb-8">
          <div className="border-2 border-dashed border-[#CCD8D0] rounded-2xl p-8 text-center hover:border-[#123C35] transition-colors relative">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="w-14 h-14 rounded-2xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="w-7 h-7" />
            </div>
            <h4 className="text-sm font-bold text-[#123C35]">
              {file ? file.name : 'Click or drag CSV file here to upload'}
            </h4>
            <p className="text-xs text-[#556960] mt-1">
              {file ? `${(file.size / 1024).toFixed(1)} KB • ${csvPreview.length} rows parsed` : 'Standard UTF-8 CSV format supported'}
            </p>
          </div>

          {/* Validation & Preview Table */}
          {csvPreview.length > 0 && (
            <div className="mt-6 pt-6 border-t border-[#EFECE4]">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#123C35]">
                  Preview ({csvPreview.length} records ready for import)
                </h4>
                <button
                  onClick={handleExecuteImport}
                  disabled={isProcessing}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#123C35] text-[#D9F36D] text-xs font-black hover:bg-[#0c2924] shadow-md transition-all disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Validating & Importing...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Execute Safe Import</span>
                    </>
                  )}
                </button>
              </div>

              {/* Table preview scrollable */}
              <div className="overflow-x-auto rounded-xl border border-[#E2DDD2] max-h-64">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-[#FAF8F5] text-[#556960] font-bold border-b border-[#E2DDD2] sticky top-0">
                    <tr>
                      <th className="p-2.5">#</th>
                      {headers.map((h) => (
                        <th key={h} className="p-2.5 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4]">
                    {csvPreview.slice(0, 10).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#FAF8F5]">
                        <td className="p-2.5 font-bold text-[#556960]">{idx + 1}</td>
                        {headers.map((h) => (
                          <td key={h} className="p-2.5 whitespace-nowrap">{row[h]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {csvPreview.length > 10 && (
                <p className="text-[10px] text-[#556960] mt-1.5 italic">
                  Showing first 10 rows of {csvPreview.length} total rows.
                </p>
              )}
            </div>
          )}

          {/* Import Result Notification */}
          {importResult && (
            <div className={`mt-6 p-4 rounded-2xl border text-xs ${
              importResult.error 
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}>
              {importResult.error ? (
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span><strong>Import Failed:</strong> {importResult.error}</span>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Bulk Import Completed Successfully!</span>
                  </div>
                  <p className="text-[11px] pl-6 text-emerald-800">
                    Total records: {importResult.totalRows} | Inserted/Updated: {importResult.inserted} | Failed: {importResult.failed}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 3: Import Audit Trail */}
        <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#123C35]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#123C35]">
                Recent Import Audit Trail
              </h3>
            </div>
            <button
              onClick={fetchLogs}
              className="text-xs text-[#556960] hover:text-[#123C35] flex items-center gap-1 font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLogs ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {importLogs.length === 0 ? (
            <p className="text-xs text-[#556960] py-4 text-center">No bulk imports recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#EFECE4] text-xs">
              {importLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-[#123C35]">{log.file_name}</span>
                    <span className="ml-2 px-2 py-0.5 rounded text-[9px] font-black uppercase bg-[#E4EDE6] text-[#123C35]">
                      {log.import_category}
                    </span>
                    <p className="text-[11px] text-[#556960] mt-0.5">
                      {new Date(log.created_at).toLocaleString()} • {log.total_rows} rows processed
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      log.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {log.status.toUpperCase()} ({log.inserted_rows} saved)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

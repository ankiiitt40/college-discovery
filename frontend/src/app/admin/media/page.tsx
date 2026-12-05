'use client';

import { authFetch } from '@/lib/authFetch';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Upload,
  FileText,
  Search,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ExternalLink,
} from 'lucide-react';

interface MediaAsset {
  id: string;
  name: string;
  category: 'campus' | 'logo' | 'report' | 'mentor';
  public_url: string;
  size_bytes: number;
  associated_page: string;
  created_at: string;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaLibraryPage() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [uploadCategory, setUploadCategory] = useState<string>('campus');
  const [uploadTarget, setUploadTarget] = useState<string>('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/media');
      const data = await res.json();
      if (res.ok && Array.isArray(data.assets)) {
        setAssets(data.assets);
      } else if (!res.ok) {
        setUploadError(data.error || 'Failed to load media library.');
      }
    } catch {
      setUploadError('Network error loading media library.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadStatus('');
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', uploadCategory);
      if (uploadTarget.trim()) {
        formData.append('associated_page', uploadTarget.trim());
      }
      formData.append('associatedPage', 'General');

      const res = await authFetch('/api/admin/media', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setUploadError(data.error || 'Upload failed.');
        return;
      }

      setAssets((prev) => [data.asset, ...prev]);
      setUploadStatus(`Uploaded "${data.asset.name}" to Supabase Storage and persisted metadata.`);
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed due to network error.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/media?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setAssets((prev) => prev.filter((a) => a.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredAssets = assets.filter((asset) => {
    const matchesCat = selectedCategory === 'all' || asset.category === selectedCategory;
    const matchesSearch =
      asset.name.toLowerCase().includes(search.toLowerCase()) ||
      (asset.associated_page || '').toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#172126] px-6 pb-8 pt-28 sm:px-8 sm:pb-10 sm:pt-32">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2]">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="p-2 rounded-xl bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-[#6B7280]"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-extrabold text-[#172126]">Media Library & Documents</h1>
              <p className="text-xs text-[#6B7280]">
                Manage verified campus photography, placement PDFs, official logos, and social share banners.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD2] text-xs font-bold text-[#172126]"
            >
              <option value="campus">Campus</option>
              <option value="logo">Logo</option>
              <option value="report">Report PDF</option>
              <option value="mentor">Mentor</option>
            </select>
            <input
              type="text"
              value={uploadTarget}
              onChange={(e) => setUploadTarget(e.target.value)}
              placeholder={uploadCategory === 'mentor' ? 'Mentor name...' : 'College / Page name...'}
              className="px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD2] text-xs text-[#172126] outline-none w-40 sm:w-48"
            />
            <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all">
              <Upload className="w-4 h-4 text-[#D9F36D]" />
              <span>{uploading ? 'Uploading...' : 'Upload New Media'}</span>
              <input
                type="file"
                disabled={uploading}
                className="hidden"
                accept="image/jpeg,image/png,image/webp,image/svg+xml,application/pdf"
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </div>

        {uploadStatus && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{uploadStatus}</span>
          </div>
        )}

        {uploadError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="bg-white rounded-2xl p-3 border border-[#E2DDD2] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Search className="w-4 h-4 text-[#9CA3AF] ml-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search media by college name or tag..."
              className="px-2 py-1.5 text-xs text-[#172126] placeholder:text-[#9CA3AF] focus:outline-none w-full sm:w-72"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
            {['all', 'campus', 'logo', 'report', 'mentor'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#123C35] text-white'
                    : 'bg-[#FAF8F5] text-[#6B7280] hover:text-[#172126]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Media Grid */}
        {loading ? (
          <div className="p-12 text-center text-xs text-[#6B7280]">Loading media assets...</div>
        ) : filteredAssets.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-[#E2DDD2] text-xs text-[#6B7280]">
            No media assets uploaded yet. Use &ldquo;Upload New Media&rdquo; to upload files to Supabase Storage.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="bg-white rounded-3xl border border-[#E2DDD2] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="h-44 bg-[#172126] relative overflow-hidden flex items-center justify-center">
                    {asset.category === 'report' ? (
                      <div className="text-center p-4">
                        <FileText className="w-12 h-12 text-[#D9F36D] mx-auto mb-2" />
                        <span className="text-xs text-white font-bold block">Placement / Official PDF</span>
                      </div>
                    ) : (
                      <img
                        src={asset.public_url}
                        alt={asset.name}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-black/60 text-white backdrop-blur-md">
                      {asset.category}
                    </span>
                  </div>

                  <div className="p-4 space-y-1">
                    <h3 className="font-bold text-xs text-[#172126] line-clamp-1">{asset.name}</h3>
                    <p className="text-[10px] text-[#6B7280]">{asset.associated_page}</p>
                  </div>
                </div>

                <div className="p-4 pt-2 border-t border-[#EFECE4] flex items-center justify-between text-[11px] text-[#6B7280]">
                  <span>{formatBytes(asset.size_bytes)}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (!asset.public_url) return;
                        navigator.clipboard.writeText(asset.public_url);
                        setCopiedId(asset.id);
                        setTimeout(() => setCopiedId((prev) => (prev === asset.id ? null : prev)), 1800);
                      }}
                      className="font-bold text-[#172126] hover:text-[#123C35] hover:underline"
                    >
                      {copiedId === asset.id ? 'Copied!' : 'Copy URL'}
                    </button>
                    <a
                      href={asset.public_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#123C35] hover:underline flex items-center gap-1"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      onClick={() => handleDelete(asset.id)}
                      className="text-red-500 hover:text-red-700"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

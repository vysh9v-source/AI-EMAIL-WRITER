import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  RotateCcw,
  Trash2,
  Edit3,
  Download,
  FileText,
} from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

function buildDownloadFilename(result) {
  const purposeSlug = (result?.meta?.purpose || 'email')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const subjectSlug = (result?.subject || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');

  if (subjectSlug) {
    return `${subjectSlug}.txt`;
  }
  return `email-${purposeSlug || 'draft'}.txt`;
}

export default function EmailResultSection({
  result,
  isGenerating,
  onToast,
  onRegenerate,
  onClear,
  onUpdateResult,
}) {
  const [copiedType, setCopiedType] = useState(null); // 'full' | 'subject' | 'body'
  const [isEditing, setIsEditing] = useState(false);

  // Reset edit mode and copy badge whenever a new draft is loaded or generated
  useEffect(() => {
    setIsEditing(false);
    setCopiedType(null);
  }, [result?.id]);

  // Brief loading state if generation is ever async
  if (isGenerating) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-8 shadow-sm text-center flex flex-col items-center justify-center min-h-[380px]">
        <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <h3 className="text-base font-bold text-slate-800 mb-1">
          Preparing Email Draft
        </h3>
        <p className="text-xs text-slate-500 max-w-sm">
          Formatting greeting, subject, and body from your selected options...
        </p>
      </div>
    );
  }

  // Empty state before any generation
  if (!result) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center flex flex-col items-center justify-center min-h-[380px]">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
          <FileText className="w-7 h-7" />
        </div>
        <h3 className="text-sm font-bold text-slate-700 mb-1">
          No Email Generated Yet
        </h3>
        <p className="text-xs text-slate-400 max-w-xs mb-4">
          Select your recipient, purpose, tone, and click "Generate Email" to craft a personalized message.
        </p>
        <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
          Instant local generation • High privacy
        </span>
      </div>
    );
  }

  const handleCopyText = async (text, type, successMessage) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedType(type);
      onToast(successMessage, 'success');
      setTimeout(() => setCopiedType(null), 2500);
    } else {
      onToast('Could not access clipboard. Please copy the text manually.', 'error');
    }
  };

  const handleCopyFull = () => {
    const fullText = `Subject: ${result.subject}\n\n${result.body}`;
    handleCopyText(fullText, 'full', 'Email copied successfully!');
  };

  const handleCopySubject = () => {
    handleCopyText(result.subject, 'subject', 'Subject copied to clipboard!');
  };

  const handleCopyBody = () => {
    handleCopyText(result.body, 'body', 'Email body copied to clipboard!');
  };

  const handleDownload = () => {
    try {
      const normalizedBody = (result.body || '').replace(/\r\n/g, '\n');
      const textContent = `Subject: ${result.subject}\n\n${normalizedBody}\n`;
      const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = buildDownloadFilename(result);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onToast('Email downloaded as text file!', 'success');
    } catch (err) {
      console.error('Download failed', err);
      onToast('Failed to download email file.', 'error');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-indigo-100/80 shadow-md p-6 flex flex-col justify-between">
      {/* Top Header Bar */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
              Generated Email Output
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {/* Meta Tags */}
            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md flex items-center gap-1">
              <FileText className="w-3 h-3 text-slate-400" />
              {result.meta.wordCount} words
            </span>
            <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
              {result.meta.tone}
            </span>
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className={`text-xs px-2.5 py-1 rounded-md font-medium border flex items-center gap-1 transition-colors ${
                isEditing
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              {isEditing ? 'Done Editing' : 'Edit'}
            </button>
          </div>
        </div>

        {/* SUBJECT BOX */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
              SUBJECT:
            </span>
            <button
              type="button"
              onClick={handleCopySubject}
              className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              {copiedType === 'subject' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              {copiedType === 'subject' ? 'Copied!' : 'Copy Subject'}
            </button>
          </div>
          {isEditing ? (
            <input
              type="text"
              aria-label="Edit email subject"
              value={result.subject}
              onChange={(e) => onUpdateResult({ ...result, subject: e.target.value })}
              className="w-full text-sm font-semibold p-3 bg-amber-50/50 border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900"
            />
          ) : (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-sm text-slate-900 select-all">
              {result.subject}
            </div>
          )}
        </div>

        {/* EMAIL BODY BOX */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
              EMAIL:
            </span>
            <button
              type="button"
              onClick={handleCopyBody}
              className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              {copiedType === 'body' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              {copiedType === 'body' ? 'Copied!' : 'Copy Body'}
            </button>
          </div>
          {isEditing ? (
            <textarea
              rows={10}
              aria-label="Edit email body"
              value={result.body}
              onChange={(e) => onUpdateResult({ ...result, body: e.target.value })}
              className="w-full text-sm p-4 bg-amber-50/50 border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-sans text-slate-800 leading-relaxed"
            />
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl font-sans text-sm text-slate-800 leading-relaxed whitespace-pre-wrap select-all">
              {result.body}
            </div>
          )}
        </div>
      </div>

      {/* RESULT ACTIONS BAR */}
      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        {/* Main Copy Button */}
        <button
          type="button"
          onClick={handleCopyFull}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center gap-2 transition-all shadow-sm ${
            copiedType === 'full'
              ? 'bg-emerald-600 shadow-emerald-500/20 scale-[1.02]'
              : 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] shadow-indigo-500/20'
          }`}
        >
          {copiedType === 'full' ? (
            <>
              <Check className="w-4 h-4" />
              <span>Email Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy Email</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          {/* Regenerate Button */}
          <button
            type="button"
            onClick={onRegenerate}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition-colors flex items-center gap-1.5"
            title="Generate another version with current settings"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Regenerate
          </button>

          {/* Download Text Button */}
          <button
            type="button"
            onClick={handleDownload}
            className="p-2 rounded-xl text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
            title="Download as text file"
            aria-label="Download email as text file"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Clear Button */}
          <button
            type="button"
            onClick={onClear}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Clear result"
            aria-label="Clear generated email"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

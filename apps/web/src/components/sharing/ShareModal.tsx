'use client';

import React, { useEffect, useState } from 'react';
import { X, Copy, Check, Share2, Shield } from 'lucide-react';
import { useTrainStore } from '@/stores/useTrainStore';
import { useToast } from '@/stores/useToast';
import { api } from '@/services/api';

export const ShareModal: React.FC = () => {
  const { isShareModalOpen, setIsShareModalOpen, selectedTrain, liveStatus } = useTrainStore();
  const { success: toastSuccess, error: toastError } = useToast();
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isShareModalOpen || !selectedTrain) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setShareUrl('');
    setExpiresAt('');
    api.createShare({
      journeyId: liveStatus?.journeyId,
      trainId: selectedTrain.number,
      trainNumber: selectedTrain.number,
      trainName: selectedTrain.name,
      origin: selectedTrain.originStationName,
      destination: selectedTrain.destinationStationName
    }).then((res) => {
      if (cancelled) return;
      setShareUrl(`${window.location.origin}/share/${res.token}`);
      setExpiresAt(res.expiresAt);
    }).catch((err) => {
      if (cancelled) return;
      const msg = err instanceof Error ? err.message : 'Could not create share link.';
      setError(msg);
      toastError(`Share link failed: ${msg}`, 5000);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [isShareModalOpen, selectedTrain, liveStatus?.journeyId]);

  if (!isShareModalOpen || !selectedTrain) return null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toastSuccess('Share link copied to clipboard!');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toastError('Could not copy — please copy the link manually.');
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Track ${selectedTrain.number} ${selectedTrain.name} on RailPulse`,
          text: `Follow this train live: ${selectedTrain.name}`,
          url: shareUrl
        });
      } catch {
        // user cancelled native share dialog
      }
    } else {
      handleCopy();
    }
  };

  const handleClose = () => {
    setIsShareModalOpen(false);
    setCopied(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Share journey modal"
    >
      <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full min-h-11 min-w-11 flex items-center justify-center transition-colors"
          aria-label="Close share modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-rail-blue-light text-rail-blue flex items-center justify-center">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Share Live Journey</h3>
            <p className="text-xs text-slate-500">Public link, no sign-in required. Expires in 24 hours.</p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 mb-5">
          <span className="font-bold text-sm text-slate-900">{selectedTrain.number} {selectedTrain.name}</span>
          <p className="text-xs text-slate-500 mt-1">
            {selectedTrain.originStationName} → {selectedTrain.destinationStationName}
          </p>
          {liveStatus && (
            <p className="text-xs mt-1">
              {liveStatus.delayMinutes > 0
                ? <span className="text-amber-600 font-semibold">+{liveStatus.delayMinutes} min late</span>
                : <span className="text-emerald-600 font-semibold">On time</span>}
              {' · '}
              <span className="text-slate-500">{Math.round(liveStatus.progressPercent)}% complete</span>
            </p>
          )}
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 bg-slate-50/50">
            <input
              type="text"
              readOnly
              value={loading ? 'Generating secure link…' : (error ? 'Link generation failed' : shareUrl)}
              className="bg-transparent text-xs text-slate-700 px-2 py-1.5 w-full focus:outline-none truncate"
              aria-label="Share URL"
            />
            <button
              type="button"
              onClick={handleCopy}
              disabled={!shareUrl || loading}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold shrink-0 disabled:opacity-50 transition-all hover:bg-slate-700"
              aria-label={copied ? 'Link copied' : 'Copy link'}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          {error && <p className="text-xs text-amber-700 px-1">{error}</p>}
          {expiresAt && (
            <p className="text-[11px] text-slate-400 px-1">
              Expires {new Date(expiresAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
          )}
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={!shareUrl || loading}
            className="w-full py-3 rounded-xl bg-rail-blue text-white font-bold text-sm disabled:opacity-50 hover:bg-rail-blue-dark transition-colors flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" />
            <span>Share via device</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Public view only. No tickets or personal data are included.</span>
        </div>
      </div>
    </div>
  );
};

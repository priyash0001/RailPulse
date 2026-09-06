'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <div className={`skeleton-shimmer rounded-lg ${className}`} />
);

export const SkeletonCard: React.FC<{ rows?: number; className?: string }> = ({
  rows = 3,
  className = ''
}) => (
  <div className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-sm ${className}`}>
    <Skeleton className="h-4 w-32 mb-3" />
    {Array.from({ length: rows }).map((_, i) => (
      <Skeleton key={i} className={`h-3 mb-2 ${i === rows - 1 ? 'w-3/5' : 'w-full'}`} />
    ))}
  </div>
);

export const SkeletonMapCard: React.FC = () => (
  <div className="skeleton-shimmer rounded-2xl border border-slate-200 h-[420px] lg:h-[580px]" />
);

export const SkeletonJourneyHeader: React.FC = () => (
  <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div className="flex items-start sm:items-center gap-3">
      <Skeleton className="w-11 h-11 rounded-xl" />
      <div>
        <Skeleton className="h-5 w-64 mb-2" />
        <Skeleton className="h-3 w-48" />
      </div>
    </div>
    <div className="flex items-center gap-2">
      <Skeleton className="w-11 h-11 rounded-xl" />
      <Skeleton className="w-11 h-11 rounded-xl" />
      <Skeleton className="h-11 w-32 rounded-xl" />
    </div>
  </div>
);

export const SkeletonJourneyGrid: React.FC = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <div className="lg:col-span-7">
      <SkeletonMapCard />
    </div>
    <div className="lg:col-span-5 flex flex-col gap-4">
      <SkeletonCard rows={4} />
      <SkeletonCard rows={3} />
      <SkeletonCard rows={3} />
    </div>
  </div>
);

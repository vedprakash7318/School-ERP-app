import React from 'react';
import { Loader2 } from 'lucide-react';

export const Skeleton = ({ className = '', style }) => (
  <div style={style} className={`bg-slate-200/80 animate-pulse rounded-xl ${className}`} />
);

export const SyncBadge = ({ active, label = 'Updating...' }) => {
  if (!active) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
      <Loader2 className="w-3 h-3 animate-spin" />
      <span>{label}</span>
    </span>
  );
};

export const DashboardSkeleton = () => (
  <div className="p-4 space-y-4 pb-28">
    {/* Hero Card Skeleton */}
    <div className="bg-slate-200/70 animate-pulse rounded-3xl p-4 sm:p-5 space-y-3.5 border border-slate-200">
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <div className="w-20 h-3 bg-slate-300/80 rounded" />
          <div className="w-36 h-5 bg-slate-300/80 rounded" />
          <div className="w-24 h-2.5 bg-slate-300/80 rounded" />
        </div>
        <div className="w-24 h-7 bg-slate-300/80 rounded-full" />
      </div>
      <div className="grid grid-cols-3 gap-2 pt-1">
        <div className="h-12 bg-slate-300/70 rounded-2xl" />
        <div className="h-12 bg-slate-300/70 rounded-2xl" />
        <div className="h-12 bg-slate-300/70 rounded-2xl" />
      </div>
    </div>

    {/* Fee Card Skeleton */}
    <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2.5 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="w-32 h-3.5" />
        <Skeleton className="w-20 h-6 rounded-xl" />
      </div>
      <Skeleton className="w-28 h-6" />
    </div>

    {/* Quick Grid Skeleton */}
    <div className="grid grid-cols-2 gap-2.5 animate-pulse">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <Skeleton className="w-24 h-3.5" />
          <Skeleton className="w-32 h-2.5" />
        </div>
      ))}
    </div>
  </div>
);

export const CardListSkeleton = ({ count = 4 }) => (
  <div className="space-y-2.5 animate-pulse">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <Skeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="w-32 h-3.5" />
              <Skeleton className="w-24 h-2.5" />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Skeleton className="w-8 h-8 rounded-xl" />
            <Skeleton className="w-8 h-8 rounded-xl" />
          </div>
        </div>
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <Skeleton className="w-24 h-3" />
          <Skeleton className="w-16 h-3" />
        </div>
      </div>
    ))}
  </div>
);

export const StudentProfileSkeleton = () => (
  <div className="p-4 space-y-4 pb-28 animate-pulse">
    <div className="flex items-center justify-between">
      <Skeleton className="w-16 h-7 rounded-xl" />
      <div className="flex items-center gap-1.5">
        <Skeleton className="w-16 h-7 rounded-xl" />
        <Skeleton className="w-16 h-7 rounded-xl" />
      </div>
    </div>

    <div className="bg-white rounded-3xl border border-slate-200 p-4 flex items-center gap-3.5">
      <Skeleton className="w-16 h-16 rounded-2xl flex-shrink-0" />
      <div className="space-y-2 flex-1">
        <Skeleton className="w-36 h-4" />
        <div className="flex items-center gap-2">
          <Skeleton className="w-20 h-3.5" />
          <Skeleton className="w-14 h-3.5" />
        </div>
      </div>
    </div>

    <div className="grid grid-cols-3 bg-slate-200/80 p-1 rounded-2xl gap-1">
      <Skeleton className="h-7 rounded-xl bg-white/70" />
      <Skeleton className="h-7 rounded-xl bg-white/70" />
      <Skeleton className="h-7 rounded-xl bg-white/70" />
    </div>

    {[1, 2].map((i) => (
      <div key={i} className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
        <Skeleton className="w-36 h-3.5" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9 col-span-2" />
        </div>
      </div>
    ))}
  </div>
);

export const ProfileSkeleton = () => (
  <div className="p-4 space-y-3.5 pb-28 animate-pulse">
    <div className="bg-white rounded-3xl border border-slate-200 p-4 flex items-center gap-3.5">
      <Skeleton className="w-14 h-14 rounded-2xl flex-shrink-0" />
      <div className="space-y-2 flex-1">
        <Skeleton className="w-36 h-4" />
        <Skeleton className="w-24 h-2.5" />
      </div>
    </div>
    <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="w-9 h-9 rounded-xl flex-shrink-0" />
            <div className="space-y-1.5">
              <Skeleton className="w-24 h-3" />
              <Skeleton className="w-36 h-2.5" />
            </div>
          </div>
          <Skeleton className="w-4 h-4 rounded" />
        </div>
      ))}
    </div>
  </div>
);

export const DetailSkeleton = () => (
  <div className="px-3.5 pt-2 pb-28 space-y-3.5 animate-pulse">
    <div className="flex items-center justify-between pt-1">
      <Skeleton className="w-20 h-7 rounded-xl" />
      <Skeleton className="w-24 h-7 rounded-xl" />
    </div>
    <div className="bg-slate-200/80 rounded-3xl p-4 h-32" />
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <Skeleton className="w-36 h-3.5" />
      <div className="grid grid-cols-2 gap-2.5">
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
    </div>
  </div>
);

export const FeeLedgerSkeleton = () => (
  <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-2.5 animate-pulse">
    <div className="grid grid-cols-3 gap-2">
      <Skeleton className="h-12" />
      <Skeleton className="h-12" />
      <Skeleton className="h-12" />
    </div>
    <Skeleton className="w-full h-3.5" />
  </div>
);

export const FormSkeleton = ({ fields = 4 }) => (
  <div className="px-3.5 pt-2 pb-28 space-y-3.5 animate-pulse">
    <div className="flex items-center justify-between pt-1">
      <Skeleton className="w-20 h-7 rounded-xl" />
      <Skeleton className="w-28 h-5 rounded-xl" />
    </div>
    <div className="bg-slate-200/80 rounded-2xl p-4 h-20" />
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <Skeleton className="w-32 h-3.5" />
      <div className="grid grid-cols-2 gap-2.5">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="w-20 h-2.5" />
            <Skeleton className="w-full h-9" />
          </div>
        ))}
      </div>
    </div>
    <Skeleton className="w-full h-12 rounded-2xl" />
  </div>
);

export const InlineLoader = ({ compact = false }) =>
  compact ? <CardListSkeleton count={3} /> : <FormSkeleton fields={4} />;

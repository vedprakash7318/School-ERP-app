import React from 'react';

/**
 * Base primitive Skeleton placeholder with smooth pulse animation
 */
export const Skeleton = ({ className = '', style }) => (
  <div
    style={style}
    className={`bg-slate-200/80 animate-pulse rounded-xl ${className}`}
  />
);

/**
 * Native App Dashboard Skeleton (Matches Hero card, 3-stats pulse, Fee collection, and Modules grid)
 */
export const DashboardSkeleton = () => {
  return (
    <div className="p-4 space-y-4 pb-36 animate-in fade-in duration-200">
      {/* Hero Card Skeleton */}
      <div className="bg-gradient-to-br from-emerald-900/60 to-slate-900/80 rounded-3xl p-4.5 space-y-3.5 border border-slate-200/50">
        <div className="flex items-start justify-between">
          <div className="space-y-1.5">
            <Skeleton className="w-24 h-3 bg-white/20" />
            <Skeleton className="w-36 h-5 bg-white/30" />
            <Skeleton className="w-20 h-2.5 bg-white/15" />
          </div>
          <Skeleton className="w-28 h-7 rounded-full bg-white/20" />
        </div>

        {/* 3-Stat Pulse Bar */}
        <div className="grid grid-cols-3 gap-2 p-2.5 bg-black/20 rounded-2xl">
          <div className="space-y-1 text-center flex flex-col items-center py-1">
            <Skeleton className="w-10 h-5 bg-white/30" />
            <Skeleton className="w-14 h-2 bg-white/20" />
          </div>
          <div className="space-y-1 text-center flex flex-col items-center py-1 border-x border-white/10">
            <Skeleton className="w-10 h-5 bg-white/30" />
            <Skeleton className="w-14 h-2 bg-white/20" />
          </div>
          <div className="space-y-1 text-center flex flex-col items-center py-1">
            <Skeleton className="w-10 h-5 bg-white/30" />
            <Skeleton className="w-14 h-2 bg-white/20" />
          </div>
        </div>

        <div className="flex justify-between items-center pt-1">
          <Skeleton className="w-40 h-3 bg-white/20" />
          <Skeleton className="w-12 h-3.5 rounded-full bg-white/20" />
        </div>
      </div>

      {/* Today's Fee Collection Card */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-12 h-12 rounded-2xl" />
          <div className="space-y-1.5">
            <Skeleton className="w-28 h-2.5" />
            <Skeleton className="w-20 h-5" />
            <Skeleton className="w-32 h-2.5" />
          </div>
        </div>
        <Skeleton className="w-24 h-8 rounded-xl" />
      </div>

      {/* Modules Shortcuts 6-Grid */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Skeleton className="w-32 h-3.5" />
          <Skeleton className="w-24 h-6 rounded-xl" />
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center space-y-2"
            >
              <Skeleton className="w-10 h-10 rounded-xl" />
              <Skeleton className="w-12 h-2.5" />
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity List Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
          <Skeleton className="w-36 h-4" />
          <Skeleton className="w-16 h-3" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center justify-between py-1.5">
            <div className="flex items-center gap-2.5">
              <Skeleton className="w-9 h-9 rounded-xl" />
              <div className="space-y-1">
                <Skeleton className="w-28 h-3" />
                <Skeleton className="w-20 h-2" />
              </div>
            </div>
            <Skeleton className="w-16 h-5 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Mobile Card List Skeleton (for Students, Classes, Staff, Sessions, Subjects)
 */
export const CardListSkeleton = ({ count = 4, showTabs = false }) => {
  return (
    <div className="space-y-3 animate-in fade-in duration-200">
      {/* Optional Top Segmented Tabs Skeleton */}
      {showTabs && (
        <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
          <Skeleton className="flex-1 h-7 rounded-xl" />
          <Skeleton className="flex-1 h-7 rounded-xl" />
        </div>
      )}

      {/* Header and Action Button */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="w-32 h-4" />
          <Skeleton className="w-24 h-2.5" />
        </div>
        <Skeleton className="w-28 h-8 rounded-xl" />
      </div>

      {/* Search Bar Skeleton */}
      <Skeleton className="w-full h-10 rounded-xl" />

      {/* Cards List Skeleton */}
      <div className="space-y-2.5">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <Skeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Skeleton className="w-32 h-3.5" />
                    <Skeleton className="w-12 h-4 rounded-full" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="w-16 h-2.5" />
                    <Skeleton className="w-12 h-2.5" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Skeleton className="w-8 h-8 rounded-xl" />
                <Skeleton className="w-8 h-8 rounded-xl" />
              </div>
            </div>

            {/* Bottom details strip */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <Skeleton className="w-24 h-3 rounded" />
              <Skeleton className="w-20 h-3 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Mobile Student Profile Skeleton (Matches Overview, Fees, Academics, ID Card)
 */
export const StudentProfileSkeleton = () => {
  return (
    <div className="p-4 space-y-4 pb-28 animate-in fade-in duration-200">
      {/* Top Bar Skeleton */}
      <div className="flex items-center justify-between">
        <Skeleton className="w-24 h-5 rounded-lg" />
        <Skeleton className="w-24 h-7 rounded-xl" />
      </div>

      {/* Hero Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 flex items-center gap-4">
        <Skeleton className="w-16 h-16 rounded-2xl flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="w-36 h-5" />
            <Skeleton className="w-14 h-4 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="w-20 h-3.5 rounded-md" />
            <Skeleton className="w-14 h-3.5" />
            <Skeleton className="w-20 h-3.5" />
          </div>
        </div>
      </div>

      {/* 4 Segmented Tabs */}
      <div className="grid grid-cols-4 bg-slate-200/80 p-1 rounded-2xl gap-1">
        <Skeleton className="h-7 rounded-xl bg-white/60" />
        <Skeleton className="h-7 rounded-xl bg-white/60" />
        <Skeleton className="h-7 rounded-xl bg-white/60" />
        <Skeleton className="h-7 rounded-xl bg-white/60" />
      </div>

      {/* 2 Main Content Cards */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
        <Skeleton className="w-36 h-3.5 border-b border-slate-100 pb-2" />
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <Skeleton className="w-14 h-2" />
            <Skeleton className="w-24 h-3.5" />
          </div>
          <div className="space-y-1">
            <Skeleton className="w-16 h-2" />
            <Skeleton className="w-20 h-3.5" />
          </div>
          <div className="space-y-1">
            <Skeleton className="w-16 h-2" />
            <Skeleton className="w-14 h-3.5" />
          </div>
          <div className="space-y-1">
            <Skeleton className="w-14 h-2" />
            <Skeleton className="w-20 h-3.5" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
        <Skeleton className="w-40 h-3.5 border-b border-slate-100 pb-2" />
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <Skeleton className="w-16 h-2" />
            <Skeleton className="w-24 h-3.5" />
          </div>
          <div className="space-y-1">
            <Skeleton className="w-16 h-2" />
            <Skeleton className="w-20 h-3.5" />
          </div>
          <div className="space-y-1 col-span-2">
            <Skeleton className="w-20 h-2" />
            <Skeleton className="w-full h-3.5" />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Mobile Fee Ledger / Receipts Skeleton
 */
export const FeeLedgerSkeleton = () => {
  return (
    <div className="p-4 space-y-4 pb-36 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="w-32 h-4" />
          <Skeleton className="w-44 h-2.5" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="w-20 h-7 rounded-xl" />
          <Skeleton className="w-24 h-7 rounded-xl" />
        </div>
      </div>

      {/* Fee Setup Banner */}
      <div className="bg-emerald-950/20 rounded-2xl p-3.5 flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="w-24 h-3 rounded" />
          <Skeleton className="w-36 h-4" />
          <Skeleton className="w-48 h-2.5" />
        </div>
        <Skeleton className="w-20 h-7 rounded-xl" />
      </div>

      {/* Search Bar */}
      <Skeleton className="w-full h-10 rounded-xl" />

      {/* Receipts List */}
      <div className="space-y-2.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="w-28 h-4 font-mono" />
                <Skeleton className="w-14 h-4 rounded-md" />
              </div>
              <Skeleton className="w-36 h-3" />
              <Skeleton className="w-24 h-2.5" />
            </div>
            <div className="space-y-1.5 flex flex-col items-end">
              <Skeleton className="w-16 h-5" />
              <Skeleton className="w-16 h-6 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Form Skeleton (for Student Admission, Fee Collection, Add Class, etc.)
 */
export const FormSkeleton = ({ fields = 4 }) => {
  return (
    <div className="p-4 space-y-3.5 pb-28 animate-in fade-in duration-200">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Skeleton className="w-20 h-7 rounded-xl" />
        <Skeleton className="w-28 h-5 rounded-xl" />
      </div>

      {/* Banner */}
      <div className="bg-emerald-950/20 rounded-2xl p-4 flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="w-36 h-4" />
          <Skeleton className="w-52 h-2.5" />
        </div>
        <Skeleton className="w-10 h-10 rounded-2xl" />
      </div>

      {/* Form Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <Skeleton className="w-28 h-3.5 pb-1 border-b border-slate-100" />
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          {Array.from({ length: fields }).map((_, i) => (
            <div key={i} className="space-y-1">
              <Skeleton className="w-20 h-2.5" />
              <Skeleton className="w-full h-9 rounded-xl" />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <Skeleton className="w-32 h-3.5 pb-1 border-b border-slate-100" />
        <div className="space-y-2.5 pt-1">
          <div className="space-y-1">
            <Skeleton className="w-24 h-2.5" />
            <Skeleton className="w-full h-9 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Skeleton className="w-20 h-2.5" />
              <Skeleton className="w-full h-9 rounded-xl" />
            </div>
            <div className="space-y-1">
              <Skeleton className="w-20 h-2.5" />
              <Skeleton className="w-full h-9 rounded-xl" />
            </div>
          </div>
        </div>
      </div>

      {/* Submit Button Skeleton */}
      <Skeleton className="w-full h-12 rounded-2xl mt-3" />
    </div>
  );
};

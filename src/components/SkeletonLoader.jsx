import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Lightweight inline spinner that dismisses immediately when data resolves.
 */
export const InlineLoader = ({ label = 'Loading...', compact = false }) => (
  <div
    className={`flex items-center justify-center gap-2.5 text-slate-500 ${
      compact ? 'py-6' : 'min-h-[42vh] py-12'
    }`}
  >
    <Loader2 className="w-5 h-5 text-emerald-600 animate-spin flex-shrink-0" />
    <span className="text-xs font-bold tracking-tight">{label}</span>
  </div>
);

export const Skeleton = ({ className = '', style }) => (
  <div style={style} className={`bg-slate-200/70 rounded-xl ${className}`} />
);

export const DashboardSkeleton = () => <InlineLoader label="Loading dashboard..." />;

export const CardListSkeleton = () => <InlineLoader label="Loading list..." compact />;

export const StudentProfileSkeleton = () => <InlineLoader label="Loading student profile..." />;

export const FeeLedgerSkeleton = () => <InlineLoader label="Loading fee records..." compact />;

export const FormSkeleton = () => <InlineLoader label="Loading form..." />;

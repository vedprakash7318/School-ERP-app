import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import { clearFastCache } from '../utils/fastCache';
import {
  ArrowLeft,
  Trash2,
  RotateCcw,
  Search,
  Lock,
  ShieldAlert,
  Clock,
} from 'lucide-react';

const FILTER_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'STUDENT', label: 'Students' },
  { key: 'STAFF', label: 'Staff' },
  { key: 'CLASS', label: 'Classes' },
  { key: 'SUBJECT', label: 'Subjects' },
  { key: 'FEE_STRUCTURE', label: 'Class Fees' },
  { key: 'SESSION', label: 'Sessions' },
  { key: 'PAYMENT_METHOD', label: 'Pay Methods' },
  { key: 'ASSIGNMENT', label: 'Assignments' },
];

const BADGE_COLORS = {
  STUDENT: 'bg-blue-50 text-blue-700 border-blue-200',
  STAFF: 'bg-amber-50 text-amber-800 border-amber-200',
  CLASS: 'bg-teal-50 text-teal-700 border-teal-200',
  SUBJECT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  FEE_STRUCTURE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  SESSION: 'bg-purple-50 text-purple-700 border-purple-200',
  PAYMENT_METHOD: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  ASSIGNMENT: 'bg-slate-100 text-slate-700 border-slate-200',
};

const Trash = () => {
  const goBack = useSmartBack('/profile');
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();

  const isOwner = ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role);
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ total: 0 });
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState('ALL');
  const [search, setSearch] = useState('');
  const [restoringKey, setRestoringKey] = useState(null);

  const fetchTrash = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/school-admin/trash');
      if (res.data.success) {
        setItems(res.data.data || []);
        setCounts(res.data.counts || { total: 0 });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load Trash archive');
    } finally {
      setLoading(false);
    }
  }, [isOwner, toast]);

  useEffect(() => {
    fetchTrash();
  }, [fetchTrash]);

  const handleRestore = async (item) => {
    if (restoringKey) return;
    if (isExpired) {
      toast.lock('Subscription expired. Restoring items is locked.');
      return;
    }
    const key = `${item.entityType}:${item.id}`;
    if (!window.confirm(`Restore "${item.title}" back to active records?`)) return;

    setRestoringKey(key);
    try {
      const res = await api.post('/school-admin/trash/restore', {
        entityType: item.entityType,
        id: item.id,
      });
      if (res.data.success) {
        clearFastCache();
        toast.success(res.data.message);
        await fetchTrash();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Restore failed');
    } finally {
      setRestoringKey(null);
    }
  };

  if (!isOwner) {
    return (
      <div className="p-4 space-y-4">
        <button
          type="button"
          onClick={() => goBack('/profile')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <div className="bg-white rounded-3xl border border-rose-200 p-6 text-center space-y-2">
          <ShieldAlert className="w-9 h-9 text-rose-500 mx-auto" />
          <h3 className="text-sm font-black text-slate-900">Owner Access Only</h3>
          <p className="text-xs text-slate-500">
            Only the School Owner can view and restore deactivated items from Trash.
          </p>
        </div>
      </div>
    );
  }

  const visibleItems = items.filter((item) => {
    if (activeType !== 'ALL' && item.entityType !== activeType) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        item.title?.toLowerCase().includes(q) ||
        item.subtitle?.toLowerCase().includes(q) ||
        item.categoryLabel?.toLowerCase().includes(q) ||
        item.deletedByName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="p-4 space-y-3.5 pb-32 max-w-full">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goBack('/profile')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-xl border border-rose-200">
          Owner Only
        </span>
      </div>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
        <div>
          <span className="text-[9px] font-black uppercase tracking-wider text-rose-300 bg-white/10 px-2 py-0.5 rounded-md inline-block">
            Deactivated Archive
          </span>
          <h2 className="text-base font-black tracking-tight mt-1">Trash &amp; Restore</h2>
          <p className="text-[10px] text-slate-300 mt-0.5">
            No data is permanently deleted. All deactivated records are safely stored here ({counts.total || 0} items).
          </p>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-300 flex-shrink-0">
          <Trash2 className="w-5 h-5" />
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search trashed student, staff, class, fee, or who deleted..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
        />
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {FILTER_TABS.map((t) => {
          const cnt = t.key === 'ALL' ? counts.total || 0 : counts[t.key] || 0;
          const active = activeType === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveType(t.key)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all flex items-center gap-1 flex-shrink-0 ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded-full font-black ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {cnt}
              </span>
            </button>
          );
        })}
      </div>

      {/* List */}
      <div className="space-y-2.5">
        {loading ? (
          <InlineLoader label="Loading Trash archive..." compact />
        ) : visibleItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <Trash2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">Trash is Empty</p>
            <p className="text-[11px] text-slate-400">
              Any deactivated student, staff, class, subject, session, or fee setup appears here safely.
            </p>
          </div>
        ) : (
          visibleItems.map((item) => {
            const key = `${item.entityType}:${item.id}`;
            const isRestoring = restoringKey === key;
            return (
              <div
                key={key}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          BADGE_COLORS[item.entityType] || BADGE_COLORS.ASSIGNMENT
                        }`}
                      >
                        {item.categoryLabel}
                      </span>
                      <span className="text-[9px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                        Deactivated
                      </span>
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900 mt-1 truncate">
                      {item.title}
                    </h4>
                    {item.subtitle && (
                      <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                        {item.subtitle}
                      </p>
                    )}
                  </div>

                  {isExpired ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 text-slate-400 rounded-xl border border-slate-200 text-[11px] font-bold flex-shrink-0">
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isRestoring}
                      onClick={() => handleRestore(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-xs active:scale-95 transition-all flex-shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isRestoring ? 'Restoring...' : 'Restore'}</span>
                    </button>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 flex-wrap gap-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    Deactivated by{' '}
                    <strong className="text-slate-700">{item.deletedByName || 'Admin'}</strong> (
                    {item.deletedByRole === 'SCHOOL_ADMIN' ? 'Owner' : item.deletedByRole})
                  </span>
                  {item.deletedAt && (
                    <span className="font-mono text-slate-400">
                      {new Date(item.deletedAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Trash;

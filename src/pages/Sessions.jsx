import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { InlineLoader, SyncBadge } from '../components/SkeletonLoader';
import { getCached, setCached, clearFastCache } from '../utils/fastCache';
import { useSmartBack } from '../utils/navigation';
import {
  ArrowLeft,
  Calendar,
  Plus,
  CheckCircle2,
  Trash2,
  Clock,
  ShieldCheck,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Sessions = () => {
  const goBack = useSmartBack('/');
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const cachedSessions = getCached('sessions');
  const [sessions, setSessions] = useState(cachedSessions || []);
  const [loading, setLoading] = useState(!cachedSessions);
  const [fetching, setFetching] = useState(false);
  const [busySessionId, setBusySessionId] = useState(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    if (!getCached('sessions')) {
      setLoading(true);
    }
    setFetching(true);
    try {
      const res = await api.get('/school-admin/sessions');
      if (res.data.success) {
        setSessions(res.data.data);
        setCached('sessions', res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setFetching(false);
    }
  };

  const handleActivate = async (session) => {
    if (session.isActive || busySessionId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Switching active session is disabled.');
      return;
    }
    if (!window.confirm(`Switch active academic session to "${session.name}"?`)) return;

    setBusySessionId(session.id);
    try {
      const res = await api.patch(`/school-admin/sessions/${session.id}/activate`);
      if (res.data.success) {
        clearFastCache();
        toast.success(`Active session switched to ${session.name}`);
        fetchSessions();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to switch active session');
    } finally {
      setBusySessionId(null);
    }
  };

  const handleDelete = async (id) => {
    if (busySessionId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Deleting academic sessions is disabled.');
      return;
    }
    if (!window.confirm('Delete this academic session record?')) return;
    setBusySessionId(id);
    try {
      const res = await api.delete(`/school-admin/sessions/${id}`);
      if (res.data.success) {
        clearFastCache();
        toast.success('Academic session deleted');
        fetchSessions();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setBusySessionId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-36 max-w-full">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goBack('/')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
          Academic Years
        </span>
      </div>

      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Academic Sessions</h2>
          <p className="text-[11px] text-slate-500 flex items-center gap-2">
            <span>Configure school operational years & active promotion cycle</span>
            <SyncBadge active={fetching && sessions.length > 0} />
          </p>
        </div>
        {isExpired ? (
          <button
            type="button"
            onClick={() =>
              toast.lock('Subscription expired. Creating new sessions is locked until license renewal.')
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
            title="Read-Only Mode: Session creation disabled"
          >
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>New Session</span>
          </button>
        ) : (
          <Link
            to="/sessions/new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4" />
            <span>New Session</span>
          </Link>
        )}
      </div>

      {/* Sessions List */}
      <div className="space-y-3">
        {loading && sessions.length === 0 ? (
          <InlineLoader label="Loading academic sessions..." compact />
        ) : sessions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
            <p>No academic sessions found.</p>
            {isExpired ? (
              <button
                type="button"
                onClick={() =>
                  toast.lock('Subscription expired. Creating sessions is disabled.')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Create Initial Academic Session</span>
              </button>
            ) : (
              <Link
                to="/sessions/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Initial Academic Session</span>
              </Link>
            )}
          </div>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className={`bg-white rounded-2xl border p-4 flex flex-col gap-3 transition-all ${
                s.isActive
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                  : 'border-slate-200 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm ${
                      s.isActive
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black text-slate-900">{s.name}</h3>
                      {s.isActive && (
                        <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Active Session
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 font-mono">
                      <span>{new Date(s.startDate).toLocaleDateString()}</span>
                      <span>&rarr;</span>
                      <span>{new Date(s.endDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                {!s.isActive && (
                  isExpired ? (
                    <button
                      type="button"
                      onClick={() =>
                        toast.lock('Subscription expired. Deleting sessions is disabled.')
                      }
                      title="Deleting disabled in Read-Only mode"
                      className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                    >
                      <Lock className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      disabled={busySessionId === s.id}
                      onClick={() => handleDelete(s.id)}
                      title="Delete Session"
                      className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-rose-50 disabled:opacity-40 text-slate-500 hover:text-rose-600 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )
                )}
              </div>

              {/* Counts & Action */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div className="text-xs text-slate-600 flex items-center gap-3">
                  <span>
                    <strong className="text-slate-900">{s._count?.students || 0}</strong> Students
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-slate-900">{s._count?.feePayments || 0}</strong> Receipts
                  </span>
                </div>

                {!s.isActive ? (
                  isExpired ? (
                    <button
                      type="button"
                      onClick={() =>
                        toast.lock('Subscription expired. Switching active session is disabled.')
                      }
                      className="px-3 py-1 bg-slate-100 text-slate-400 text-xs font-bold rounded-xl border border-slate-200 cursor-not-allowed flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Set as Active</span>
                    </button>
                  ) : (
                    <button
                      disabled={busySessionId === s.id}
                      onClick={() => handleActivate(s)}
                      className="px-3 py-1 bg-slate-900 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl active:scale-95 transition-all"
                    >
                      {busySessionId === s.id ? 'Activating...' : 'Set as Active'}
                    </button>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Current Active</span>
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Sessions;

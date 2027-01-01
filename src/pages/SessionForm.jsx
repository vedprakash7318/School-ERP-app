import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { clearFastCache } from '../utils/fastCache';
import { useSmartBack } from '../utils/navigation';
import {
  ArrowLeft,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Lock,
} from 'lucide-react';

const SessionForm = () => {
  const { user } = useAuth();
  const isExpired = !user?.isSubscriptionActive;
  const goBack = useSmartBack('/sessions');
  const currentYear = new Date().getFullYear();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    name: `${currentYear}-${currentYear + 1}`,
    startDate: `${currentYear}-04-01`,
    endDate: `${currentYear + 1}-03-31`,
    setAsActive: true,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Creating new sessions is locked.');
      return;
    }

    if (!form.name.trim() || !form.startDate || !form.endDate) {
      setErrorMsg('All fields are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/school-admin/sessions', form);
      if (res.data.success) {
        clearFastCache();
        goBack('/sessions', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create academic session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => goBack('/sessions')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
          Academic Year
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">New Academic Session</h2>
          <p className="text-[10px] text-emerald-100/90 mt-0.5">
            Configure school operational year, terms & active promotion cycle
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-200 flex-shrink-0">
          <Calendar className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Session Name (Year Range) *
            </label>
            <input
              type="text"
              required
              disabled={isExpired}
              placeholder="e.g. 2026-2027"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Academic Start Date *
              </label>
              <input
                type="date"
                required
                disabled={isExpired}
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Academic End Date *
              </label>
              <input
                type="date"
                required
                disabled={isExpired}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                disabled={isExpired}
                checked={form.setAsActive}
                onChange={(e) => setForm({ ...form, setAsActive: e.target.checked })}
                className="w-4 h-4 text-emerald-600 rounded-md border-slate-300 focus:ring-emerald-500 disabled:opacity-50"
              />
              <span className="text-xs font-bold text-slate-800">
                Set as Active School Academic Session immediately
              </span>
            </label>
            <p className="text-[10px] text-slate-500 mt-1 pl-6">
              New admissions and fee collections will automatically be attached to this session.
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          {isExpired ? (
            <button
              type="button"
              disabled
              className="w-full py-3.5 bg-slate-100 text-slate-400 font-extrabold text-sm rounded-2xl border border-slate-200 flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <Lock className="w-4 h-4" />
              <span>Session Creation Locked in Read-Only Mode</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <Calendar className="w-5 h-5" />
              <span>{submitting ? 'Creating Session...' : 'Create Academic Session'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default SessionForm;

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  ArrowLeft,
  BookOpen,
  Code2,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

const SubjectForm = () => {
  const { user } = useAuth();
  const isExpired = !user?.isSubscriptionActive;
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    code: '',
    type: 'THEORY',
  });

  useEffect(() => {
    if (isEditing) {
      fetchSubject();
    }
  }, [id]);

  const fetchSubject = async () => {
    try {
      const res = await api.get(`/school-admin/subjects/${id}`);
      if (res.data.success) {
        const item = res.data.data;
        setForm({
          name: item.name || '',
          code: item.code || '',
          type: item.type || 'THEORY',
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load subject details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Subject modification is locked.');
      return;
    }

    if (!form.name.trim()) {
      setErrorMsg('Subject Name is required.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await api.put(`/school-admin/subjects/${id}`, form);
      } else {
        await api.post('/school-admin/subjects', form);
      }
      navigate('/subjects', { replace: true });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 font-semibold flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <span>Loading Subject Form...</span>
      </div>
    );
  }

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <Link
          to="/subjects"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Subjects</span>
        </Link>
        <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-xl border border-blue-200">
          Curriculum
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-blue-800 to-indigo-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">
            {isEditing ? 'Edit Subject' : 'Add New Curriculum Subject'}
          </h2>
          <p className="text-[10px] text-blue-100 mt-0.5">
            Define academic subject title, code and learning type
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-blue-200 flex-shrink-0">
          <BookOpen className="w-5 h-5" />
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
              Subject Name *
            </label>
            <input
              type="text"
              required
              disabled={isExpired}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Mathematics, Science, English Literature"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Subject Code
              </label>
              <input
                type="text"
                disabled={isExpired}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. MATH-01"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Curriculum Type *
              </label>
              <select
                disabled={isExpired}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
              >
                <option value="THEORY">Theory</option>
                <option value="PRACTICAL">Practical / Lab</option>
                <option value="BOTH">Theory + Practical</option>
              </select>
            </div>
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
              <span>Locked in Read-Only Mode</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-blue-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <BookOpen className="w-5 h-5" />
              <span>{submitting ? 'Saving Subject...' : isEditing ? 'Save Subject Changes' : 'Confirm & Create Subject'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default SubjectForm;

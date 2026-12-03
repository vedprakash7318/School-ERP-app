import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  ArrowLeft,
  BookOpen,
  Layers,
  GraduationCap,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

const AssignSubject = () => {
  const { user } = useAuth();
  const isExpired = !user?.isSubscriptionActive;
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from || '/subjects';
  const backLabel =
    location.state?.fromLabel ||
    (fromPath.startsWith('/classes/')
      ? 'Back to Class'
      : fromPath === '/classes'
      ? 'Back to Classes'
      : 'Back to Subjects');
  const preselectedClassId = location.state?.classId || '';

  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    classId: preselectedClassId,
    subjectId: '',
    staffId: '',
    periodsPerWeek: '',
  });

  useEffect(() => {
    fetchMeta();
  }, []);

  const fetchMeta = async () => {
    try {
      const [clsRes, subRes, stfRes] = await Promise.all([
        api.get('/school-admin/classes', { params: { limit: 100 } }),
        api.get('/school-admin/subjects', { params: { limit: 100 } }),
        api.get('/school-admin/staff', { params: { limit: 100 } }),
      ]);

      if (clsRes.data.success) {
        const clsList = clsRes.data.data || [];
        setClasses(clsList);
        if (clsList.length > 0) {
          const matchedClass = preselectedClassId
            ? clsList.find((c) => (c.id || c._id) === preselectedClassId)
            : null;
          setForm((prev) => ({
            ...prev,
            classId: matchedClass ? matchedClass.id || matchedClass._id : clsList[0].id || clsList[0]._id,
          }));
        }
      }
      if (subRes.data.success) {
        setSubjects(subRes.data.data || []);
        if (subRes.data.data?.length > 0) {
          setForm((prev) => ({ ...prev, subjectId: subRes.data.data[0].id || subRes.data.data[0]._id }));
        }
      }
      if (stfRes.data.success) {
        setStaffList(stfRes.data.data || []);
        if (stfRes.data.data?.length > 0) {
          setForm((prev) => ({ ...prev, staffId: stfRes.data.data[0].id || stfRes.data.data[0]._id }));
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load assignment options.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Subject allocation is locked.');
      return;
    }

    if (!form.classId || !form.subjectId || !form.staffId) {
      setErrorMsg('Please select Class, Subject, and Teacher.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        periodsPerWeek: form.periodsPerWeek.trim() ? form.periodsPerWeek.trim() : null,
      };
      const res = await api.post('/school-admin/subjects/assign', payload);
      if (res.data.success) {
        navigate(fromPath, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to assign subject.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 font-semibold flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <span>Loading Assignment Data...</span>
      </div>
    );
  }

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => (location.state?.from ? navigate(fromPath) : navigate(-1))}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-xl border border-indigo-200">
          Faculty Mapping
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-indigo-800 to-purple-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">Assign Subject to Class</h2>
          <p className="text-[10px] text-indigo-100 mt-0.5">
            Map faculty teacher to specific section and assign weekly periods
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-indigo-200 flex-shrink-0">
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
              Target Classroom Section *
            </label>
            <select
              value={form.classId}
              disabled={isExpired}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              required
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="">-- Choose Class --</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name} - Section {c.section} {c.roomNumber ? `(Room: ${c.roomNumber})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Select Subject *
            </label>
            <select
              value={form.subjectId}
              disabled={isExpired}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              required
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="">-- Choose Subject --</option>
              {subjects.map((sub) => (
                <option key={sub.id || sub._id} value={sub.id || sub._id}>
                  {sub.name} ({sub.code || sub.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Appointed Subject Teacher *
            </label>
            <select
              value={form.staffId}
              disabled={isExpired}
              onChange={(e) => setForm({ ...form, staffId: e.target.value })}
              required
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="">-- Choose Faculty Teacher --</option>
              {staffList.map((st) => (
                <option key={st.id || st._id} value={st.id || st._id}>
                  👨‍🏫 {st.name} ({st.designation})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Weekly Teaching Periods <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              disabled={isExpired}
              value={form.periodsPerWeek}
              onChange={(e) =>
                setForm({ ...form, periodsPerWeek: e.target.value.replace(/\D/g, '') })
              }
              placeholder="e.g. 5 (Optional)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Optional: number of instructional periods allocated to this subject per week.
            </span>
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
              <span>Assignment Locked in Read-Only Mode</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-indigo-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <BookOpen className="w-5 h-5" />
              <span>{submitting ? 'Assigning...' : 'Confirm Subject Allocation'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default AssignSubject;

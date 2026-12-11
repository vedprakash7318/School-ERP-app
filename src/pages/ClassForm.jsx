import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  Layers,
  GraduationCap,
  Users2,
  AlertCircle,
  AlertTriangle,
  Lock,
  CheckCircle2,
} from 'lucide-react';

const ClassForm = () => {
  const { user } = useAuth();
  const isExpired = !user?.isSubscriptionActive;

  const { id } = useParams();
  const goBack = useSmartBack('/classes');
  const isEditing = Boolean(id && id !== 'undefined');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [staffList, setStaffList] = useState([]);

  const [form, setForm] = useState({
    name: '',
    section: 'A',
    capacity: '40',
    roomNumber: '',
    classTeacherId: '',
  });

  useEffect(() => {
    fetchMetaAndData();
  }, [id]);

  const fetchMetaAndData = async () => {
    setLoading(true);
    setErrorMsg('');

    try {
      // 1. Fetch available staff list for class teacher assignment
      try {
        const staffRes = await api.get('/school-admin/staff', { params: { limit: 100 } });
        if (staffRes.data.success) {
          setStaffList(staffRes.data.data || []);
        }
      } catch (staffErr) {
        console.warn('Could not fetch staff list:', staffErr);
      }

      // 2. If editing existing class, load its current configuration
      if (isEditing) {
        const clsRes = await api.get(`/school-admin/classes/${id}`);
        if (clsRes.data.success && clsRes.data.data) {
          const item = clsRes.data.data;
          setForm({
            name: item.name || '',
            section: item.section || 'A',
            capacity: String(item.capacity || '40'),
            roomNumber: item.roomNumber || '',
            classTeacherId: item.classTeacherId || (item.classTeacher?._id || item.classTeacher?.id) || '',
          });
        } else {
          setErrorMsg('Class record not found.');
        }
      }
    } catch (err) {
      console.error('Error loading class data:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to load class configuration data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Saving classes is locked until license renewal.');
      return;
    }
    setErrorMsg('');

    if (!form.name.trim() || !form.section.trim()) {
      setErrorMsg('Class Name and Section are required.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await api.put(`/school-admin/classes/${id}`, form);
      } else {
        await api.post('/school-admin/classes', form);
      }
      goBack('/classes', { replace: true });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save class changes.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <InlineLoader label="Loading class form..." />;
  }

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => goBack('/classes')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-xl border border-indigo-200">
          {isEditing ? 'Edit Class' : 'Create Class'}
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-indigo-800 to-purple-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">
            {isEditing ? 'Edit Class & Section' : 'Add New Class & Section'}
          </h2>
          <p className="text-[10px] text-indigo-100 mt-0.5">
            Configure section, student intake limit and assign class teacher
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-indigo-200 flex-shrink-0">
          <Layers className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {/* Class Details Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Class Grade / Standard *
              </label>
              <input
                type="text"
                required
                disabled={isExpired}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Class 1, Class 10, Nursery"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Section Name *
              </label>
              <input
                type="text"
                required
                disabled={isExpired}
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value.toUpperCase() })}
                placeholder="e.g. A, B, Blue"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Target Student Capacity
              </label>
              <input
                type="number"
                required
                min="1"
                disabled={isExpired}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                placeholder="40"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
              <span className="text-[9px] text-slate-400 block mt-0.5">
                Reference only — admissions stay unlimited above this number.
              </span>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Assigned Room Number
              </label>
              <input
                type="text"
                disabled={isExpired}
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                placeholder="e.g. 101, Lab-2"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Appointed Class Teacher
            </label>
            <select
              disabled={isExpired}
              value={form.classTeacherId}
              onChange={(e) => setForm({ ...form, classTeacherId: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="">-- No Class Teacher Assigned --</option>
              {staffList.map((st) => (
                <option key={st.id || st._id} value={st.id || st._id}>
                  {st.name}{st.phone ? ` (${st.phone})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          {isExpired ? (
            <button
              type="button"
              disabled
              className="w-full py-3.5 bg-slate-200 text-slate-500 font-extrabold text-sm rounded-2xl flex items-center justify-center gap-2 cursor-not-allowed border border-slate-300"
            >
              <Lock className="w-4 h-4" />
              <span>Locked in Read-Only Mode</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-indigo-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <Layers className="w-5 h-5" />
              <span>{submitting ? 'Saving Class...' : isEditing ? 'Save Class Changes' : 'Confirm & Create Class'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default ClassForm;

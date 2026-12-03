import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  GraduationCap,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

const StudentEdit = () => {
  const { user } = useAuth();
  const isExpired = !user?.isSubscriptionActive;

  const { id } = useParams();
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    classId: '',
    admissionNo: '',
    rollNo: '',
    firstName: '',
    lastName: '',
    gender: 'MALE',
    dob: '',
    parentName: '',
    parentPhone: '',
    email: '',
    address: '',
    bloodGroup: '',
    status: 'ACTIVE',
  });

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [clsRes, stuRes] = await Promise.all([
        api.get('/school-admin/classes', { params: { limit: 100 } }),
        api.get(`/school-admin/students/${id}`),
      ]);

      if (clsRes.data.success) {
        setClasses(clsRes.data.data || []);
      }
      if (stuRes.data.success) {
        const student = stuRes.data.data;
        setForm({
          classId: student.classId || (student.classRoom?._id || student.classRoom?.id) || '',
          admissionNo: student.admissionNo || '',
          rollNo: student.rollNo || '',
          firstName: student.firstName || '',
          lastName: student.lastName || '',
          gender: student.gender || 'MALE',
          dob: student.dob ? student.dob.split('T')[0] : '',
          parentName: student.parentName || '',
          parentPhone: student.parentPhone || '',
          email: student.email || '',
          address: student.address || '',
          bloodGroup: student.bloodGroup || '',
          status: student.status || 'ACTIVE',
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load student record.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Updating student records is locked until license renewal.');
      return;
    }
    setErrorMsg('');

    if (!form.firstName.trim()) {
      setErrorMsg('First Name is required.');
      return;
    }
    if (!form.parentName.trim() || !form.parentPhone.trim()) {
      setErrorMsg('Parent Name and Phone are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.put(`/school-admin/students/${id}`, form);
      if (res.data.success) {
        navigate(`/students/${id}`, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update student.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 font-semibold flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <span>Loading Student Data...</span>
      </div>
    );
  }

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <Link
          to={`/students/${id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Profile</span>
        </Link>
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
          Adm: {form.admissionNo}
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">Edit Student Record</h2>
          <p className="text-[10px] text-emerald-100/90 mt-0.5">
            Modify institutional roll, class assignment and personal info
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-200 flex-shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {/* Identifiers Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1">
                  <label className="text-[10px] font-bold text-slate-700">Admission No *</label>
                  <Lock className="w-2.5 h-2.5 text-slate-400" />
                </div>
                <span className="text-[9px] text-slate-400 font-medium">Locked</span>
              </div>
              <input
                type="text"
                required
                readOnly
                value={form.admissionNo}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-emerald-800 bg-slate-100/90 cursor-not-allowed select-none focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1">
                  <label className="text-[10px] font-bold text-slate-700">Class Roll No *</label>
                  <Lock className="w-2.5 h-2.5 text-slate-400" />
                </div>
                <span className="text-[9px] text-slate-400 font-medium">Locked</span>
              </div>
              <input
                type="text"
                required
                readOnly
                value={form.rollNo}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-700 bg-slate-100/90 cursor-not-allowed select-none focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Classroom & Section *
            </label>
            <select
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name} - Section {c.section}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Personal Info Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                First Name *
              </label>
              <input
                type="text"
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Last Name
              </label>
              <input
                type="text"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="MALE">Boy (Male)</option>
                <option value="FEMALE">Girl (Female)</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>
        </div>

        {/* Parent Details Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Father / Guardian Name *
              </label>
              <input
                type="text"
                required
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Father's Mobile *
              </label>
              <input
                type="tel"
                required
                value={form.parentPhone}
                onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="PENDING">PENDING</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="TRANSFERRED">TRANSFERRED</option>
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
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{submitting ? 'Saving Changes...' : 'Save Student Changes'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default StudentEdit;

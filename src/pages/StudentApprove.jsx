import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ArrowLeft,
  GraduationCap,
  User,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Lock,
  XCircle,
} from 'lucide-react';

const StudentApprove = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const { id } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    rollNo: '',
    classId: '',
  });

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [stuRes, clsRes] = await Promise.all([
        api.get(`/school-admin/students/${id}`),
        api.get('/school-admin/classes', { params: { limit: 100 } }),
      ]);

      if (stuRes.data.success) {
        const s = stuRes.data.data;
        setStudent(s);
        setForm({
          rollNo: s.rollNo?.startsWith('TMP') ? '1' : s.rollNo || '1',
          classId: s.classId || (s.classRoom?._id || s.classRoom?.id) || '',
        });
      }
      if (clsRes.data.success) {
        setClasses(clsRes.data.data || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load application details.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Enrolling students is locked until license renewal.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await api.patch(`/school-admin/students/${id}/approve`, form);
      if (res.data.success) {
        navigate(`/students/${id}`, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Approval failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (isExpired) {
      toast.lock('Subscription expired. Rejecting applications is disabled.');
      return;
    }
    if (!window.confirm(`Reject admission application for ${student?.firstName} ${student?.lastName}?`)) return;
    setSubmitting(true);
    try {
      await api.delete(`/school-admin/students/${id}`);
      navigate('/students', { replace: true });
    } catch (err) {
      toast.error('Failed to reject application');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 font-semibold flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <span>Loading Application...</span>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="p-4 space-y-4 max-w-full">
        <Link
          to="/students"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Students</span>
        </Link>
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{errorMsg || 'Student application not found.'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <Link
          to="/students"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Directory</span>
        </Link>
        <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
          Pending Verification
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-700 to-orange-700 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">Approve Online Admission</h2>
          <p className="text-[10px] text-amber-100 mt-0.5">
            Verify student information, allocate section and assign roll number
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-amber-200 flex-shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Applicant Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5 text-xs">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {student.firstName} {student.lastName}
            </h3>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">
              Adm No: {student.admissionNo} • Gender: {student.gender}
            </p>
          </div>
          <span className="text-[9px] font-black uppercase text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
            Pending Approval
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Father / Guardian</span>
            <strong className="text-slate-800">{student.parentName || 'N/A'}</strong>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Contact Phone</span>
            <strong className="text-slate-800 font-mono">{student.parentPhone || 'N/A'}</strong>
          </div>
        </div>

        {(student.lastClass || student.previousSchool) && (
          <div className="p-2.5 bg-slate-50 rounded-xl text-xs text-slate-600 space-y-0.5">
            <span className="font-bold block text-[10px] text-slate-500">Past Schooling:</span>
            <p>
              Class: {student.lastClass || 'N/A'} • School: {student.previousSchool || 'N/A'}
            </p>
            {student.lastDetails && <p className="italic">{student.lastDetails}</p>}
          </div>
        )}
      </div>

      {/* Enrollment Allocation Form */}
      <form onSubmit={handleApprove} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3 text-xs">
        <h4 className="text-xs font-extrabold text-slate-900 border-b border-slate-100 pb-1.5">
          Enrollment & Section Allocation
        </h4>

        <div>
          <label className="block text-[10px] font-bold text-slate-700 mb-1">
            Allocate Classroom & Section *
          </label>
          <select
            value={form.classId}
            onChange={(e) => setForm({ ...form, classId: e.target.value })}
            required
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            {classes.map((c) => (
              <option key={c.id || c._id} value={c.id || c._id}>
                {c.name} - Section {c.section}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-700 mb-1">
            Assign Official Roll Number *
          </label>
          <input
            type="text"
            required
            value={form.rollNo}
            onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
            placeholder="e.g. 1"
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="pt-2 flex gap-2">
          {isExpired ? (
            <div className="w-full py-3.5 bg-slate-200 text-slate-500 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-not-allowed border border-slate-300">
              <Lock className="w-4 h-4" />
              <span>Enrollment Locked in Read-Only Mode</span>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleReject}
                disabled={submitting}
                className="px-3.5 py-3 border border-rose-300 hover:bg-rose-50 text-rose-700 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2 active:scale-98 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Enrolling...' : 'Approve & Enroll Student'}</span>
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
};

export default StudentApprove;

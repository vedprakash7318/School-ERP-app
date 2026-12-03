import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import {
  ArrowLeft,
  Users2,
  Phone,
  Mail,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Lock,
} from 'lucide-react';

const StaffApprove = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    designation: 'Teacher',
    salary: '42000',
  });

  useEffect(() => {
    fetchApplication();
  }, [id]);

  const fetchApplication = async () => {
    try {
      const res = await api.get('/school-admin/staff/applications');
      if (res.data.success) {
        const found = res.data.data.find((a) => (a.id || a._id) === id);
        if (found) {
          setApplication(found);
          setForm({
            designation: found.subjectsTaught ? `${found.subjectsTaught} Teacher` : 'Teacher',
            salary: found.expectedSalary ? String(found.expectedSalary) : '42000',
          });
        } else {
          setErrorMsg('Application not found.');
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load application.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Approving staff applications is locked.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await api.post(`/school-admin/staff/applications/${id}/approve`, form);
      if (res.data.success) {
        navigate('/staff', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Approval failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (isExpired) {
      toast.lock('Subscription expired. Rejecting staff applications is disabled.');
      return;
    }
    if (!window.confirm(`Reject onboarding application from ${application?.name}?`)) return;
    setSubmitting(true);
    try {
      await api.post(`/school-admin/staff/applications/${id}/reject`);
      navigate('/staff', { replace: true });
    } catch (err) {
      toast.error('Failed to reject application');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 font-semibold flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <span>Loading Staff Application...</span>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="p-4 space-y-4 max-w-full">
        <Link
          to="/staff"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Staff</span>
        </Link>
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{errorMsg || 'Application not found.'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <Link
          to="/staff"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Staff</span>
        </Link>
        <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
          Verification
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-700 to-orange-700 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">Review Staff Application</h2>
          <p className="text-[10px] text-amber-100 mt-0.5">
            Public portal submission awaiting your verification
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-amber-200 flex-shrink-0">
          <Users2 className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Application Profile Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{application.name}</h3>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">{application.phone} • {application.email || 'No email'}</p>
          </div>
          <span className="text-[9px] font-black uppercase text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
            Pending
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Subjects / Teaching</span>
            <strong className="text-slate-800">{application.subjectsTaught || 'General'}</strong>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Experience</span>
            <strong className="text-slate-800">{application.experience || 'Fresher'}</strong>
          </div>
        </div>

        {application.expectedSalary && (
          <div className="p-2 bg-slate-50 rounded-xl text-xs flex justify-between items-center text-slate-700">
            <span>Expected Salary:</span>
            <strong className="font-mono text-emerald-700">₹{application.expectedSalary}/month</strong>
          </div>
        )}

        {application.coverNote && (
          <div className="p-2.5 bg-slate-50 rounded-xl text-xs text-slate-600">
            <span className="font-bold block text-[10px] text-slate-500 mb-0.5">Cover Note:</span>
            <p className="italic">{application.coverNote}</p>
          </div>
        )}
      </div>

      {/* Approval Allocation Form */}
      <form onSubmit={handleApprove} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3 text-xs">
        <h4 className="text-xs font-extrabold text-slate-900 border-b border-slate-100 pb-1.5">
          Approve & Allocate Position
        </h4>

        <div>
          <label className="block text-[10px] font-bold text-slate-700 mb-1">
            Assigned Designation *
          </label>
          <input
            type="text"
            required
            disabled={isExpired}
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            placeholder="e.g. Senior Maths Teacher"
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-700 mb-1">
            Confirmed Monthly Salary (₹) *
          </label>
          <input
            type="number"
            required
            disabled={isExpired}
            value={form.salary}
            onChange={(e) => setForm({ ...form, salary: e.target.value })}
            placeholder="e.g. 42000"
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
          />
        </div>

        <div className="pt-2 flex gap-2">
          {isExpired ? (
            <button
              type="button"
              disabled
              className="w-full py-3.5 bg-slate-100 text-slate-400 font-extrabold text-xs rounded-xl border border-slate-200 flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <Lock className="w-4 h-4" />
              <span>Onboarding Locked in Read-Only Mode</span>
            </button>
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
                <span>{submitting ? 'Approving...' : 'Approve & Create Staff'}</span>
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
};

export default StaffApprove;

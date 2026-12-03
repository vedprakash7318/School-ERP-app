import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  ArrowLeft,
  Users2,
  Phone,
  Mail,
  Briefcase,
  GraduationCap,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

const StaffForm = () => {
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
    phone: '',
    email: '',
    designation: 'Teacher',
    department: '',
    qualification: '',
    joiningDate: new Date().toISOString().split('T')[0],
    salary: '',
    status: 'ACTIVE',
    aadharNo: '',
    panNo: '',
    bankName: '',
    accountNo: '',
    ifscCode: '',
    pfUan: '',
  });

  useEffect(() => {
    if (isEditing) {
      fetchStaffDetails();
    }
  }, [id]);

  const fetchStaffDetails = async () => {
    try {
      const res = await api.get(`/school-admin/staff/${id}`);
      if (res.data.success) {
        const item = res.data.data;
        setForm({
          name: item.name || '',
          phone: item.phone || '',
          email: item.email || '',
          designation: item.designation || 'Teacher',
          department: item.department || '',
          qualification: item.qualification || '',
          joiningDate: item.joiningDate
            ? new Date(item.joiningDate).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0],
          salary: item.salary ? String(item.salary) : '',
          status: item.status || 'ACTIVE',
          aadharNo: item.aadharNo || '',
          panNo: item.panNo || '',
          bankName: item.bankName || '',
          accountNo: item.accountNo || '',
          ifscCode: item.ifscCode || '',
          pfUan: item.pfUan || '',
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load staff details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Registering or editing faculty is locked.');
      return;
    }

    if (!form.name.trim()) {
      setErrorMsg('Full Name is required.');
      return;
    }
    if (!form.phone.trim()) {
      setErrorMsg('Phone Number is required.');
      return;
    }
    if (!form.email.trim()) {
      setErrorMsg('Email Address is required for teacher login account.');
      return;
    }
    if (!form.designation.trim()) {
      setErrorMsg('Designation is required.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await api.put(`/school-admin/staff/${id}`, form);
      } else {
        await api.post('/school-admin/staff', form);
      }
      navigate('/staff', { replace: true });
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
        <span>Loading Staff Details...</span>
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
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
          {isEditing ? 'Edit Faculty' : 'New Faculty'}
        </span>
      </div>

      {/* Page Title Card */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">
            {isEditing ? 'Edit Faculty & Staff' : 'Register New Faculty'}
          </h2>
          <p className="text-[10px] text-emerald-100/90 mt-0.5">
            {isEditing ? 'Update faculty details and payroll' : 'Add teacher or operational staff to school'}
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-200 flex-shrink-0">
          <Users2 className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {/* Personal Details Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
            <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Users2 className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">1. Personal & Contact Info</span>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              disabled={isExpired}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Rajesh Kumar Sharma"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                maxLength={10}
                disabled={isExpired}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="10-digit Mobile"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Email Address * (For Teacher Login)
              </label>
              <input
                type="email"
                required
                disabled={isExpired}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="teacher@school.com"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>

          <div className="p-2 bg-emerald-50/80 border border-emerald-200/80 rounded-xl text-[10px] text-emerald-800 font-medium flex items-center gap-1.5">
            <span className="font-bold">🔐 Login Account:</span>
            <span>Teacher can log in with this Email and their Phone Number as the default password.</span>
          </div>
        </div>

        {/* Professional & Payroll Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
            <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">2. Professional Details & Payroll</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Designation *</label>
              <select
                disabled={isExpired}
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
              >
                <option value="Principal">Principal</option>
                <option value="Teacher">Teacher</option>
                <option value="Senior Teacher">Senior Teacher</option>
                <option value="HOD">HOD (Head of Dept)</option>
                <option value="Accountant">Accountant / Cashier</option>
                <option value="Librarian">Librarian</option>
                <option value="Lab Assistant">Lab Assistant</option>
                <option value="Administrative Staff">Administrative Staff</option>
                <option value="Security / Support">Support Staff</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Monthly Salary (₹)</label>
              <input
                type="number"
                disabled={isExpired}
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                placeholder="e.g. 45000"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Department
              </label>
              <input
                type="text"
                disabled={isExpired}
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g. Science, Primary"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Joining Date
              </label>
              <input
                type="date"
                disabled={isExpired}
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Highest Qualification (Optional)
            </label>
            <input
              type="text"
              disabled={isExpired}
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
              placeholder="e.g. M.Sc (Maths), B.Ed, CTET Qualified"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          {isEditing && (
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Account Status</label>
              <select
                disabled={isExpired}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="ON_LEAVE">ON_LEAVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
          )}
        </div>

        {/* 3. KYC & Bank Details */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
            <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">3. KYC & Bank Details</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Aadhar No</label>
              <input
                type="text"
                disabled={isExpired}
                value={form.aadharNo}
                onChange={(e) => setForm({ ...form, aadharNo: e.target.value })}
                placeholder="12-digit Aadhar"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">PAN No</label>
              <input
                type="text"
                disabled={isExpired}
                value={form.panNo}
                onChange={(e) => setForm({ ...form, panNo: e.target.value })}
                placeholder="e.g. ABCDE1234F"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono uppercase text-slate-800 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Bank Name</label>
              <input
                type="text"
                disabled={isExpired}
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                placeholder="e.g. State Bank of India"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Account No</label>
              <input
                type="text"
                disabled={isExpired}
                value={form.accountNo}
                onChange={(e) => setForm({ ...form, accountNo: e.target.value })}
                placeholder="Bank Account Number"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">IFSC Code</label>
              <input
                type="text"
                disabled={isExpired}
                value={form.ifscCode}
                onChange={(e) => setForm({ ...form, ifscCode: e.target.value })}
                placeholder="e.g. SBIN0001234"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono uppercase text-slate-800 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">PF / UAN</label>
              <input
                type="text"
                disabled={isExpired}
                value={form.pfUan}
                onChange={(e) => setForm({ ...form, pfUan: e.target.value })}
                placeholder="Optional UAN"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 disabled:bg-slate-50"
              />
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
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <Users2 className="w-5 h-5" />
              <span>{submitting ? 'Saving Staff...' : isEditing ? 'Save Staff Changes' : 'Confirm & Register Staff'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default StaffForm;

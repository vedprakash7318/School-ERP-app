import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import MonthlyAttendanceCalendar from '../components/MonthlyAttendanceCalendar';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { getCached, setCached } from '../utils/fastCache';
import { useSmartBack } from '../utils/navigation';
import {
  ArrowLeft,
  Edit2,
  Phone,
  Mail,
  Briefcase,
  Building2,
  GraduationCap,
  Calendar,
  CreditCard,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  BookOpen,
  Smartphone,
  Lock,
  CheckCircle2,
} from 'lucide-react';

const StaffProfile = () => {
  const { id } = useParams();
  const goBack = useSmartBack('/staff');
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();

  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const canManageStaff =
    ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role) ||
    (user?.role === 'PRINCIPAL' && user?.permissions?.staff !== 'NONE') ||
    user?.permissions?.staff === 'WRITE';

  const canManageAttendance =
    ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role) ||
    (user?.role === 'PRINCIPAL' && user?.permissions?.attendance !== 'NONE') ||
    ['READ', 'WRITE'].includes(user?.permissions?.attendance);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'overview') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const cachedStaffProfile = getCached(`staff:${id}`);
  const [staff, setStaff] = useState(cachedStaffProfile);
  const [loading, setLoading] = useState(!cachedStaffProfile);

  // Password Update Form
  const [pwdForm, setPwdForm] = useState({ newPassword: '', confirmPassword: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const fetchStaff = useCallback(async () => {
    if (!getCached(`staff:${id}`)) {
      setLoading(true);
    }
    try {
      const res = await api.get(`/school-admin/staff/${id}`);
      if (res.data.success) {
        setStaff(res.data.data);
        setCached(`staff:${id}`, res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load staff profile');
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (isExpired) {
      toast.lock('Subscription expired. Password updates are locked.');
      return;
    }
    if (pwdForm.newPassword.length < 6) {
      toast.warning('Password must be at least 6 characters long.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.warning('New password and confirm password do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await api.put(`/school-admin/staff/${id}/password`, {
        newPassword: pwdForm.newPassword,
      });
      if (res.data.success) {
        toast.success(res.data.message, 'Password Updated');
        setPwdForm({ newPassword: '', confirmPassword: '' });
        await fetchStaff();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading && !staff) {
    return <InlineLoader label="Loading staff profile..." />;
  }

  if (!staff) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm font-bold text-slate-500">Staff profile not found.</p>
        <button
          type="button"
          onClick={() => goBack('/staff')}
          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      </div>
    );
  }

  const isPrincipalOrSelf =
    staff.employeeCode === 'PRINCIPAL' ||
    (staff.designation || '').toLowerCase().trim() === 'principal' ||
    Boolean(user?.email && staff.email && user.email.toLowerCase().trim() === staff.email.toLowerCase().trim());

  return (
    <div className="p-4 space-y-4 pb-32 max-w-full">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goBack('/staff')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {canManageStaff && !isPrincipalOrSelf && (
          isExpired ? (
            <button
              type="button"
              onClick={() => toast.lock('Subscription expired. Editing staff is locked.')}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-400 font-bold text-xs rounded-xl border border-slate-200"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Edit Locked</span>
            </button>
          ) : (
            <Link
              to={`/staff/${staff.id}/edit`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </Link>
          )
        )}
      </div>

      {/* Hero Summary Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-xl flex items-center justify-center flex-shrink-0 shadow-sm">
          {staff.name?.charAt(0) || 'S'}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-black text-slate-900 truncate">{staff.name}</h2>
            <span
              className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border flex-shrink-0 ${
                staff.status === 'ACTIVE'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {staff.status}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-600">
            <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              {staff.designation}
            </span>
            {staff.employeeCode && (
              <span className="font-mono font-semibold text-slate-500">{staff.employeeCode}</span>
            )}
          </div>
          {staff.email && (
            <p className="text-[11px] text-slate-500 truncate mt-1">{staff.email}</p>
          )}
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-slate-200/80 p-1 rounded-2xl text-[11px] font-black text-center">
        {[
          { id: 'overview', label: 'Details' },
          { id: 'academics', label: 'Classes' },
          { id: 'attendance', label: 'Attendance' },
          { id: 'password', label: 'Password' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`py-2 px-1 rounded-xl transition-all ${
              activeTab === t.id
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: FULL DETAILS */}
      {activeTab === 'overview' && (
        <div className="space-y-3">
          {/* Employment & Contact */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
              Employment & Contact Info
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] text-slate-400 block">Phone Number</span>
                <a
                  href={`tel:${staff.phone}`}
                  className="font-mono font-bold text-slate-800 inline-flex items-center gap-1 hover:underline"
                >
                  <Phone className="w-3 h-3 text-emerald-600" />
                  {staff.phone}
                </a>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Department</span>
                <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-slate-400" />
                  {staff.department || 'General'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Qualification</span>
                <span className="font-bold text-slate-800">{staff.qualification || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Joining Date</span>
                <span className="font-mono font-semibold text-slate-800 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {staff.joiningDate
                    ? new Date(staff.joiningDate).toLocaleDateString('en-IN')
                    : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Monthly Salary</span>
                <span className="font-mono font-black text-emerald-700">
                  ₹{Number(staff.salary || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Attendance Phone</span>
                <span className="font-semibold text-slate-800 inline-flex items-center gap-1">
                  <Smartphone className="w-3 h-3 text-slate-400" />
                  {staff.registeredDeviceId ? 'Bound' : 'Not Bound'}
                </span>
              </div>
            </div>
          </div>

          {/* Login Account Summary */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Portal Login Account</span>
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block">Login Email</span>
                <span className="font-mono font-bold text-slate-800 inline-flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  {staff.email || 'Not configured'}
                </span>
              </div>
              {staff.loginAccount ? (
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Active
                </span>
              ) : (
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                  Pending Setup
                </span>
              )}
            </div>
          </div>

          {/* Bank & Statutory Details */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-slate-600" />
              <span>KYC & Bank Details</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] text-slate-400 block">Aadhar No</span>
                <span className="font-mono font-semibold text-slate-800">
                  {staff.aadharNo || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">PAN No</span>
                <span className="font-mono font-semibold text-slate-800">
                  {staff.panNo || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Bank Name</span>
                <span className="font-semibold text-slate-800">{staff.bankName || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Account No</span>
                <span className="font-mono font-semibold text-slate-800">
                  {staff.accountNo || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">IFSC Code</span>
                <span className="font-mono font-semibold text-slate-800">
                  {staff.ifscCode || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">PF / UAN</span>
                <span className="font-mono font-semibold text-slate-800">
                  {staff.pfUan || 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGNED CLASSES & SUBJECTS */}
      {activeTab === 'academics' && (
        <div className="space-y-3">
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2.5 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
              <span>Class Teacher Of</span>
            </h3>
            {(!staff.classTeacherOf || staff.classTeacherOf.length === 0) ? (
              <p className="text-slate-400 py-2">Not assigned as Class Teacher for any class.</p>
            ) : (
              <div className="space-y-2">
                {staff.classTeacherOf.map((c) => (
                  <Link
                    key={c.id}
                    to={`/classes/${c.id}`}
                    className="flex items-center justify-between p-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 font-bold text-emerald-950"
                  >
                    <span>
                      {c.name} - {c.section}
                    </span>
                    <span className="text-[10px] text-emerald-700">View Class &rarr;</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2.5 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              <span>Assigned Subjects</span>
            </h3>
            {(!staff.assignedSubjects || staff.assignedSubjects.length === 0) ? (
              <p className="text-slate-400 py-2">No subjects assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {staff.assignedSubjects.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-200"
                  >
                    <div>
                      <span className="font-extrabold text-slate-900 block">
                        {a.subject?.name || 'Subject'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {a.classRoom ? `${a.classRoom.name} - ${a.classRoom.section}` : 'Class'}
                      </span>
                    </div>
                    {a.subject?.code && (
                      <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {a.subject.code}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MONTHLY ATTENDANCE */}
      {activeTab === 'attendance' && (
        <MonthlyAttendanceCalendar
          staffId={staff.id}
          canManage={canManageAttendance}
          isExpired={isExpired}
        />
      )}

      {/* TAB 4: PASSWORD UPDATE (ADMIN / ALLOWED PERSON) */}
      {activeTab === 'password' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs space-y-3 text-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-900">Update Login Password</h3>
              <p className="text-[10px] text-slate-500">
                Login ID: <span className="font-mono font-bold">{staff.email || 'No Email'}</span>
              </p>
            </div>
          </div>

          {!canManageStaff ? (
            <p className="text-slate-500 py-3">
              You do not have permission to update staff passwords.
            </p>
          ) : !staff.email ? (
            <p className="text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-2xl">
              Add an email address in Edit Profile before setting a login password.
            </p>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  New Password (min 6 chars) *
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    minLength={6}
                    disabled={isExpired}
                    value={pwdForm.newPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                    placeholder="Enter new password"
                    className="w-full px-3 py-2 pr-9 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Confirm New Password *
                </label>
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  disabled={isExpired}
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  placeholder="Confirm new password"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={savingPwd || isExpired}
                className="w-full py-2.5 bg-slate-900 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-2xl shadow-md transition-colors flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-4 h-4" />
                <span>{savingPwd ? 'Updating Password...' : 'Update Staff Password'}</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default StaffProfile;

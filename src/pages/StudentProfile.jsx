import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StudentProfileSkeleton } from '../components/SkeletonLoader';
import { getCached, setCached } from '../utils/fastCache';
import { useSmartBack } from '../utils/navigation';
import api from '../services/api';
import {
  GraduationCap,
  ArrowLeft,
  ArrowUpRight,
  Printer,
  Calendar,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  BookOpen,
  User,
  ShieldCheck,
  CheckCircle2,
  Heart,
  FileText,
  Lock,
  Edit2,
  X,
  Save,
} from 'lucide-react';

const StudentProfile = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const { id } = useParams();
  const goBack = useSmartBack();
  const cachedProfile = getCached(`student:${id}`);
  const [profile, setProfile] = useState(cachedProfile);
  const [loading, setLoading] = useState(!cachedProfile);
  const isTeacherOrStaff = ['STAFF', 'TEACHER'].includes(user?.role);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [promoteModalOpen, setPromoteModalOpen] = useState(false);
  const [promoClasses, setPromoClasses] = useState([]);
  const [promoSessions, setPromoSessions] = useState([]);
  const [promoForm, setPromoForm] = useState({
    targetClassId: '',
    targetSessionId: '',
    rollNo: '',
    admissionFeeMode: 'DEFAULT', // DEFAULT | WAIVE | CHARGE
  });
  const [promoting, setPromoting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'overview';
  const activeTab = rawTab === 'idcard' ? 'overview' : rawTab; // overview, fees, academics

  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'overview') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      const res = await api.get(`/school-admin/students/${id}/profile?_t=${Date.now()}`);
      if (res.data.success) {
        setProfile(res.data.data);
        setCached(`student:${id}`, res.data.data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load student profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !profile) {
    return <StudentProfileSkeleton />;
  }

  if (!profile) return null;

  const student = profile.student || {};
  const fees = profile.fees || profile.ledger || {
    totalAnnualFee: 0,
    totalPaid: 0,
    pendingDue: 0,
    payments: [],
  };
  if (!fees.payments && profile.payments) {
    fees.payments = profile.payments;
  }
  if (fees.pendingDue === undefined && fees.balanceDue !== undefined) {
    fees.pendingDue = fees.balanceDue;
  }
  const feeStructure = profile.feeStructure || fees.feeStructure || null;
  const academics = profile.academics || { classTeacher: null, subjects: [] };

  const openTeacherEdit = () => {
    setEditForm({
      firstName: student.firstName || '',
      lastName: student.lastName || '',
      rollNo: student.rollNo || '',
      bloodGroup: student.bloodGroup || '',
      aadharNo: student.aadharNo || '',
      parentName: student.parentName || '',
      motherName: student.motherName || '',
      parentPhone: student.parentPhone || '',
      address: student.address || '',
    });
    setEditModalOpen(true);
  };

  const handleSaveTeacherEdit = async (e) => {
    e.preventDefault();
    if (isExpired) {
      toast.lock('Subscription expired. Updating student details is locked.');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await api.put(
        `/school-admin/teacher-portal/my-class-students/${student._id || student.id}`,
        editForm
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setEditModalOpen(false);
        await fetchProfile();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update student');
    } finally {
      setSavingEdit(false);
    }
  };

  const openPromoteModal = async () => {
    if (isExpired) {
      toast.lock('Subscription expired. Promoting students is locked.');
      return;
    }
    setPromoteModalOpen(true);
    try {
      const [clsRes, sessRes] = await Promise.all([
        api.get('/school-admin/classes', { params: { limit: 100 } }),
        api.get('/school-admin/sessions'),
      ]);
      const clsList = clsRes.data.success ? clsRes.data.data || [] : [];
      const sessList = sessRes.data.success ? sessRes.data.data || [] : [];
      setPromoClasses(clsList);
      setPromoSessions(sessList);
      const currentClsId = student.classRoom?._id || student.classRoom?.id;
      const otherClass = clsList.find((c) => (c.id || c._id) !== currentClsId);
      const activeSess = sessList.find((s) => s.isActive) || sessList[0];
      setPromoForm({
        targetClassId: otherClass ? otherClass.id || otherClass._id : '',
        targetSessionId: activeSess ? activeSess.id || activeSess._id : '',
        rollNo: '',
      });
    } catch (err) {
      toast.error('Failed to load classes for promotion');
    }
  };

  const handlePromoteSubmit = async (e) => {
    e.preventDefault();
    if (!promoForm.targetClassId) {
      toast.error('Please select the next class.');
      return;
    }
    setPromoting(true);
    try {
      const res = await api.post(`/school-admin/students/${student._id || student.id}/promote`, {
        targetClassId: promoForm.targetClassId,
        targetSessionId: promoForm.targetSessionId || undefined,
        rollNo: promoForm.rollNo.trim() || undefined,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setPromoteModalOpen(false);
        await fetchProfile();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Promotion failed');
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-28">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => goBack(isTeacherOrStaff ? '/teacher/my-class' : '/students')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-1.5">
          {!isExpired && (['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'].includes(user?.role) || profile.isClassTeacher) && (
            <button
              type="button"
              onClick={openPromoteModal}
              disabled={promoting}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-800 border border-indigo-200 font-bold text-xs rounded-xl"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Promote</span>
            </button>
          )}
          {!isExpired && !isTeacherOrStaff && (
            <Link
              to={`/students/${student._id || student.id}/edit`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-xl"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Link>
          )}
          {!isExpired && isTeacherOrStaff && profile.isClassTeacher && (
            <button
              type="button"
              onClick={openTeacherEdit}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Update</span>
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Hero Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 flex items-center gap-4">
        {student.photo ? (
          <img
            src={student.photo}
            alt="Student"
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-2xl flex items-center justify-center shadow-md shadow-emerald-600/30">
            {student.firstName.charAt(0)}
          </div>
        )}

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-lg font-black text-slate-900 leading-tight">
              {student.firstName} {student.lastName}
            </h2>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                student.status === 'ACTIVE'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {student.status}
            </span>
            {student.isPromoted && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-50 text-indigo-800 border border-indigo-200">
                Old / Promoted
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
              {student.classRoom?.name} - {student.classRoom?.section}
            </span>
            {student.isPromoted && student.promotedFromClass && (
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                From {student.promotedFromClass}
              </span>
            )}
            <span>•</span>
            <span className="font-mono font-bold text-emerald-700">Roll: {student.rollNo}</span>
            <span>•</span>
            <span className="font-mono text-slate-400">Adm: {student.admissionNo}</span>
          </div>
        </div>
      </div>

      {/* 3 Segmented Tabs */}
      <div className="grid grid-cols-3 bg-slate-200/80 p-1 rounded-2xl text-[11px] font-black text-center shadow-inner">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'overview' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fees')}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'fees' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Fees Ledger
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('academics')}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'academics' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Academics
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-3">
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
              Personal & Demographic
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[10px]">Gender:</span>
                <span className="font-bold text-slate-800">{student.gender}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Date of Birth:</span>
                <span className="font-mono font-semibold text-slate-800">
                  {student.dob ? new Date(student.dob).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Blood Group:</span>
                <span className="font-bold text-rose-600">{student.bloodGroup || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Category:</span>
                <span className="font-semibold text-slate-800">{student.category || 'General'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Aadhaar Number:</span>
                <span className="font-mono font-semibold text-slate-800">{student.aadharNo || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
              Parents & Residential Info
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[10px]">Father's Name:</span>
                <span className="font-bold text-slate-800">{student.parentName}</span>
                {student.fatherOccupation && (
                  <span className="text-[10px] text-slate-400 block">({student.fatherOccupation})</span>
                )}
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Mother's Name:</span>
                <span className="font-bold text-slate-800">{student.motherName || 'N/A'}</span>
                {student.motherOccupation && (
                  <span className="text-[10px] text-slate-400 block">({student.motherOccupation})</span>
                )}
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Primary Mobile:</span>
                <a href={`tel:${student.parentPhone}`} className="font-mono font-bold text-emerald-700 hover:underline">
                  {student.parentPhone}
                </a>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Secondary Contact:</span>
                <span className="font-mono text-slate-600">{student.secondaryPhone || 'N/A'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 block text-[10px]">Residential Address:</span>
                <span className="font-medium text-slate-800">{student.address || 'N/A'}</span>
              </div>
            </div>
          </div>

          {(student.isPromoted || (profile.promotionHistory && profile.promotionHistory.length > 0)) && (
            <div className="bg-indigo-50/60 rounded-3xl border border-indigo-200 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-indigo-200/70 pb-2">
                <h3 className="font-black text-indigo-950 uppercase tracking-wider text-[11px]">
                  Old Student &amp; Promotion History
                </h3>
                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                  Promoted Student
                </span>
              </div>

              {(profile.promotionHistory && profile.promotionHistory.length > 0
                ? profile.promotionHistory
                : [
                    {
                      fromClassName: student.promotedFromClass || 'Previous Class',
                      toClassName: `${student.classRoom?.name || ''} - ${student.classRoom?.section || ''}`,
                      promotedAt: student.promotedAt,
                      previousFeeSummary: null,
                    },
                  ]
              ).map((step, idx) => {
                const prevFee = step.previousFeeSummary;
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-indigo-100 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">
                        {step.fromClassName || 'Previous Class'} &rarr; {step.toClassName || 'Current Class'}
                      </span>
                      {step.promotedAt && (
                        <span className="text-[10px] font-mono text-slate-500">
                          {new Date(step.promotedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </div>
                    {prevFee && (
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                        <span className="text-slate-600 font-semibold">
                          {step.fromClassName} Fee Status:
                        </span>
                        <span
                          className={`font-black ${
                            prevFee.isCleared ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {prevFee.isCleared
                            ? `No Due (₹${(prevFee.totalPaid || 0).toLocaleString('en-IN')} Paid)`
                            : `₹${(prevFee.pendingDue || 0).toLocaleString('en-IN')} Due (Paid ₹${(prevFee.totalPaid || 0).toLocaleString('en-IN')})`}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {student.previousSchool && (
            <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2 text-xs">
              <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-1.5">
                Previous Academic Record
              </h3>
              <p className="text-slate-700">
                School: <strong className="text-slate-900">{student.previousSchool}</strong> ({student.previousBoard}) • Score: <strong className="text-emerald-700">{student.previousMarks}</strong>
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FEES LEDGER */}
      {activeTab === 'fees' && (
        <div className="space-y-3">
          {/* Summary Strip */}
          {(() => {
            const sessionTotal = fees.applicableSessionTotal ?? fees.totalAnnualFee ?? 0;
            const dueTillToday = fees.dueTillDate ?? sessionTotal;
            const paidVal = fees.totalPaid || 0;
            const dueNow = fees.pendingDue || 0;
            const fullSessionBal = fees.sessionBalanceDue ?? Math.max(0, sessionTotal - paidVal);
            const upcomingAmt = fees.upcomingFeeAmount ?? Math.max(0, fullSessionBal - dueNow);
            const applicableMonths = fees.applicableMonthsCount ?? 12;
            const elapsedMonths = fees.elapsedApplicableMonthsCount ?? applicableMonths;
            const upcomingMonths = fees.upcomingMonthsCount ?? 0;

            return (
              <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-3xl p-4 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-300 block">
                      {fees.currentClassName || `${student.classRoom?.name || ''} - ${student.classRoom?.section || ''}`} • Session Fee
                    </span>
                    <span className="text-[10px] text-emerald-100/80 font-mono">
                      Session: {fees.sessionName || student.academicSession?.name || 'Current'}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                      dueNow <= 0
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                        : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                    }`}
                  >
                    {dueNow <= 0 ? 'Dues Cleared' : 'Payment Due'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="bg-white/10 rounded-2xl p-2">
                    <span className="text-[9px] text-slate-300 block">Session Total</span>
                    <span className="text-sm font-black font-mono">
                      ₹{sessionTotal.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[8px] text-emerald-200/80 block">
                      {applicableMonths} mos cycle
                    </span>
                  </div>
                  <div className="bg-white/10 rounded-2xl p-2">
                    <span className="text-[9px] text-slate-300 block">Total Paid</span>
                    <span className="text-sm font-black text-emerald-300 font-mono">
                      ₹{paidVal.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[8px] text-emerald-200/80 block">This Class</span>
                  </div>
                  <div className="bg-white/10 rounded-2xl p-2">
                    <span className="text-[9px] text-slate-300 block">Due Till Today</span>
                    <span
                      className={`text-sm font-black font-mono ${
                        dueNow > 0 ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      ₹{dueNow.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[8px] text-emerald-200/80 block">
                      {elapsedMonths}/{applicableMonths} mos due
                    </span>
                  </div>
                </div>

                {/* Clear Session Fee Breakdown */}
                <div className="bg-black/20 rounded-2xl p-2.5 space-y-1 text-[10px] text-emerald-100/90 border border-white/10">
                  {fees.admissionFeeSkipped && (fees.skippedAdmissionAmount || 0) > 0 && (
                    <div className="flex items-center justify-between text-emerald-200">
                      <span>Class Annual Fee (₹{(fees.fullAnnualStructureFee || 0).toLocaleString('en-IN')}) − Admission Waived</span>
                      <span className="font-mono font-bold">-₹{(fees.skippedAdmissionAmount || 0).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span>Due Till Current Month ({fees.dueMonthsRangeLabel || `${elapsedMonths} mos`})</span>
                    <span className="font-mono font-bold text-white">₹{dueTillToday.toLocaleString('en-IN')}</span>
                  </div>
                  {upcomingMonths > 0 && (
                    <div className="flex items-center justify-between text-emerald-200/80">
                      <span>Upcoming Not Due Yet ({fees.upcomingMonthsRangeLabel || `${upcomingMonths} mos`})</span>
                      <span className="font-mono">₹{upcomingAmt.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1 border-t border-white/10 font-extrabold text-white">
                    <span>Full Session Remaining Balance</span>
                    <span className="font-mono">₹{fullSessionBal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {fees.admissionMonthLabel && (
                  <div className="flex items-center justify-between text-[10px] text-emerald-200/90 pt-0.5">
                    <span>
                      {fees.isPromoted
                        ? `Promoted${fees.promotedFromClass ? ` (${fees.promotedFromClass})` : ''}: ${fees.admissionMonthLabel}`
                        : `Admitted: ${fees.admissionMonthLabel}`}
                    </span>
                    {fees.isPromoted && (
                      <span className="font-bold">
                        {fees.admissionFeeSkipped ? 'Admission Fee Waived' : 'Re-Admission Applied'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Previous Class Fee Clearance Status (For Promoted / Old Students) */}
          {fees.isPromoted && (fees.promotionHistory?.length > 0 || fees.promotedFromClass) && (
            <div className="space-y-2">
              {(fees.promotionHistory && fees.promotionHistory.length > 0
                ? fees.promotionHistory
                : [
                    {
                      fromClassName: fees.promotedFromClass || 'Previous Class',
                      toClassName: `${student.classRoom?.name || ''} - ${student.classRoom?.section || ''}`,
                      promotedAt: student.promotedAt,
                      previousFeeSummary: null,
                    },
                  ]
              ).map((step, idx) => {
                const prevFee = step.previousFeeSummary;
                const cleared = prevFee ? Boolean(prevFee.isCleared) : true;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                      cleared
                        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2
                          className={`w-4 h-4 flex-shrink-0 ${
                            cleared ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        />
                        <span className="text-xs font-black truncate">
                          Old Student • Previous Class ({step.fromClassName || 'Prev'})
                        </span>
                      </div>
                      <p className="text-[10px] font-semibold mt-0.5 opacity-90">
                        {prevFee
                          ? cleared
                            ? `No pending due in ${step.fromClassName} (Total Paid: ₹${(prevFee.totalPaid || 0).toLocaleString('en-IN')})`
                            : `Pending due from ${step.fromClassName}: ₹${(prevFee.pendingDue || 0).toLocaleString('en-IN')} (Paid: ₹${(prevFee.totalPaid || 0).toLocaleString('en-IN')})`
                          : `Promoted from ${step.fromClassName} — previous dues settled`}
                      </p>
                    </div>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border flex-shrink-0 ${
                        cleared
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-amber-600 text-white border-amber-600'
                      }`}
                    >
                      {cleared ? 'No Due' : 'Prev Due'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Collect Action (Admin / Permitted only, not Teachers) */}
          {!isTeacherOrStaff && (
            <div className="flex items-center justify-between bg-emerald-50/80 p-3 rounded-2xl border border-emerald-200/80">
              <div>
                <span className="text-xs font-bold text-emerald-950 block">Fee Collection</span>
                <span className="text-[10px] text-emerald-700 font-medium">
                  {isExpired
                    ? 'Fee collection locked in Read-Only mode'
                    : 'Record payment installment or issue receipt'}
                </span>
              </div>
              {isExpired ? (
                <button
                  type="button"
                  onClick={() =>
                    toast.lock('Subscription expired. Fee collection is locked until license renewal.')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
                  title="Read-Only Mode: Fee collection disabled"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Collect Fee</span>
                </button>
              ) : (
                <Link
                  to={`/fees/collect?studentId=${student._id || student.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Collect Fee</span>
                </Link>
              )}
            </div>
          )}

          {/* Month-by-Month Fee Status Table */}
          {fees.monthlySchedule && fees.monthlySchedule.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-black text-slate-900 text-xs uppercase tracking-wider">
                  Monthly Fee Status
                </h3>
                <span className="text-[10px] font-bold text-slate-500">
                  {fees.monthlySchedule.filter((m) => m.status === 'DUE' || m.status === 'PARTIAL').length}{' '}
                  Months Due
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[11px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-black uppercase text-slate-400">
                      <th className="py-1.5 pr-2">Month / Head</th>
                      <th className="py-1.5 px-1.5 text-right">Fee</th>
                      <th className="py-1.5 px-1.5 text-right">Paid</th>
                      <th className="py-1.5 px-1.5 text-right">Due</th>
                      <th className="py-1.5 pl-1.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fees.oneTimeFee && fees.oneTimeFee.feeAmount > 0 && (
                      <tr>
                        <td className="py-2 pr-2 font-bold text-slate-800">Annual / One-Time</td>
                        <td className="py-2 px-1.5 text-right font-mono">
                          ₹{fees.oneTimeFee.feeAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-1.5 text-right font-mono text-emerald-700">
                          ₹{fees.oneTimeFee.paidAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-1.5 text-right font-mono text-rose-600 font-bold">
                          ₹{fees.oneTimeFee.dueAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 pl-1.5 text-right">
                          <span
                            className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border ${
                              fees.oneTimeFee.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : fees.oneTimeFee.status === 'PARTIAL'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {fees.oneTimeFee.status}
                          </span>
                        </td>
                      </tr>
                    )}
                    {fees.monthlySchedule.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-2 pr-2 font-bold text-slate-800">{row.month}</td>
                        <td className="py-2 px-1.5 text-right font-mono text-slate-700">
                          ₹{row.feeAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-1.5 text-right font-mono text-emerald-700">
                          ₹{row.paidAmount.toLocaleString('en-IN')}
                        </td>
                        <td
                          className={`py-2 px-1.5 text-right font-mono font-bold ${
                            row.dueAmount > 0 ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        >
                          ₹{row.dueAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 pl-1.5 text-right">
                          <span
                            className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border ${
                              row.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : row.status === 'PARTIAL'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : row.status === 'UPCOMING'
                                ? 'bg-slate-50 text-slate-500 border-slate-200'
                                : row.status === 'NO_FEE'
                                ? 'bg-slate-50 text-slate-400 border-slate-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {row.status === 'NO_FEE' ? 'N/A' : row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Applicable Fee Structure Breakdown if configured */}
          {feeStructure && feeStructure.heads && feeStructure.heads.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-black text-slate-900 text-xs uppercase tracking-wider">
                  Class Fee Structure ({feeStructure.className})
                </h3>
                <span className="text-[9px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {{
                    MONTHLY: 'Monthly',
                    QUARTERLY: 'Quarterly',
                    HALF_YEARLY: 'Half-Yearly',
                    ANNUALLY: 'Yearly',
                  }[feeStructure.billingCycle] || feeStructure.billingCycle || 'Monthly'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {feeStructure.heads.map((h, i) => {
                  const f = Number(h.frequency);
                  const cycleLabel = f === 12 ? 'Monthly' : f === 4 ? 'Quarterly' : f === 2 ? 'Half-Yearly' : 'Once / Annual';
                  const cyclePer = f === 12 ? '/mo' : f === 4 ? '/qtr' : f === 2 ? '/term' : 'once';
                  return (
                    <div
                      key={i}
                      className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                          {cycleLabel}
                        </span>
                        <span className="text-xs font-bold text-slate-800">{h.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono font-bold text-slate-900">
                          ₹{Number(h.amount).toLocaleString('en-IN')}{' '}
                          <span className="text-[10px] font-normal text-slate-500">{cyclePer}</span>
                        </span>
                        {f > 1 && (
                          <span className="text-[9px] font-mono text-emerald-700 block font-semibold">
                            (₹{(Number(h.amount) * f).toLocaleString('en-IN')}/yr)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Payment Receipts History */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="font-black text-slate-900 text-xs uppercase tracking-wider">
              Fee Receipts ({fees.payments?.length || 0})
            </h3>

            {!fees.payments || fees.payments.length === 0 ? (
              <p className="text-slate-400 text-xs py-4 text-center">No fee receipts issued yet.</p>
            ) : (
              fees.payments.map((p) => (
                <div
                  key={p.id || p._id}
                  className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-bold text-slate-900">{p.receiptNo}</span>
                      {p.paymentClassName && (
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded border ${
                            p.wasPromotedAfterPayment
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {p.paymentClassName}
                          {p.wasPromotedAfterPayment ? ' (Old Class)' : ''}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
                      {new Date(p.paymentDate).toLocaleDateString()} • {p.paymentMode}
                    </span>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <div>
                      <span className="font-black text-emerald-800 text-sm block">
                        ₹{Number(p.amountPaid).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <Link
                      to={`/fees/receipt/${p.id || p._id}`}
                      className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200"
                    >
                      Receipt
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ACADEMICS */}
      {activeTab === 'academics' && (
        <div className="space-y-3">
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
              Class Teacher Allocation
            </h3>
            {academics.classTeacher ? (
              <div className="flex items-center gap-3 pt-1">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 font-black text-sm flex items-center justify-center border border-amber-200">
                  {academics.classTeacher.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm">{academics.classTeacher.name}</h4>
                  <p className="text-[11px] text-slate-500">{academics.classTeacher.designation}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{academics.classTeacher.phone}</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-xs">No class teacher allocated yet.</p>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2.5 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
              Subjects & Faculty Taught
            </h3>
            {academics.subjects?.length === 0 ? (
              <p className="text-slate-400 text-xs">No subjects mapped to this class.</p>
            ) : (
              academics.subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center"
                >
                  <div>
                    <h5 className="font-bold text-slate-900">{sub.subject?.name}</h5>
                    <span className="text-[10px] text-slate-500">Teacher: {sub.staff?.name}</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {sub.periodsPerWeek} Periods/wk
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Class Teacher Quick Update Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveTeacherEdit}
            className="w-full max-w-[400px] bg-white rounded-3xl p-4 shadow-2xl border border-slate-200 space-y-3 max-h-[88vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900">Update Student Details</h3>
                <p className="text-[10px] text-slate-500">Adm: {student.admissionNo}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.firstName}
                  onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.lastName}
                  onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Roll No</label>
                <input
                  type="text"
                  value={editForm.rollNo}
                  onChange={(e) => setEditForm({ ...editForm, rollNo: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Blood Group</label>
                <input
                  type="text"
                  value={editForm.bloodGroup}
                  onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">Aadhaar Number (Optional)</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={editForm.aadharNo || ''}
                onChange={(e) =>
                  setEditForm({ ...editForm, aadharNo: e.target.value.replace(/\D/g, '').slice(0, 12) })
                }
                placeholder="12-digit Aadhaar"
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Father Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.parentName}
                  onChange={(e) => setEditForm({ ...editForm, parentName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Mother Name</label>
                <input
                  type="text"
                  value={editForm.motherName}
                  onChange={(e) => setEditForm({ ...editForm, motherName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">Parent Phone *</label>
              <input
                type="text"
                required
                value={editForm.parentPhone}
                onChange={(e) => setEditForm({ ...editForm, parentPhone: e.target.value })}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">Address</label>
              <textarea
                rows={2}
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <button
              type="submit"
              disabled={savingEdit}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-2xl flex items-center justify-center gap-1.5 shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>{savingEdit ? 'Saving...' : 'Save Student Changes'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Class Promotion Modal (e.g. LKG -> UKG) */}
      {promoteModalOpen && (() => {
        const sessionRemaining = fees.sessionBalanceDue ?? Math.max(0, (fees.applicableSessionTotal ?? 0) - (fees.totalPaid || 0));
        const isFeeUnpaid = sessionRemaining > 0;
        return (
          <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
            <form
              onSubmit={handlePromoteSubmit}
              className="w-full max-w-[400px] bg-white rounded-3xl p-4 shadow-2xl border border-slate-200 space-y-3 max-h-[88vh] overflow-y-auto text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Promote Student to Next Class</h3>
                  <p className="text-[10px] text-slate-500">
                    Current: {student.classRoom?.name} - {student.classRoom?.section}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPromoteModalOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isFeeUnpaid && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2">
                  <div className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-rose-950">
                        Promotion Locked — Full Fee Payment Required
                      </p>
                      <p className="text-[10px] font-semibold text-rose-800 mt-0.5">
                        Remaining Full Session Balance: <strong>₹{sessionRemaining.toLocaleString('en-IN')}</strong>{' '}
                        (Paid ₹{(fees.totalPaid || 0).toLocaleString('en-IN')} of ₹{(fees.applicableSessionTotal ?? fees.totalAnnualFee ?? 0).toLocaleString('en-IN')})
                      </p>
                    </div>
                  </div>
                  {!isTeacherOrStaff && (
                    <Link
                      to={`/fees/collect?studentId=${student._id || student.id}`}
                      onClick={() => setPromoteModalOpen(false)}
                      className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[11px] rounded-xl flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Collect Remaining Fee (₹{sessionRemaining.toLocaleString('en-IN')}) &rarr;</span>
                    </Link>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Next Class *</label>
                <select
                  required
                  disabled={isFeeUnpaid}
                  value={promoForm.targetClassId}
                  onChange={(e) => setPromoForm({ ...promoForm, targetClassId: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 disabled:opacity-50"
                >
                  <option value="">-- Select Next Class --</option>
                  {promoClasses.map((c) => {
                    const cid = c.id || c._id;
                    const isCurrent = cid === (student.classRoom?._id || student.classRoom?.id);
                    return (
                      <option key={cid} value={cid} disabled={isCurrent}>
                        {c.name} - {c.section}{isCurrent ? ' (Current Class)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Academic Session</label>
                  <select
                    disabled={isFeeUnpaid}
                    value={promoForm.targetSessionId}
                    onChange={(e) => setPromoForm({ ...promoForm, targetSessionId: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold disabled:opacity-50"
                  >
                    {promoSessions.map((s) => (
                      <option key={s.id || s._id} value={s.id || s._id}>
                        {s.name}{s.isActive ? ' (Active)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">New Roll No (Optional)</label>
                  <input
                    type="text"
                    disabled={isFeeUnpaid}
                    placeholder="Auto-assign next"
                    value={promoForm.rollNo}
                    onChange={(e) => setPromoForm({ ...promoForm, rollNo: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600">Re-Admission Admission Fee:</span>
                  <span
                    className={`font-black px-2 py-0.5 rounded-md border text-[10px] ${
                      profile.school?.chargeAdmissionFeeOnPromotion
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    {profile.school?.chargeAdmissionFeeOnPromotion ? 'YES (Included)' : 'NO (Regular Fee Only)'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Promotion is allowed only after 100% of current session fees are paid.
                </p>
              </div>

              <button
                type="submit"
                disabled={promoting || isFeeUnpaid || !promoForm.targetClassId}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black rounded-2xl flex items-center justify-center gap-1.5 shadow-md"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>
                  {isFeeUnpaid
                    ? 'Full Fee Payment Required'
                    : promoting
                    ? 'Promoting Student...'
                    : 'Confirm Promotion'}
                </span>
              </button>
            </form>
          </div>
        );
      })()}
    </div>
  );
};

export default StudentProfile;

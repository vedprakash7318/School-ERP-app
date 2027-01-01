import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FormSkeleton, FeeLedgerSkeleton } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import api from '../services/api';
import UpiQrCode from '../components/UpiQrCode';
import {
  ArrowLeft,
  CreditCard,
  User,
  AlertCircle,
  Receipt,
  Lock,
  Settings,
  QrCode,
  Landmark,
  UserCheck,
  Search,
  X,
  CheckCircle2,
} from 'lucide-react';

const FeeCollection = () => {
  const { user, isExpired: authExpired } = useAuth();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const navigate = useNavigate();
  const goBack = useSmartBack('/fees');
  const [searchParams] = useSearchParams();
  const preselectedStudentId = searchParams.get('studentId') || '';

  const [students, setStudents] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [schoolName, setSchoolName] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentLedger, setStudentLedger] = useState(null);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);

  const [form, setForm] = useState({
    studentId: preselectedStudentId,
    amountPaid: '',
    paymentMode: 'CASH',
    paymentMethodId: '',
    paymentMethodLabel: '',
    collectedByName: user?.name || '',
    transactionRef: '',
    remarks: '',
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [stuRes, pmRes] = await Promise.all([
        api.get('/school-admin/students', { params: { limit: 500, status: 'ACTIVE', compact: '1' } }),
        api.get('/school-admin/payment-methods'),
      ]);
      if (stuRes.data.success) {
        const list = stuRes.data.data || [];
        setStudents(list);
        if (preselectedStudentId) {
          handleStudentSelect(preselectedStudentId, list);
        }
      }
      if (pmRes.data.success) {
        setPaymentMethods((pmRes.data.data || []).filter((m) => m.isActive));
        setSchoolName(pmRes.data.schoolName || '');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load students or payment methods.');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentSelect = async (studentId, list = students) => {
    setForm((prev) => ({ ...prev, studentId }));
    const found = list.find((s) => (s.id || s._id) === studentId);
    setSelectedStudent(found || null);
    setShowStudentDropdown(false);
    if (found) {
      setStudentSearch(`${found.firstName} ${found.lastName} (Roll #${found.rollNo})`);
    } else {
      setStudentSearch('');
    }

    if (studentId) {
      setLoadingLedger(true);
      try {
        const res = await api.get(`/school-admin/fees/student-ledger/${studentId}`);
        if (res.data.success) {
          const data = res.data.data;
          setStudentLedger(data);
          if (data.student) {
            setSelectedStudent(data.student);
          }
          const dueVal = data.pendingDue ?? data.summary?.pendingDue ?? 0;
          setForm((prev) => ({
            ...prev,
            amountPaid: dueVal > 0 ? String(dueVal) : '',
          }));
        }
      } catch (err) {
        console.error('Ledger fetch error:', err);
      } finally {
        setLoadingLedger(false);
      }
    } else {
      setStudentLedger(null);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q || (selectedStudent && studentSearch === `${selectedStudent.firstName} ${selectedStudent.lastName} (Roll #${selectedStudent.rollNo})`)) {
      return true;
    }
    const fullName = `${s.firstName || ''} ${s.lastName || ''}`.toLowerCase();
    const father = (s.parentName || '').toLowerCase();
    const roll = String(s.rollNo || '').toLowerCase();
    const adm = String(s.admissionNo || '').toLowerCase();
    const cls = s.classRoom ? `${s.classRoom.name} ${s.classRoom.section}`.toLowerCase() : '';
    return fullName.includes(q) || father.includes(q) || roll.includes(q) || adm.includes(q) || cls.includes(q);
  });

  const handleModeChange = (mode) => {
    const matching = paymentMethods.filter((m) => m.type === mode);
    const first = matching[0] || null;
    setForm((prev) => ({
      ...prev,
      paymentMode: mode,
      paymentMethodId: first ? first._id : '',
      paymentMethodLabel: first ? first.label : mode === 'CASH' ? 'Cash Counter' : '',
    }));
  };

  const activeMethodsForMode = paymentMethods.filter((m) => m.type === form.paymentMode);
  const selectedMethod =
    activeMethodsForMode.find((m) => m._id === form.paymentMethodId) ||
    activeMethodsForMode[0] ||
    null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Fee collection is locked until license renewal.');
      return;
    }

    if (!form.studentId) {
      setErrorMsg('Please select a student to collect fee.');
      return;
    }
    if (!form.amountPaid || parseFloat(form.amountPaid) <= 0) {
      setErrorMsg('Please enter a valid amount.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/school-admin/fees/collect', form);
      if (res.data.success) {
        const receipt = res.data.data;
        navigate(`/fees/receipt/${receipt.id || receipt._id}`, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to collect fee.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <FormSkeleton fields={4} />;
  }

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => goBack('/fees')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
          Fee Counter
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">Collect Student Fee</h2>
          <p className="text-[10px] text-emerald-100/90 mt-0.5">
            Accept fees, update ledger & issue digital receipt
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-200 flex-shrink-0">
          <CreditCard className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {/* Step 1: Student Selection */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
            <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <User className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">1. Select Student</span>
          </div>

          <div className="relative">
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Search &amp; Choose Student (Name / Father Name / Roll No) *
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={studentSearch}
                onFocus={() => setShowStudentDropdown(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setStudentSearch(val);
                  setShowStudentDropdown(true);
                  if (!val.trim() && form.studentId) {
                    setForm((prev) => ({ ...prev, studentId: '' }));
                    setSelectedStudent(null);
                    setStudentLedger(null);
                  }
                }}
                placeholder="Type student name, father name, roll no or class..."
                className="w-full pl-9 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              {(studentSearch || form.studentId) && (
                <button
                  type="button"
                  onClick={() => {
                    setStudentSearch('');
                    setForm((prev) => ({ ...prev, studentId: '', amountPaid: '' }));
                    setSelectedStudent(null);
                    setStudentLedger(null);
                    setShowStudentDropdown(true);
                  }}
                  title="Clear selected student"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {showStudentDropdown && (
              <div className="mt-1.5 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-lg divide-y divide-slate-100 z-30 relative">
                {filteredStudents.length === 0 ? (
                  <div className="p-3 text-center text-[11px] text-slate-400">
                    No matching enrolled students found.
                  </div>
                ) : (
                  filteredStudents.slice(0, 50).map((s) => {
                    const sid = s.id || s._id;
                    const isPicked = sid === form.studentId;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => handleStudentSelect(sid)}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                          isPicked ? 'bg-emerald-50 text-emerald-900' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold block truncate">
                              {s.firstName} {s.lastName}
                            </span>
                            {s.isPromoted && (
                              <span className="text-[8px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.2 rounded flex-shrink-0">
                                Old • Promoted
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 block truncate">
                            Father: {s.parentName || 'N/A'} • Roll #{s.rollNo || 'N/A'} •{' '}
                            {s.classRoom ? `${s.classRoom.name} - ${s.classRoom.section}` : 'No Class'}
                          </span>
                        </div>
                        {isPicked && <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Student Ledger Summary Card */}
          {selectedStudent && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-sm font-black text-slate-900 leading-tight">
                    {selectedStudent.firstName} {selectedStudent.lastName}
                  </h4>
                  <p className="text-[11px] text-slate-700 font-semibold mt-0.5">
                    Father&apos;s Name: <span className="font-bold text-slate-900">{selectedStudent.parentName || 'N/A'}</span>
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Roll No: <strong className="font-mono text-emerald-700">#{selectedStudent.rollNo || 'N/A'}</strong> • Class:{' '}
                    {selectedStudent.classRoom
                      ? `${selectedStudent.classRoom.name} - ${selectedStudent.classRoom.section}`
                      : 'N/A'}
                  </p>
                </div>
                <span className="text-[9px] font-bold bg-white text-slate-700 px-2 py-0.5 rounded-full border border-slate-200 flex-shrink-0">
                  Adm: {selectedStudent.admissionNo}
                </span>
              </div>

              {loadingLedger ? (
                <FeeLedgerSkeleton />
              ) : studentLedger ? (
                (() => {
                  const sessionTotal =
                    studentLedger.applicableSessionTotal ?? studentLedger.totalAnnualFee ?? 0;
                  const dueTillToday = studentLedger.dueTillDate ?? sessionTotal;
                  const totalPaidVal = studentLedger.totalPaid ?? 0;
                  const dueNow = studentLedger.pendingDue ?? 0;
                  const fullSessionBalance =
                    studentLedger.sessionBalanceDue ?? Math.max(0, sessionTotal - totalPaidVal);
                  const upcomingAmt =
                    studentLedger.upcomingFeeAmount ?? Math.max(0, fullSessionBalance - dueNow);
                  const classLabel =
                    studentLedger.currentClassName ||
                    (selectedStudent.classRoom
                      ? `${selectedStudent.classRoom.name}${
                          selectedStudent.classRoom.section
                            ? ` - ${selectedStudent.classRoom.section}`
                            : ''
                        }`
                      : 'Current Class');
                  const sessLabel =
                    studentLedger.sessionName ||
                    selectedStudent.academicSession?.name ||
                    'Current Session';
                  const applicableMonths = studentLedger.applicableMonthsCount ?? 12;
                  const elapsedMonths = studentLedger.elapsedApplicableMonthsCount ?? applicableMonths;
                  const upcomingMonths = studentLedger.upcomingMonthsCount ?? 0;
                  const oneTimeAmt = studentLedger.oneTimeFee?.feeAmount || 0;
                  const monthlyFeeAmt = studentLedger.monthlyFeeAmount || 0;

                  return (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200/80">
                      {/* Session Scope Pill */}
                      <div className="flex items-center justify-between gap-2 px-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                          {classLabel} Fee Summary
                        </span>
                        <span className="text-[9px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
                          Session: {sessLabel}
                        </span>
                      </div>

                      {/* Primary 3 Cards: Session Total | Paid | Due Till Today */}
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-white p-2 rounded-xl border border-slate-200/90">
                          <span className="text-[9px] text-slate-500 block font-semibold">
                            Session Total
                          </span>
                          <strong className="text-xs font-black text-slate-900">
                            ₹{sessionTotal.toLocaleString('en-IN')}
                          </strong>
                          <span className="text-[8px] text-slate-400 block">
                            {applicableMonths} mos cycle
                          </span>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-slate-200/90">
                          <span className="text-[9px] text-emerald-700 block font-semibold">
                            Paid (This Class)
                          </span>
                          <strong className="text-xs font-black text-emerald-700">
                            ₹{totalPaidVal.toLocaleString('en-IN')}
                          </strong>
                          <span className="text-[8px] text-slate-400 block">
                            {sessLabel}
                          </span>
                        </div>
                        <div
                          className={`p-2 rounded-xl border ${
                            dueNow > 0
                              ? 'bg-amber-50 border-amber-200'
                              : 'bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          <span
                            className={`text-[9px] block font-bold ${
                              dueNow > 0 ? 'text-amber-800' : 'text-emerald-800'
                            }`}
                          >
                            Due Till Today
                          </span>
                          <strong
                            className={`text-xs font-black ${
                              dueNow > 0 ? 'text-amber-950' : 'text-emerald-900'
                            }`}
                          >
                            ₹{dueNow.toLocaleString('en-IN')}
                          </strong>
                          <span
                            className={`text-[8px] block font-semibold ${
                              dueNow > 0 ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {elapsedMonths}/{applicableMonths} mos due
                          </span>
                        </div>
                      </div>

                      {/* Clear Mathematical Breakdown */}
                      <div className="bg-white rounded-xl border border-slate-200/90 p-2.5 space-y-1 text-[10px]">
                        <div className="flex items-center justify-between text-slate-600">
                          <span>
                            {studentLedger.isPromoted ? 'Session Start' : 'Admitted'}:{' '}
                            <strong className="text-slate-800">
                              {studentLedger.admissionMonthLabel || 'N/A'}
                            </strong>
                          </span>
                          <span className="text-slate-500 font-semibold">How Due is Calculated</span>
                        </div>

                        {studentLedger.admissionFeeSkipped && studentLedger.skippedAdmissionAmount > 0 && (
                          <>
                            <div className="flex items-center justify-between text-slate-500 pt-1 border-t border-slate-100">
                              <span>Class Standard Annual Fee</span>
                              <span className="font-mono">
                                ₹{(studentLedger.fullAnnualStructureFee || 0).toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-emerald-700 font-semibold">
                              <span>Admission Fee Waived (Old Student)</span>
                              <span className="font-mono">
                                -₹{(studentLedger.skippedAdmissionAmount || 0).toLocaleString('en-IN')}
                              </span>
                            </div>
                          </>
                        )}

                        {oneTimeAmt > 0 && (
                          <div className="flex items-center justify-between text-slate-600 pt-1 border-t border-slate-100">
                            <span>Annual / One-Time Fee</span>
                            <span className="font-mono font-semibold text-slate-800">
                              ₹{oneTimeAmt.toLocaleString('en-IN')}
                            </span>
                          </div>
                        )}

                        {monthlyFeeAmt > 0 && (
                          <div className="flex items-center justify-between text-slate-600">
                            <span>
                              Monthly Fee (₹{monthlyFeeAmt.toLocaleString('en-IN')} × {applicableMonths} mos)
                            </span>
                            <span className="font-mono font-semibold text-slate-800">
                              ₹{(monthlyFeeAmt * applicableMonths).toLocaleString('en-IN')}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-slate-800 font-bold pt-1 border-t border-slate-100">
                          <span>
                            Due Till Today ({studentLedger.dueMonthsRangeLabel || `${elapsedMonths} mos`})
                          </span>
                          <span className="font-mono">₹{dueTillToday.toLocaleString('en-IN')}</span>
                        </div>

                        {upcomingMonths > 0 && (
                          <div className="flex items-center justify-between text-slate-500">
                            <span>
                              Upcoming Not Due Yet ({studentLedger.upcomingMonthsRangeLabel || `${upcomingMonths} mos`})
                            </span>
                            <span className="font-mono">₹{upcomingAmt.toLocaleString('en-IN')}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-slate-900 font-extrabold pt-1 border-t border-slate-100">
                          <span>Full Session Remaining Balance</span>
                          <span className="font-mono text-emerald-800">
                            ₹{fullSessionBalance.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {/* Old Student / Previous Class Tracked Separately */}
                      {studentLedger.isPromoted && (
                        <div className="text-[10px] px-2.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 space-y-1">
                          <div className="font-extrabold">
                            {studentLedger.admissionFeeSkipped
                              ? `Old Student • Promoted from ${studentLedger.promotedFromClass || 'Previous Class'} • Admission Fee Waived`
                              : `Old Student • Promoted from ${studentLedger.promotedFromClass || 'Previous Class'} • Re-Admission Fee Applied`}
                          </div>
                          {Array.isArray(studentLedger.promotionHistory) &&
                            studentLedger.promotionHistory.length > 0 &&
                            (() => {
                              const latest =
                                studentLedger.promotionHistory[studentLedger.promotionHistory.length - 1];
                              const pf = latest?.previousFeeSummary;
                              if (!pf) return null;
                              return (
                                <div
                                  className={`text-[9px] font-bold ${
                                    pf.isCleared ? 'text-emerald-700' : 'text-amber-800'
                                  }`}
                                >
                                  Previous Class ({latest.fromClassName || 'Prev'}) Record:{' '}
                                  {pf.isCleared
                                    ? `No Due (₹${(pf.totalPaid || 0).toLocaleString('en-IN')} Paid)`
                                    : `₹${(pf.pendingDue || 0).toLocaleString('en-IN')} Unpaid Before Promotion (Shown separately — not included in ${classLabel} fee above)`}
                                </div>
                              );
                            })()}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : null}
            </div>
          )}
        </div>

        {/* Step 2: Payment Particulars */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
            <div className="w-6 h-6 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Receipt className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">2. Payment Details</span>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Amount to Collect (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">₹</span>
              <input
                type="number"
                required
                min="1"
                value={form.amountPaid}
                onChange={(e) => setForm({ ...form, amountPaid: e.target.value })}
                placeholder="e.g. 5000"
                className="w-full pl-8 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm font-mono font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            {studentLedger && (studentLedger.pendingDue > 0 || studentLedger.sessionBalanceDue > 0) && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {studentLedger.pendingDue > 0 && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, amountPaid: String(studentLedger.pendingDue) }))}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                      String(form.amountPaid) === String(studentLedger.pendingDue)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Due Till Today: ₹{studentLedger.pendingDue.toLocaleString('en-IN')}
                  </button>
                )}
                {studentLedger.sessionBalanceDue > (studentLedger.pendingDue || 0) && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, amountPaid: String(studentLedger.sessionBalanceDue) }))
                    }
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                      String(form.amountPaid) === String(studentLedger.sessionBalanceDue)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Full Session: ₹{studentLedger.sessionBalanceDue.toLocaleString('en-IN')}
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] font-bold text-slate-700">Payment Mode *</label>
              <Link
                to="/fees/payment-methods"
                className="text-[10px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
              >
                <Settings className="w-3 h-3" />
                <span>Manage UPI / Bank</span>
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['CASH', 'UPI', 'BANK_TRANSFER'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleModeChange(mode)}
                  className={`py-2 text-[10px] font-bold rounded-xl border transition-all text-center ${
                    form.paymentMode === mode
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {mode === 'BANK_TRANSFER' ? 'BANK' : mode}
                </button>
              ))}
            </div>
          </div>

          {form.paymentMode === 'CASH' && (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-3 space-y-1.5">
              <label className="text-[10px] font-bold text-emerald-900 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Cash Collected By *</span>
              </label>
              <input
                type="text"
                required
                value={form.collectedByName}
                onChange={(e) => setForm({ ...form, collectedByName: e.target.value })}
                placeholder="Name of person receiving cash"
                className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          )}

          {form.paymentMode !== 'CASH' && (
            <div className="space-y-2.5">
              {activeMethodsForMode.length > 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5">
                  {activeMethodsForMode.length > 1 && (
                    <select
                      value={selectedMethod?._id || ''}
                      onChange={(e) => {
                        const found = activeMethodsForMode.find((m) => m._id === e.target.value);
                        setForm((prev) => ({
                          ...prev,
                          paymentMethodId: found?._id || '',
                          paymentMethodLabel: found?.label || '',
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                    >
                      {activeMethodsForMode.map((m) => (
                        <option key={m._id} value={m._id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {selectedMethod?.type === 'UPI' && (
                    <div className="text-center space-y-1.5">
                      <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-slate-800">
                        <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{selectedMethod.label}</span>
                      </div>
                      <UpiQrCode
                        upiId={selectedMethod.upiId}
                        payeeName={selectedMethod.payeeName || schoolName}
                        amount={form.amountPaid}
                        note={
                          selectedStudent
                            ? `Fee ${selectedStudent.firstName} ${selectedStudent.admissionNo}`
                            : 'School Fee'
                        }
                        size={150}
                      />
                      <p className="text-[11px] font-mono font-bold text-emerald-700">
                        UPI ID: {selectedMethod.upiId}
                      </p>
                    </div>
                  )}

                  {selectedMethod?.type === 'BANK_TRANSFER' && (
                    <div className="text-[11px] space-y-1">
                      <div className="flex items-center gap-1 font-bold text-slate-800">
                        <Landmark className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{selectedMethod.label}</span>
                      </div>
                      <p className="text-slate-600">
                        Bank: <strong>{selectedMethod.bankName}</strong> • Holder:{' '}
                        <strong>{selectedMethod.accountHolder}</strong>
                      </p>
                      <p className="font-mono text-slate-800">
                        A/c: <strong>{selectedMethod.accountNumber}</strong> • IFSC:{' '}
                        <strong>{selectedMethod.ifscCode}</strong>
                      </p>
                    </div>
                  )}

                  {(selectedMethod?.type === 'CHEQUE' || selectedMethod?.type === 'OTHER') &&
                    selectedMethod?.instructions && (
                      <p className="text-[11px] text-slate-700">{selectedMethod.instructions}</p>
                    )}
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-800 flex items-center justify-between">
                  <span>No {form.paymentMode === 'BANK_TRANSFER' ? 'Bank' : form.paymentMode} configured yet.</span>
                  <Link to="/fees/payment-methods" className="font-bold underline">
                    Add Now
                  </Link>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                  Transaction / Reference / UTR Number
                </label>
                <input
                  type="text"
                  value={form.transactionRef}
                  onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
                  placeholder="e.g. UPI / Cheque # / Ref #"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Remarks / Note (Optional)
            </label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="e.g. Quarter 1 fees, receipt issued"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting || isExpired}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
          >
            {isExpired ? (
              <>
                <Lock className="w-5 h-5" />
                <span>Subscription Expired (Read-Only)</span>
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                <span>{submitting ? 'Recording Payment...' : 'Confirm & Generate Receipt'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FeeCollection;

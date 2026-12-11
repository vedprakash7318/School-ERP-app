import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import api from '../services/api';
import {
  ArrowLeft,
  User,
  GraduationCap,
  CreditCard,
  School,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Lock,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Layers,
  ChevronRight,
  UserPlus,
  Receipt,
  Eye,
  Plus,
  ChevronDown,
} from 'lucide-react';

const getHeadCycleInfo = (frequency) => {
  const f = Number(frequency);
  if (f === 12) {
    return {
      label: 'Monthly',
      perText: '/ month',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    };
  }
  if (f === 4) {
    return {
      label: 'Quarterly',
      perText: '/ quarter',
      badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    };
  }
  if (f === 2) {
    return {
      label: 'Half-Yearly',
      perText: '/ term',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  return {
    label: 'Once / Annual',
    perText: 'one-time',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  };
};

const StudentAdmission = () => {
  const { user, isExpired: authExpired } = useAuth();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const goBack = useSmartBack('/students');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingAdmNo, setRefreshingAdmNo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Metadata from backend
  const [classes, setClasses] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [totalSchoolStudents, setTotalSchoolStudents] = useState(0);
  const [classStudentCount, setClassStudentCount] = useState(0);

  // Selected Class details
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedClassTeacher, setSelectedClassTeacher] = useState(null);
  const [classFeeStructure, setClassFeeStructure] = useState(null);

  // Form State
  const [form, setForm] = useState({
    admissionNo: '',
    rollNo: '',
    name: '',
    gender: 'MALE',
    dob: '',
    bloodGroup: '',
    aadharNo: '',
    fatherName: '',
    fatherMobile: '',
    email: '',
    motherName: '',
    address: '',
    lastClass: '',
    lastSchool: '',
    lastDetails: '',
  });

  // Custom Fee Structure state
  const [createFeeStructure, setCreateFeeStructure] = useState(false);
  const [feeForm, setFeeForm] = useState({
    totalAnnualFee: '30000',
    billingCycle: 'MONTHLY',
    tuitionFee: '2000',
    admissionFee: '5000',
    examFee: '1000',
  });

  // Success State
  const [admittedStudent, setAdmittedStudent] = useState(null);

  useEffect(() => {
    fetchInitialMeta();
  }, []);

  const fetchInitialMeta = async () => {
    try {
      const res = await api.get('/school-admin/students/admission-meta');
      if (res.data.success) {
        const { classes: clsList, activeSession: sess, nextAdmissionNo, totalStudentsInSchool } = res.data.data;
        setClasses(clsList || []);
        setActiveSession(sess);
        setTotalSchoolStudents(totalStudentsInSchool ?? 0);
        setForm((prev) => ({
          ...prev,
          admissionNo: nextAdmissionNo || `ADM-${new Date().getFullYear()}-001`,
        }));

        if (clsList && clsList.length > 0) {
          handleClassChange(clsList[0].id, clsList);
        }
      }
    } catch (err) {
      console.error('Failed to load admission meta', err);
      setErrorMsg('Failed to load classes and session data.');
    } finally {
      setLoading(false);
    }
  };

  const handleClassChange = async (clsId, classListToUse = classes) => {
    setSelectedClassId(clsId);
    if (!clsId) {
      setSelectedClassTeacher(null);
      setClassFeeStructure(null);
      setClassStudentCount(0);
      return;
    }

    const cls = classListToUse.find((c) => c.id === clsId || c._id === clsId);
    if (cls) {
      setSelectedClassTeacher(cls.classTeacher || null);
    }

    try {
      const res = await api.get(`/school-admin/students/admission-meta?classId=${clsId}`);
      if (res.data.success) {
        const { nextRollNo, classStudentCount: count, classFeeStructure: feeStruct, selectedClassInfo } = res.data.data;
        if (selectedClassInfo) {
          setSelectedClassTeacher(selectedClassInfo.classTeacher || null);
        }
        setClassFeeStructure(feeStruct || null);
        setClassStudentCount(count ?? 0);
        setForm((prev) => ({
          ...prev,
          rollNo: nextRollNo || '1',
        }));
      }
    } catch (err) {
      console.error('Error fetching class details', err);
    }
  };

  const handleRegenerateAdmissionNo = async () => {
    if (refreshingAdmNo) return;
    setRefreshingAdmNo(true);
    try {
      const res = await api.get('/school-admin/students/admission-meta');
      if (res.data.success && res.data.data.nextAdmissionNo) {
        setForm((prev) => ({
          ...prev,
          admissionNo: res.data.data.nextAdmissionNo,
        }));
        if (res.data.data.totalStudentsInSchool !== undefined) {
          setTotalSchoolStudents(res.data.data.totalStudentsInSchool);
        }
      }
    } catch {
      const year = new Date().getFullYear();
      setForm((prev) => ({
        ...prev,
        admissionNo: `ADM-${year}-001`,
      }));
    } finally {
      setRefreshingAdmNo(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. New student admission is locked until license renewal.');
      return;
    }

    if (!selectedClassId) {
      setErrorMsg('Please select a Class for admission.');
      return;
    }

    if (!form.name.trim()) {
      setErrorMsg('Student Full Name is required.');
      return;
    }

    if (!form.fatherName.trim()) {
      setErrorMsg("Father's Name is required.");
      return;
    }

    if (!form.fatherMobile.trim()) {
      setErrorMsg("Father's Mobile Number is required.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        classId: selectedClassId,
        academicSessionId: activeSession?._id || activeSession?.id,
        name: form.name.trim(),
        admissionNo: form.admissionNo.trim(),
        rollNo: form.rollNo.trim(),
        gender: form.gender,
        dob: form.dob || null,
        bloodGroup: form.bloodGroup.trim(),
        aadharNo: form.aadharNo.trim(),
        fatherName: form.fatherName.trim(),
        fatherMobile: form.fatherMobile.trim(),
        email: form.email.trim(),
        motherName: form.motherName.trim(),
        address: form.address.trim(),
        lastClass: form.lastClass.trim(),
        lastSchool: form.lastSchool.trim(),
        lastDetails: form.lastDetails.trim(),
      };

      if (!classFeeStructure && createFeeStructure) {
        payload.feeStructure = {
          billingCycle: feeForm.billingCycle,
          totalAnnualFee: parseFloat(feeForm.totalAnnualFee) || 0,
          heads: [
            { name: 'Tuition Fee', amount: parseFloat(feeForm.tuitionFee) || 0, frequency: 12 },
            { name: 'Admission Fee', amount: parseFloat(feeForm.admissionFee) || 0, frequency: 1 },
            { name: 'Examination Fee', amount: parseFloat(feeForm.examFee) || 0, frequency: 2 },
          ],
        };
      }

      const res = await api.post('/school-admin/students', payload);
      if (res.data.success) {
        const student = res.data.data;
        setAdmittedStudent({
          id: student.id || student._id,
          name: `${student.firstName} ${student.lastName}`.trim(),
          admissionNo: student.admissionNo,
          rollNo: student.rollNo,
          className: student.classRoom ? `${student.classRoom.name} - ${student.classRoom.section}` : 'N/A',
          teacherName: selectedClassTeacher?.name || 'Not Assigned',
        });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to complete admission. Please check details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForAnother = () => {
    const nextRoll = String(parseInt(form.rollNo || '1', 10) + 1);
    let nextAdm = form.admissionNo;
    const match = form.admissionNo.match(/^(.*-)(\d+)$/);
    if (match) {
      const num = parseInt(match[2], 10) + 1;
      nextAdm = `${match[1]}${String(num).padStart(3, '0')}`;
    }
    setAdmittedStudent(null);
    setClassStudentCount((prev) => prev + 1);
    setTotalSchoolStudents((prev) => prev + 1);
    setForm({
      admissionNo: nextAdm,
      rollNo: nextRoll,
      name: '',
      gender: 'MALE',
      dob: '',
      bloodGroup: '',
      aadharNo: '',
      fatherName: '',
      fatherMobile: '',
      email: '',
      motherName: '',
      address: '',
      lastClass: '',
      lastSchool: '',
      lastDetails: '',
    });
  };

  if (loading) {
    return <InlineLoader label="Loading admission form..." />;
  }

  // =========================================================================
  // SUCCESS SCREEN
  // =========================================================================
  if (admittedStudent) {
    return (
      <div className="p-4 space-y-4 animate-in fade-in max-w-full pb-20">
        <div className="bg-gradient-to-br from-emerald-800 to-teal-900 rounded-3xl text-white p-6 shadow-xl text-center space-y-3 relative overflow-hidden">
          <div className="w-16 h-16 rounded-3xl bg-white/20 backdrop-blur-md mx-auto flex items-center justify-center text-emerald-200 shadow-md">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 inline-block">
            Admission Completed
          </span>
          <h2 className="text-xl font-black">{admittedStudent.name}</h2>
          <p className="text-xs text-emerald-100 font-medium">
            Enrolled in <strong className="text-white">{admittedStudent.className}</strong>
          </p>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-emerald-700/60 text-xs">
            <div className="bg-white/10 rounded-2xl p-2.5">
              <span className="text-[10px] text-emerald-200 block font-medium">Admission No</span>
              <span className="font-mono font-bold text-sm text-white">{admittedStudent.admissionNo}</span>
            </div>
            <div className="bg-white/10 rounded-2xl p-2.5">
              <span className="text-[10px] text-emerald-200 block font-medium">Roll Number</span>
              <span className="font-mono font-bold text-sm text-white">Roll #{admittedStudent.rollNo}</span>
            </div>
          </div>

          <div className="p-2.5 bg-emerald-950/40 rounded-2xl text-[11px] text-emerald-200 flex items-center justify-center gap-1.5">
            <span>👨‍🏫 Class Teacher:</span>
            <strong className="text-white">{admittedStudent.teacherName}</strong>
          </div>
        </div>

        <div className="space-y-2.5">
          <Link
            to="/fees"
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 active:scale-98 transition-transform"
          >
            <Receipt className="w-4 h-4" />
            <span>Collect Admission Fee Now</span>
          </Link>

          <Link
            to={`/students/${admittedStudent.id}`}
            className="w-full py-3 bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-xs rounded-2xl border border-slate-200 shadow-xs flex items-center justify-center gap-2 active:scale-98 transition-transform"
          >
            <Eye className="w-4 h-4 text-emerald-600" />
            <span>View Student Profile & Records</span>
          </Link>

          <button
            onClick={handleResetForAnother}
            className="w-full py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-extrabold text-xs rounded-2xl border border-indigo-200 flex items-center justify-center gap-2 active:scale-98 transition-transform"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Admit Another Student</span>
          </button>

          <button
            type="button"
            onClick={() => goBack('/students')}
            className="w-full py-2.5 text-center text-xs font-bold text-slate-500 hover:text-slate-800 block"
          >
            ← Back
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN FORM VIEW
  // =========================================================================
  const selectedClass = classes.find((c) => c.id === selectedClassId);

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header Navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => goBack('/students')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200/80">
          Session: {activeSession?.name || 'Active Session'}
        </span>
      </div>

      {/* Page Title Card */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-2xl p-3.5 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-extrabold tracking-tight">New Student Admission</h2>
          <p className="text-[10px] text-emerald-100/90 mt-0.5">
            Sequential registration, class roll & fee mapping
          </p>
        </div>
        <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-emerald-200 flex-shrink-0">
          <UserPlus className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        {/* ================================================================= */}
        {/* 1. ADMISSION & ROLL ALLOCATION                                   */}
        {/* ================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">
                Identifiers & Roll Allocation
              </span>
            </div>
            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 whitespace-nowrap">
              Auto-Calculated
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1">
                  <label className="text-[10px] font-bold text-slate-700">Admission No *</label>
                  <Lock className="w-2.5 h-2.5 text-slate-400" />
                </div>
                <button
                  type="button"
                  disabled={refreshingAdmNo}
                  onClick={handleRegenerateAdmissionNo}
                  className="text-[9px] text-emerald-700 hover:text-emerald-900 disabled:opacity-50 font-bold flex items-center gap-0.5"
                  title="Refresh sequential count"
                >
                  <RefreshCw className={`w-2.5 h-2.5 ${refreshingAdmNo ? 'animate-spin' : ''}`} />
                  <span>Auto</span>
                </button>
              </div>
              <input
                type="text"
                required
                readOnly
                value={form.admissionNo}
                placeholder="Auto-calculated"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-emerald-800 bg-slate-100/90 cursor-not-allowed select-none focus:outline-none transition-all"
              />
              <span className="text-[9px] text-slate-400 font-medium block mt-1">
                Count: <strong>{totalSchoolStudents}</strong> enrolled
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1">
                  <label className="text-[10px] font-bold text-slate-700">Class Roll No *</label>
                  <Lock className="w-2.5 h-2.5 text-slate-400" />
                </div>
                <span className="text-[9px] font-bold text-emerald-700">
                  {classStudentCount} in class
                </span>
              </div>
              <input
                type="text"
                required
                readOnly
                value={form.rollNo}
                placeholder="Auto-assigned"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-700 bg-slate-100/90 cursor-not-allowed select-none focus:outline-none transition-all"
              />
              <span className="text-[9px] text-slate-500 font-medium block mt-1">
                Roll allocated: <strong>#{form.rollNo}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 2. STUDENT PERSONAL INFORMATION                                   */}
        {/* ================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
            <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <User className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              Student Information
            </span>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Student Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Aarav Sharma"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">Gender *</label>
              <div className="grid grid-cols-3 gap-1">
                {['MALE', 'FEMALE', 'OTHER'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setForm({ ...form, gender: g })}
                    className={`py-1.5 text-[10px] font-bold rounded-xl border transition-all text-center ${
                      form.gender === g
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {g === 'MALE' ? 'Boy' : g === 'FEMALE' ? 'Girl' : 'Other'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Blood Group <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <select
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              >
                <option value="">Select Blood Group</option>
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Aadhaar No <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={form.aadharNo}
                onChange={(e) =>
                  setForm({ ...form, aadharNo: e.target.value.replace(/\D/g, '').slice(0, 12) })
                }
                placeholder="12-digit Aadhaar"
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 3. PARENT & GUARDIAN DETAILS                                      */}
        {/* ================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
            <div className="w-6 h-6 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Phone className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              Parent & Contact Details
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Father's Name *
              </label>
              <input
                type="text"
                required
                value={form.fatherName}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                placeholder="e.g. Ramesh Sharma"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Father's Mobile *
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={form.fatherMobile}
                onChange={(e) => setForm({ ...form, fatherMobile: e.target.value })}
                placeholder="10-digit Mobile"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Email <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="parent@gmail.com"
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Mother's Name <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="text"
                value={form.motherName}
                onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                placeholder="e.g. Sunita Sharma"
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Residential Address <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House #, Street, City"
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>
        </div>

        {/* ================================================================= */}
        {/* 4. PREVIOUS SCHOOLING (Optional)                                  */}
        {/* ================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <School className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">
                Previous Schooling
              </span>
            </div>
            <span className="text-[9px] font-medium text-slate-400 whitespace-nowrap">
              Optional records
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Last Class Attended
              </label>
              <input
                type="text"
                value={form.lastClass}
                onChange={(e) => setForm({ ...form, lastClass: e.target.value })}
                placeholder="e.g. Class 4 / UKG"
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Last School Name
              </label>
              <input
                type="text"
                value={form.lastSchool}
                onChange={(e) => setForm({ ...form, lastSchool: e.target.value })}
                placeholder="e.g. St. Xavier School"
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Previous Marks / TC / Details
            </label>
            <input
              type="text"
              value={form.lastDetails}
              onChange={(e) => setForm({ ...form, lastDetails: e.target.value })}
              placeholder="e.g. 88% marks in final exam, TC attached"
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>
        </div>

        {/* ================================================================= */}
        {/* 5. CLASS & APPOINTED TEACHER ALLOCATION                           */}
        {/* ================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <GraduationCap className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">
                Class & Teacher Assignment
              </span>
            </div>
            <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200 whitespace-nowrap">
              Auto-Matched
            </span>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Current Admission Class *
            </label>
            <div className="relative">
              <select
                value={selectedClassId}
                onChange={(e) => handleClassChange(e.target.value)}
                required
                className="w-full pl-3 pr-8 py-2.5 bg-slate-50 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 appearance-none transition-all cursor-pointer"
              >
                <option value="">-- Choose Admission Class --</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} - Section {c.section} {c.roomNumber ? `(Room: ${c.roomNumber})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-indigo-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Live class enrollment count indicator */}
          {selectedClass && (
            <div className="flex items-center justify-between px-3 py-2 bg-indigo-50/60 rounded-xl border border-indigo-100 text-xs">
              <span className="text-slate-700 font-medium text-[11px]">
                Enrolled in <strong>{selectedClass.name} - {selectedClass.section}</strong>:
              </span>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-900 font-bold rounded-md text-[10px]">
                  {classStudentCount} Students
                </span>
                <span className="text-slate-400 font-bold">→</span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-black rounded-md text-[10px]">
                  New Roll #{form.rollNo}
                </span>
              </div>
            </div>
          )}

          {/* Dynamic Class Teacher Display Card */}
          {selectedClass && (
            <div className="p-3 bg-gradient-to-r from-indigo-50/80 to-slate-50 rounded-2xl border border-indigo-100 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-indigo-900 flex items-center gap-1">
                  👨‍🏫 Appointed Class Teacher
                </span>
                <span className="text-[9px] font-bold text-indigo-600 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                  {selectedClass.name}
                </span>
              </div>

              {selectedClassTeacher ? (
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <h4 className="text-xs font-black text-slate-900">
                      {selectedClassTeacher.name}
                    </h4>
                    <p className="text-[10px] text-slate-600">
                      {selectedClassTeacher.designation || 'Class Teacher'} • {selectedClassTeacher.phone || 'Phone on file'}
                    </p>
                  </div>
                  <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
                    Active
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-amber-800 font-medium pt-1 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>No class teacher assigned yet to this class.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* 6. FEE STRUCTURE FOR THIS CLASS                                   */}
        {/* ================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CreditCard className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">
                Class Fee Structure
              </span>
            </div>
            <span
              className={`text-[9px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                classFeeStructure
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  : 'text-amber-700 bg-amber-50 border-amber-200'
              }`}
            >
              {classFeeStructure ? 'Configured' : 'No Plan Set'}
            </span>
          </div>

          {classFeeStructure ? (
            <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                      Applicable Fee ({classFeeStructure.className})
                    </span>
                    <span className="text-[9px] font-black bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded-full">
                      Active
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-base font-black text-emerald-950 font-mono">
                      ₹{classFeeStructure.totalAnnualFee?.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700">
                      Total Annual Fee
                    </span>
                  </div>
                  <div className="text-[10px] text-emerald-800 font-medium mt-1 flex items-center gap-1.5">
                    <span className="text-emerald-700">Collection Cycle:</span>
                    <strong className="font-bold bg-white/90 px-1.5 py-0.5 rounded-md border border-emerald-200 text-emerald-900">
                      {classFeeStructure.billingCycle === 'MONTHLY'
                        ? 'Monthly Installments'
                        : classFeeStructure.billingCycle === 'QUARTERLY'
                        ? 'Quarterly (4 Terms)'
                        : classFeeStructure.billingCycle === 'HALF_YEARLY'
                        ? 'Half-Yearly (2 Terms)'
                        : classFeeStructure.billingCycle === 'ANNUALLY'
                        ? 'Annual (1 Time)'
                        : classFeeStructure.billingCycle || 'Standard'}
                    </strong>
                  </div>
                </div>
              </div>

              {classFeeStructure.heads && classFeeStructure.heads.length > 0 && (
                <div className="pt-2 border-t border-emerald-200/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-emerald-900 font-bold">
                    <span>Fee Breakdown Heads:</span>
                    <span className="text-[9px] text-emerald-700 font-medium">Payment Frequency</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {classFeeStructure.heads.map((h, i) => {
                      const cycle = getHeadCycleInfo(h.frequency);
                      const isMulti = Number(h.frequency) > 1;
                      const yearlyTotal = Number(h.amount) * (Number(h.frequency) || 1);
                      return (
                        <div
                          key={i}
                          className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-emerald-100 shadow-2xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border whitespace-nowrap ${cycle.badgeClass}`}
                            >
                              {cycle.label}
                            </span>
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {h.name}
                            </span>
                          </div>

                          <div className="text-right flex-shrink-0 ml-2">
                            <div className="text-xs font-mono font-bold text-slate-900">
                              ₹{Number(h.amount).toLocaleString('en-IN')}{' '}
                              <span className="text-[10px] font-sans font-medium text-slate-500">
                                {cycle.perText}
                              </span>
                            </div>
                            {isMulti && (
                              <div className="text-[9px] font-mono text-emerald-700 font-semibold">
                                (₹{yearlyTotal.toLocaleString('en-IN')}/yr)
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 bg-amber-50/60 rounded-2xl border border-amber-200/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-900">
                  No fee structure configured for {selectedClass?.name || 'this class'}
                </span>
                <button
                  type="button"
                  onClick={() => setCreateFeeStructure(!createFeeStructure)}
                  className="text-[10px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg border border-amber-300 transition-colors whitespace-nowrap"
                >
                  {createFeeStructure ? 'Close Builder' : '+ Set Fee'}
                </button>
              </div>

              {createFeeStructure ? (
                <div className="space-y-2 pt-2 border-t border-amber-200/80 text-xs animate-in fade-in">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-amber-950 mb-0.5">
                        Total Annual Fee (₹)
                      </label>
                      <input
                        type="number"
                        value={feeForm.totalAnnualFee}
                        onChange={(e) => setFeeForm({ ...feeForm, totalAnnualFee: e.target.value })}
                        className="w-full px-2 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-amber-950 mb-0.5">
                        Monthly Tuition (₹)
                      </label>
                      <input
                        type="number"
                        value={feeForm.tuitionFee}
                        onChange={(e) => setFeeForm({ ...feeForm, tuitionFee: e.target.value })}
                        className="w-full px-2 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-amber-950 mb-0.5">
                        Admission Fee (₹)
                      </label>
                      <input
                        type="number"
                        value={feeForm.admissionFee}
                        onChange={(e) => setFeeForm({ ...feeForm, admissionFee: e.target.value })}
                        className="w-full px-2 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-amber-950 mb-0.5">
                        Exam Fee (₹)
                      </label>
                      <input
                        type="number"
                        value={feeForm.examFee}
                        onChange={(e) => setFeeForm({ ...feeForm, examFee: e.target.value })}
                        className="w-full px-2 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-amber-700">
                    * Fee plan will be saved for all students in {selectedClass?.name || 'this class'}.
                  </p>
                </div>
              ) : (
                <p className="text-[10px] text-amber-700">
                  Optional: You can tap '+ Set Fee' to define the fees now, or set it later from the Fees module.
                </p>
              )}
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* SUBMIT ACTION BUTTON (With generous bottom breathing room)        */}
        {/* ================================================================= */}
        <div className="pt-2 pb-4">
          <button
            type="submit"
            disabled={submitting || isExpired}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-black text-sm rounded-2xl shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
          >
            {isExpired ? (
              <>
                <Lock className="w-4 h-4" />
                <span>Subscription Expired (Read-Only)</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>{submitting ? 'Admitting Student...' : 'Confirm & Take Admission'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StudentAdmission;

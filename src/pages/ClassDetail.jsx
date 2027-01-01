import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { DetailSkeleton } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ArrowLeft,
  ArrowUpRight,
  Layers,
  GraduationCap,
  Users2,
  BookOpen,
  CreditCard,
  Edit2,
  UserPlus,
  AlertCircle,
  Clock,
  DoorOpen,
  Lock,
  X,
  CheckSquare,
  Square,
} from 'lucide-react';

const ClassDetail = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const { id } = useParams();
  const goBack = useSmartBack('/classes');

  const [classData, setClassData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'subjects', 'students', 'fee'
  const [promoteModalOpen, setPromoteModalOpen] = useState(false);
  const [allClasses, setAllClasses] = useState([]);
  const [allSessions, setAllSessions] = useState([]);
  const [targetClassId, setTargetClassId] = useState('');
  const [targetSessionId, setTargetSessionId] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [promotionEligibility, setPromotionEligibility] = useState({});
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  const [promotingClass, setPromotingClass] = useState(false);
  const [schoolPolicy, setSchoolPolicy] = useState(false);
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [savingTeacher, setSavingTeacher] = useState(false);

  useEffect(() => {
    fetchClassDetails();
  }, [id]);

  const fetchClassDetails = async () => {
    if (!id || id === 'undefined') {
      setErrorMsg('Invalid or missing class ID.');
      setLoading(false);
      return;
    }

    try {
      const clsRes = await api.get(`/school-admin/classes/${id}`);
      if (clsRes.data.success) {
        setClassData(clsRes.data.data);
      } else {
        setErrorMsg('Class record not found.');
      }

      // Fetch enrolled students separately to ensure class renders even if students query fails
      try {
        const stuRes = await api.get('/school-admin/students', { params: { classId: id, limit: 500 } });
        if (stuRes.data.success) {
          setStudents(stuRes.data.data || []);
        }
      } catch (stuErr) {
        console.warn('Could not fetch students for class:', stuErr);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to load class details.');
    } finally {
      setLoading(false);
    }
  };

  const isClassTeacher = (() => {
    const ct = classData?.classTeacher;
    if (!ct || !user) return false;
    const ctEmail = (ct.email || '').toLowerCase().trim();
    const ctPhone = (ct.phone || '').trim();
    const uEmail = (user.email || '').toLowerCase().trim();
    const uPhone = (user.phone || '').trim();
    return Boolean((ctEmail && uEmail && ctEmail === uEmail) || (ctPhone && uPhone && ctPhone === uPhone));
  })();

  const canPromoteClass =
    !isExpired &&
    students.length > 0 &&
    (['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'].includes(user?.role) || isClassTeacher);

  const canManageClassTeacher =
    !isExpired && ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'].includes(user?.role);

  const openAssignTeacherModal = async () => {
    if (!canManageClassTeacher) return;
    setSelectedTeacherId(
      classData?.classTeacherId || classData?.classTeacher?._id || classData?.classTeacher?.id || ''
    );
    setTeacherModalOpen(true);
    setLoadingStaff(true);
    try {
      const res = await api.get('/school-admin/staff', { params: { limit: 200 } });
      if (res.data.success) {
        setStaffList((res.data.data || []).filter((st) => st.status !== 'INACTIVE'));
      }
    } catch (err) {
      toast.error('Failed to load staff list');
    } finally {
      setLoadingStaff(false);
    }
  };

  const handleSaveClassTeacher = async (e) => {
    e.preventDefault();
    if (savingTeacher) return;
    setSavingTeacher(true);
    try {
      const res = await api.put(`/school-admin/classes/${id}`, {
        classTeacherId: selectedTeacherId || '',
      });
      if (res.data.success) {
        setClassData(res.data.data);
        toast.success(
          res.data.data?.classTeacher?.name
            ? `Class Teacher assigned: ${res.data.data.classTeacher.name}`
            : 'Class Teacher removed'
        );
        setTeacherModalOpen(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update class teacher');
    } finally {
      setSavingTeacher(false);
    }
  };

  const openBulkPromoteModal = async () => {
    if (!canPromoteClass) return;
    setSelectedStudentIds([]);
    setPromotionEligibility({});
    setLoadingEligibility(true);
    setPromoteModalOpen(true);
    try {
      const [clsRes, sessRes, settingsRes, eligRes] = await Promise.all([
        api.get('/school-admin/classes', { params: { limit: 100 } }),
        api.get('/school-admin/sessions'),
        api.get('/school-admin/settings').catch(() => ({ data: { success: false } })),
        api.get(`/school-admin/classes/${id}/promotion-eligibility`).catch(() => ({ data: { success: false } })),
      ]);
      const clsList = clsRes.data.success ? clsRes.data.data || [] : [];
      const sessList = sessRes.data.success ? sessRes.data.data || [] : [];
      setAllClasses(clsList);
      setAllSessions(sessList);
      if (settingsRes.data?.success) {
        setSchoolPolicy(Boolean(settingsRes.data.data?.chargeAdmissionFeeOnPromotion));
      }
      const eligMap = eligRes.data?.success ? eligRes.data.data || {} : {};
      setPromotionEligibility(eligMap);
      const eligibleIds = students
        .map((s) => s.id || s._id)
        .filter((sid) => (eligMap[sid] ? eligMap[sid].isEligible : true));
      setSelectedStudentIds(eligibleIds);
      const nextCls = clsList.find((c) => (c.id || c._id) !== id);
      const activeSess = sessList.find((s) => s.isActive) || sessList[0];
      setTargetClassId(nextCls ? nextCls.id || nextCls._id : '');
      setTargetSessionId(activeSess ? activeSess.id || activeSess._id : '');
    } catch (err) {
      toast.error('Failed to load classes for bulk promotion');
    } finally {
      setLoadingEligibility(false);
    }
  };

  const toggleStudentSelection = (sid) => {
    const elig = promotionEligibility[sid];
    if (elig && !elig.isEligible) return;
    setSelectedStudentIds((prev) =>
      prev.includes(sid) ? prev.filter((item) => item !== sid) : [...prev, sid]
    );
  };

  const handleBulkPromote = async (e) => {
    e.preventDefault();
    if (!targetClassId) {
      toast.error('Please select the target class.');
      return;
    }
    if (selectedStudentIds.length === 0) {
      toast.error('Please select at least one student to promote.');
      return;
    }
    setPromotingClass(true);
    try {
      const res = await api.post(`/school-admin/classes/${id}/promote-students`, {
        targetClassId,
        targetSessionId: targetSessionId || undefined,
        studentIds: selectedStudentIds,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setPromoteModalOpen(false);
        await fetchClassDetails();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Class promotion failed');
    } finally {
      setPromotingClass(false);
    }
  };

  if (loading) {
    return <DetailSkeleton />;
  }

  if (!classData) {
    return (
      <div className="p-4 space-y-4 max-w-full">
        <button
          type="button"
          onClick={() => goBack('/classes')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{errorMsg || 'Class not found.'}</span>
        </div>
      </div>
    );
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
        {isExpired ? (
          <button
            type="button"
            onClick={() => toast.lock('Subscription expired. Editing class details is disabled.')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-400 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Edit Locked</span>
          </button>
        ) : (
          <Link
            to={`/classes/${id}/edit`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl border border-indigo-200 transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit Class</span>
          </Link>
        )}
      </div>

      {/* Class Banner */}
      <div className="bg-gradient-to-r from-indigo-800 to-purple-800 text-white rounded-3xl p-4 shadow-sm space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-200 bg-white/10 px-2 py-0.5 rounded-full inline-block mb-1">
              Section {classData.section}
            </span>
            <h2 className="text-xl font-black">{classData.name}</h2>
            <p className="text-xs text-indigo-100 mt-0.5">
              Room: <strong className="text-white">{classData.roomNumber || 'Not Allocated'}</strong>
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs font-mono font-bold text-indigo-200 block">Enrolled</span>
            <span className="text-lg font-black text-white">
              {students.length} / {classData.capacity}
            </span>
          </div>
        </div>

        {/* Teacher Card */}
        <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <GraduationCap className="w-4 h-4 text-indigo-300 flex-shrink-0" />
            <div className="min-w-0">
              <span className="text-indigo-200">Class Teacher: </span>
              <strong className="text-white">
                {classData.classTeacher?.name || 'Not Appointed'}
              </strong>
              {classData.classTeacher?.phone && (
                <span className="text-[10px] font-mono text-indigo-200 block">
                  {classData.classTeacher.phone}
                </span>
              )}
            </div>
          </div>
          {canManageClassTeacher && (
            <button
              type="button"
              disabled={savingTeacher}
              onClick={openAssignTeacherModal}
              className="px-2.5 py-1 bg-white/20 hover:bg-white/30 disabled:opacity-50 text-white font-extrabold text-[11px] rounded-xl border border-white/25 flex-shrink-0 active:scale-95 transition-all"
            >
              {classData.classTeacher ? 'Change' : '+ Assign'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 bg-slate-100 p-1 rounded-2xl text-[11px] font-bold text-center">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'students', label: `Students (${students.length})` },
          { key: 'subjects', label: 'Subjects' },
          { key: 'fee', label: 'Fees' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`py-1.5 rounded-xl transition-all ${
              activeTab === tab.key ? 'bg-white text-indigo-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-2.5 text-xs">
            <h3 className="font-extrabold text-slate-800 text-xs border-b border-slate-100 pb-2">
              Class Summary & Metrics
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 block font-medium">Standard / Grade</span>
                <strong className="text-sm font-extrabold text-slate-900">{classData.name}</strong>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 block font-medium">Section</span>
                <strong className="text-sm font-extrabold text-slate-900">{classData.section}</strong>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 block font-medium">Room Number</span>
                <strong className="text-xs font-bold text-slate-800">{classData.roomNumber || 'N/A'}</strong>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 block font-medium">Target Intake</span>
                <strong className="text-xs font-bold text-emerald-700 block">
                  {classData.capacity} Students
                </strong>
                <span className="text-[9px] text-slate-400 font-semibold">Unlimited admissions allowed</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/students/admission"
              className="py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5 active:scale-98 transition-transform"
            >
              <UserPlus className="w-4 h-4" />
              <span>Admit Student</span>
            </Link>
            <Link
              to="/subjects/assign"
              state={{ from: `/classes/${id}`, fromLabel: 'Back to Class', classId: id }}
              className="py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-indigo-600/30 flex items-center justify-center gap-1.5 active:scale-98 transition-transform"
            >
              <BookOpen className="w-4 h-4" />
              <span>+ Assign Subject</span>
            </Link>
          </div>

          {canPromoteClass && (
            <button
              type="button"
              disabled={promotingClass}
              onClick={openBulkPromoteModal}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-black text-xs rounded-2xl shadow-md shadow-indigo-600/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Promote Whole Class ({students.length} Students)</span>
            </button>
          )}
        </div>
      )}

      {/* TAB 2: STUDENTS */}
      {activeTab === 'students' && (
        <div className="space-y-2.5">
          {canPromoteClass && (
            <div className="flex items-center justify-between bg-indigo-50 border border-indigo-200 rounded-2xl px-3.5 py-2.5">
              <div>
                <span className="text-xs font-extrabold text-indigo-950 block">
                  Promote Class Students
                </span>
                <span className="text-[10px] text-indigo-700">
                  Move all or selected students to the next class in 1 click
                </span>
              </div>
              <button
                type="button"
                disabled={promotingClass}
                onClick={openBulkPromoteModal}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl flex items-center gap-1 shadow-xs"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Promote Class</span>
              </button>
            </div>
          )}
          {students.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
              <p>No students enrolled in this class yet.</p>
              <Link
                to="/students/admission"
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-xl"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Admit First Student</span>
              </Link>
            </div>
          ) : (
            students.map((s) => (
              <Link
                key={s.id || s._id}
                to={`/students/${s.id || s._id}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 flex items-center justify-between hover:border-indigo-300 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-800 font-black text-xs flex items-center justify-center border border-indigo-200">
                    {s.rollNo}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-xs font-extrabold text-slate-900">
                        {s.firstName} {s.lastName}
                      </h4>
                      {s.isPromoted && (
                        <span className="text-[8px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.2 rounded">
                          Old{s.promotedFromClass ? ` • From ${s.promotedFromClass}` : ''}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">Adm: {s.admissionNo}</span>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                  Profile &rarr;
                </span>
              </Link>
            ))
          )}
        </div>
      )}

      {/* TAB 3: SUBJECTS */}
      {activeTab === 'subjects' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 px-3.5 py-2.5">
            <span className="text-xs font-extrabold text-slate-800">
              Assigned Subjects ({classData.assignments?.length || 0})
            </span>
            <Link
              to="/subjects/assign"
              state={{ from: `/classes/${id}`, fromLabel: 'Back to Class', classId: id }}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs active:scale-95 transition-transform"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>+ Assign Subject</span>
            </Link>
          </div>

          {classData.assignments?.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
              <p>No subjects mapped to this class yet.</p>
            </div>
          ) : (
            classData.assignments?.map((a) => (
              <div
                key={a.id}
                className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs flex justify-between items-center text-xs"
              >
                <div>
                  <h5 className="font-extrabold text-slate-900">{a.subject?.name}</h5>
                  <span className="text-[10px] text-slate-500">Teacher: {a.staff?.name || 'Unassigned'}</span>
                </div>
                <span className="text-[10px] font-mono font-bold text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-xl border border-indigo-200">
                  {Number(a.periodsPerWeek) > 0 ? `${a.periodsPerWeek} Periods/wk` : 'Assigned'}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: FEES */}
      {activeTab === 'fee' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3 text-xs">
          <h3 className="font-extrabold text-slate-900 text-xs border-b border-slate-100 pb-2">
            Class Fee Policy
          </h3>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            Fee structures configured for base grade <strong className="text-slate-900">"{classData.name}"</strong> apply automatically to every student in section {classData.section}.
          </p>
          <Link
            to="/fee-structure"
            className="block text-center py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/30 active:scale-98 transition-transform"
          >
            Configure Fee Structure for {classData.name}
          </Link>
        </div>
      )}

      {/* Assign / Change Class Teacher Modal */}
      {teacherModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveClassTeacher}
            className="w-full max-w-[400px] bg-white rounded-3xl p-4 shadow-2xl border border-slate-200 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Assign Class Teacher
                </h3>
                <p className="text-[10px] text-slate-500">
                  {classData.name} - Section {classData.section}
                </p>
              </div>
              <button
                type="button"
                disabled={savingTeacher}
                onClick={() => setTeacherModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Select Teacher / Staff
              </label>
              {loadingStaff ? (
                <div className="py-3 text-center text-[11px] text-slate-400 font-semibold">
                  Loading staff members...
                </div>
              ) : (
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  <option value="">-- No Class Teacher Assigned --</option>
                  {staffList.map((st) => (
                    <option key={st.id || st._id} value={st.id || st._id}>
                      {st.name} {st.phone ? `(${st.phone})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={savingTeacher}
                onClick={() => setTeacherModalOpen(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTeacher || loadingStaff}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black rounded-xl shadow-sm"
              >
                {savingTeacher ? 'Saving...' : 'Save Class Teacher'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Whole-Class Promotion Modal */}
      {promoteModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleBulkPromote}
            className="w-full max-w-[420px] bg-white rounded-3xl p-4 shadow-2xl border border-slate-200 space-y-3 max-h-[88vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Promote Class: {classData.name} - {classData.section}
                </h3>
                <p className="text-[10px] text-slate-500">
                  Select target class &amp; students to promote together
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

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Next Class *</label>
                <select
                  required
                  value={targetClassId}
                  onChange={(e) => setTargetClassId(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                >
                  <option value="">-- Select Class --</option>
                  {allClasses.map((c) => {
                    const cid = c.id || c._id;
                    const isSame = cid === id;
                    return (
                      <option key={cid} value={cid} disabled={isSame}>
                        {c.name} - {c.section}{isSame ? ' (Current)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Academic Session</label>
                <select
                  value={targetSessionId}
                  onChange={(e) => setTargetSessionId(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  {allSessions.map((s) => (
                    <option key={s.id || s._id} value={s.id || s._id}>
                      {s.name}{s.isActive ? ' (Active)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              {(() => {
                const eligibleIds = students
                  .map((s) => s.id || s._id)
                  .filter((sid) => (promotionEligibility[sid] ? promotionEligibility[sid].isEligible : true));
                const unpaidCount = students.length - eligibleIds.length;
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-600">
                        Students ({selectedStudentIds.length}/{eligibleIds.length} Eligible)
                      </span>
                      {eligibleIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedStudentIds(
                              selectedStudentIds.length === eligibleIds.length ? [] : eligibleIds
                            )
                          }
                          className="text-[10px] font-extrabold text-indigo-700 hover:underline"
                        >
                          {selectedStudentIds.length === eligibleIds.length ? 'Deselect All' : 'Select All Paid'}
                        </button>
                      )}
                    </div>

                    {unpaidCount > 0 && (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-900">
                        {unpaidCount} student{unpaidCount > 1 ? 's have' : ' has'} unpaid session fees and cannot be promoted until 100% fee payment is completed.
                      </div>
                    )}

                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 bg-slate-50/50">
                      {loadingEligibility ? (
                        <div className="p-3 text-center text-[11px] text-slate-500">
                          Checking full session fee clearance...
                        </div>
                      ) : (
                        students.map((s) => {
                          const sid = s.id || s._id;
                          const elig = promotionEligibility[sid];
                          const isLocked = Boolean(elig && !elig.isEligible);
                          const checked = !isLocked && selectedStudentIds.includes(sid);
                          return (
                            <div
                              key={sid}
                              onClick={() => !isLocked && toggleStudentSelection(sid)}
                              className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
                                isLocked ? 'bg-rose-50/50 cursor-not-allowed' : 'hover:bg-white cursor-pointer'
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block truncate">
                                  {s.firstName} {s.lastName}
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono block">
                                  Roll #{s.rollNo} • Adm: {s.admissionNo}
                                </span>
                                {isLocked && (
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-[9px] font-black text-rose-700">
                                      ₹{(elig.sessionBalanceDue || 0).toLocaleString('en-IN')} Due
                                    </span>
                                    <Link
                                      to={`/fees/collect?studentId=${sid}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-[9px] font-extrabold text-emerald-700 underline"
                                    >
                                      Collect Fee &rarr;
                                    </Link>
                                  </div>
                                )}
                              </div>
                              {isLocked ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px] font-black border border-rose-200 flex-shrink-0">
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>Fee Due</span>
                                </span>
                              ) : checked ? (
                                <CheckSquare className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-300 flex-shrink-0" />
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">Re-Admission Fee (Settings):</span>
                <span
                  className={`font-black px-2 py-0.5 rounded-md border text-[10px] ${
                    schoolPolicy
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {schoolPolicy ? 'YES (Admission Fee Charged)' : 'NO (Regular Fee Only)'}
                </span>
              </div>
              <p className="text-[10px] text-slate-500">
                All promoted students will be charged monthly fees from Session Start (April) for all 12 months.
              </p>
            </div>

            <button
              type="submit"
              disabled={promotingClass || selectedStudentIds.length === 0 || !targetClassId}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black rounded-2xl flex items-center justify-center gap-1.5 shadow-md"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>
                {promotingClass
                  ? 'Promoting Class...'
                  : `Promote ${selectedStudentIds.length} Student${selectedStudentIds.length === 1 ? '' : 's'}`}
              </span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ClassDetail;

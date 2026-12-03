import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ArrowLeft,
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
  const navigate = useNavigate();

  const [classData, setClassData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'subjects', 'students', 'fee'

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
        const stuRes = await api.get('/school-admin/students', { params: { classId: id, limit: 100 } });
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

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 font-semibold flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <span>Loading Class Dashboard...</span>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="p-4 space-y-4 max-w-full">
        <Link
          to="/classes"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Classes</span>
        </Link>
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
        <Link
          to="/classes"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Classes</span>
        </Link>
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
        <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-indigo-300" />
            <span>Class Teacher:</span>
            <strong className="text-white">
              {classData.classTeacher?.name || 'Not Appointed'}
            </strong>
          </div>
          {classData.classTeacher?.phone && (
            <span className="text-[11px] font-mono text-indigo-200">{classData.classTeacher.phone}</span>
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
                <span className="text-[10px] text-slate-400 block font-medium">Intake Capacity</span>
                <strong className="text-xs font-bold text-emerald-700">{classData.capacity} Students</strong>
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
        </div>
      )}

      {/* TAB 2: STUDENTS */}
      {activeTab === 'students' && (
        <div className="space-y-2.5">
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
                    <h4 className="text-xs font-extrabold text-slate-900">
                      {s.firstName} {s.lastName}
                    </h4>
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
    </div>
  );
};

export default ClassDetail;

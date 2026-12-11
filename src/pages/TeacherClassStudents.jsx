import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  GraduationCap,
  Search,
  Edit2,
  Eye,
  Phone,
  X,
  Save,
  Lock,
} from 'lucide-react';

const TeacherClassStudents = () => {
  const goBack = useSmartBack('/');
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();

  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchMyStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedClassId) params.classId = selectedClassId;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/school-admin/teacher-portal/my-class-students', { params });
      if (res.data.success) {
        setClasses(res.data.data.classes || []);
        setStudents(res.data.data.students || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load class students');
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, search, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMyStudents();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchMyStudents]);

  const openEdit = (student) => {
    setEditingStudent(student);
    setEditForm({
      firstName: student.firstName || '',
      lastName: student.lastName || '',
      rollNo: student.rollNo || '',
      gender: student.gender || 'MALE',
      bloodGroup: student.bloodGroup || '',
      aadharNo: student.aadharNo || '',
      parentName: student.parentName || '',
      motherName: student.motherName || '',
      parentPhone: student.parentPhone || '',
      address: student.address || '',
      healthNotes: student.healthNotes || '',
    });
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    if (isExpired) {
      toast.lock('Subscription expired. Updating student details is locked.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put(
        `/school-admin/teacher-portal/my-class-students/${editingStudent.id}`,
        editForm
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setEditingStudent(null);
        await fetchMyStudents();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update student');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-32 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goBack('/')}
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 shadow-xs active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-black text-slate-900 leading-tight">
              My Class Students
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Class Teacher Directory & Updates
            </p>
          </div>
        </div>
        <span className="text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
          {students.length} Students
        </span>
      </div>

      {/* Class Filter Pills */}
      {classes.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {classes.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedClassId('')}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap border ${
                  selectedClassId === ''
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                All Assigned Classes
              </button>
            )}
            {classes.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedClassId(c.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap border ${
                  selectedClassId === c.id || (classes.length === 1 && selectedClassId === '')
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {c.name} - {c.section}
              </button>
            ))}
          </div>

          {!isExpired && (selectedClassId || classes.length === 1) && students.length > 0 && (
            <Link
              to={`/classes/${selectedClassId || classes[0].id}`}
              className="w-full py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-extrabold flex items-center justify-between"
            >
              <span>Promote Whole Class Students ({students.length})</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name, father name, phone, roll #..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
        />
      </div>

      {/* Students List */}
      <div className="space-y-2.5">
        {loading ? (
          <InlineLoader label="Loading class students..." compact />
        ) : classes.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
            <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-black text-slate-800">No Class Teacher Assignment</h3>
            <p className="text-xs text-slate-500">
              You are not currently assigned as Class Teacher for any classroom.
            </p>
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-400">
            No students found in your class.
          </div>
        ) : (
          students.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/students/${s.id}`}
                  className="flex items-center gap-2.5 min-w-0 flex-1"
                >
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-black text-sm flex items-center justify-center flex-shrink-0">
                    {s.firstName?.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-extrabold text-slate-900 truncate">
                      {s.firstName} {s.lastName}
                    </h3>
                    <p className="text-[11px] text-slate-500 truncate">
                      Father: <span className="font-semibold text-slate-700">{s.parentName}</span>
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Link
                    to={`/students/${s.id}`}
                    title="View Full Profile & Fees"
                    className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 flex items-center justify-center"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                  {isExpired ? (
                    <button
                      type="button"
                      onClick={() => toast.lock('Subscription expired. Editing is locked.')}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Locked</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Update</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                    {s.classRoom ? `${s.classRoom.name} - ${s.classRoom.section}` : 'Class'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{s.admissionNo}</span>
                </div>
                <a
                  href={`tel:${s.parentPhone}`}
                  className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700 hover:underline"
                >
                  <Phone className="w-3 h-3 text-slate-400" />
                  {s.parentPhone}
                </a>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveStudent}
            className="w-full max-w-[400px] bg-white rounded-3xl p-4 shadow-2xl border border-slate-200 space-y-3 max-h-[88vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900">Update Student Details</h3>
                <p className="text-[10px] text-slate-500">Adm: {editingStudent.admissionNo}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  First Name *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.firstName}
                  onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Last Name *
                </label>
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
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Blood Group
                </label>
                <input
                  type="text"
                  value={editForm.bloodGroup}
                  onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Aadhaar Number (Optional)
              </label>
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
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Father Name *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.parentName}
                  onChange={(e) => setEditForm({ ...editForm, parentName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Mother Name
                </label>
                <input
                  type="text"
                  value={editForm.motherName}
                  onChange={(e) => setEditForm({ ...editForm, motherName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Parent Phone *
              </label>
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
              disabled={saving}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl flex items-center justify-center gap-1.5 shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Student Changes'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default TeacherClassStudents;

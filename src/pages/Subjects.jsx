import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import Pagination from '../components/Pagination';
import { InlineLoader } from '../components/SkeletonLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  BookOpen,
  Plus,
  Search,
  Users2,
  Edit2,
  Trash2,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

const Subjects = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'subjects'; // 'subjects' or 'assignments'

  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'subjects') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };

  // Subjects state
  const [subjects, setSubjects] = useState([]);
  const [subjectPagination, setSubjectPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalRecords: 0 });
  const [subjectSearch, setSubjectSearch] = useState('');

  // Assignments state
  const [assignments, setAssignments] = useState([]);
  const [assignmentPagination, setAssignmentPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalRecords: 0 });

  const [loading, setLoading] = useState(true);
  const [busyDeleteId, setBusyDeleteId] = useState(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (activeTab === 'subjects') {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        fetchSubjects(subjectPagination.page, subjectSearch);
        return;
      }
      const timer = setTimeout(() => {
        fetchSubjects(subjectPagination.page, subjectSearch);
      }, 250);
      return () => clearTimeout(timer);
    } else {
      fetchAssignments(assignmentPagination.page);
    }
  }, [activeTab, subjectSearch, subjectPagination.page, assignmentPagination.page]);

  const fetchSubjects = async (page = 1, searchQuery = '') => {
    setLoading(true);
    try {
      const res = await api.get('/school-admin/subjects', {
        params: { page, limit: 10, search: searchQuery },
      });
      if (res.data.success) {
        setSubjects(res.data.data);
        setSubjectPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignments = async (page = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/school-admin/subjects/assignments', {
        params: { page, limit: 10 },
      });
      if (res.data.success) {
        setAssignments(res.data.data);
        setAssignmentPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSubject = async (sub) => {
    if (busyDeleteId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Deleting subjects is disabled.');
      return;
    }
    if (!window.confirm(`Delete subject "${sub.name}"?`)) return;
    setBusyDeleteId(sub.id);
    try {
      const res = await api.delete(`/school-admin/subjects/${sub.id}`);
      if (res.data.success) {
        fetchSubjects(subjectPagination.page, subjectSearch);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setBusyDeleteId(null);
    }
  };

  const handleDeleteAssignment = async (a) => {
    if (busyDeleteId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Removing subject assignments is disabled.');
      return;
    }
    if (!window.confirm(`Remove subject assignment from "${a.classRoom?.name} - ${a.classRoom?.section}"?`)) return;
    setBusyDeleteId(a.id);
    try {
      const res = await api.delete(`/school-admin/subjects/assignments/${a.id}`);
      if (res.data.success) {
        fetchAssignments(assignmentPagination.page);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setBusyDeleteId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-36 max-w-full">
      {/* Segmented Controls */}
      <div className="flex bg-slate-100 p-1 rounded-2xl text-xs font-bold">
        <button
          onClick={() => setActiveTab('subjects')}
          className={`flex-1 py-1.5 rounded-xl transition-all ${
            activeTab === 'subjects' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Curriculum Subjects
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`flex-1 py-1.5 rounded-xl transition-all ${
            activeTab === 'assignments' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Teacher Assignments
        </button>
      </div>

      {/* Tab 1: Curriculum Subjects */}
      {activeTab === 'subjects' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Subjects</h2>
              <p className="text-[11px] text-slate-500">
                Total Courses:{' '}
                <span className="font-bold text-slate-700">
                  {loading && subjects.length === 0 ? '...' : subjectPagination.totalRecords}
                </span>
              </p>
            </div>
            {isExpired ? (
              <button
                type="button"
                onClick={() =>
                  toast.lock('Subscription expired. Creating new subjects is locked until license renewal.')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
                title="Read-Only Mode: Subject creation disabled"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>New Subject</span>
              </button>
            ) : (
              <Link
                to="/subjects/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
              >
                <Plus className="w-4 h-4" />
                <span>New Subject</span>
              </Link>
            )}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search subjects by name or code..."
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
            />
          </div>

          <div className="space-y-2">
            {loading && subjects.length === 0 ? (
              <InlineLoader label="Loading subjects..." compact />
            ) : subjects.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
                <p>No subjects found.</p>
                {isExpired ? (
                  <button
                    type="button"
                    onClick={() =>
                      toast.lock('Subscription expired. Subject creation is disabled.')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Create First Subject</span>
                  </button>
                ) : (
                  <Link
                    to="/subjects/new"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create First Subject</span>
                  </Link>
                )}
              </div>
            ) : (
              subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 flex items-center justify-between hover:border-emerald-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200/60 text-indigo-700 font-black text-xs flex items-center justify-center">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900 leading-tight">
                        {sub.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                        {sub.code && (
                          <span className="font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                            {sub.code}
                          </span>
                        )}
                        <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                          {sub.type}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isExpired ? (
                      <button
                        type="button"
                        onClick={() =>
                          toast.lock('Subscription expired. Editing subjects is disabled.')
                        }
                        title="Editing disabled in Read-Only mode"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <Link
                        to={`/subjects/${sub.id}/edit`}
                        title="Edit Subject"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                    )}
                    {isExpired ? (
                      <button
                        type="button"
                        onClick={() =>
                          toast.lock('Subscription expired. Deleting subjects is disabled.')
                        }
                        title="Deleting disabled in Read-Only mode"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        disabled={busyDeleteId === sub.id}
                        onClick={() => handleDeleteSubject(sub)}
                        title="Delete Subject"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-rose-50 disabled:opacity-40 text-slate-500 hover:text-rose-600 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <Pagination
            pagination={subjectPagination}
            onPageChange={(page) => setSubjectPagination((prev) => ({ ...prev, page }))}
          />
        </div>
      )}

      {/* Tab 2: Teacher Assignments */}
      {activeTab === 'assignments' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Subject Assignments</h2>
              <p className="text-[11px] text-slate-500">
                Link subject to class and faculty teacher
              </p>
            </div>
            {isExpired ? (
              <button
                type="button"
                onClick={() =>
                  toast.lock('Subscription expired. Assigning subjects is locked until license renewal.')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
                title="Read-Only Mode: Subject assignment disabled"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Assign Subject</span>
              </button>
            ) : (
              <Link
                to="/subjects/assign"
                state={{ from: '/subjects', fromLabel: 'Back to Subjects' }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
              >
                <Plus className="w-4 h-4" />
                <span>Assign Subject</span>
              </Link>
            )}
          </div>

          <div className="space-y-2">
            {loading && assignments.length === 0 ? (
              <InlineLoader label="Loading assignments..." compact />
            ) : assignments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
                <p>No assignments created yet.</p>
                {isExpired ? (
                  <button
                    type="button"
                    onClick={() =>
                      toast.lock('Subscription expired. Assigning subjects is disabled.')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Assign Subject to Class</span>
                  </button>
                ) : (
                  <Link
                    to="/subjects/assign"
                    state={{ from: '/subjects', fromLabel: 'Back to Subjects' }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Assign Subject to Class</span>
                  </Link>
                )}
              </div>
            ) : (
              assignments.map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 flex flex-col gap-2 hover:border-emerald-200 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {a.classRoom?.name} - {a.classRoom?.section}
                      </span>
                      <h3 className="text-sm font-black text-slate-900 mt-1">
                        {a.subject?.name}
                      </h3>
                    </div>

                    {isExpired ? (
                      <button
                        type="button"
                        onClick={() =>
                          toast.lock('Subscription expired. Removing assignments is disabled.')
                        }
                        title="Removing assignment disabled in Read-Only mode"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        disabled={busyDeleteId === a.id}
                        onClick={() => handleDeleteAssignment(a)}
                        title="Remove Assignment"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-rose-50 disabled:opacity-40 text-slate-500 hover:text-rose-600 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <Users2 className="w-3.5 h-3.5 text-amber-600" />
                      <span className="font-bold text-slate-800">{a.staff?.name || 'Unassigned'}</span>
                    </div>

                    <span className="text-[10px] text-slate-500 font-semibold font-mono">
                      {a.periodsPerWeek} Periods/wk
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <Pagination
            pagination={assignmentPagination}
            onPageChange={(page) => setAssignmentPagination((prev) => ({ ...prev, page }))}
          />
        </div>
      )}
    </div>
  );
};

export default Subjects;

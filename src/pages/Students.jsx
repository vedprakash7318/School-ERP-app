import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import Pagination from '../components/Pagination';
import { InlineLoader, SyncBadge } from '../components/SkeletonLoader';
import { getCached, setCached } from '../utils/fastCache';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  GraduationCap,
  Plus,
  Search,
  Phone,
  Trash2,
  Edit2,
  Eye,
  CheckCircle2,
  Lock,
  AlertCircle,
} from 'lucide-react';

const Students = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'enrolled'; // 'enrolled' or 'pending'

  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'enrolled') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };

  const cachedStudents = activeTab === 'enrolled' ? getCached('students:enrolled:p1') : null;
  const cachedClasses = getCached('classes:all');
  const [students, setStudents] = useState(cachedStudents?.data || []);
  const [classes, setClasses] = useState(cachedClasses || []);
  const [pagination, setPagination] = useState(
    cachedStudents?.pagination || { page: 1, limit: 10, totalPages: 1, totalRecords: 0 }
  );
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [loading, setLoading] = useState(!cachedStudents);
  const [fetching, setFetching] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchStudents(pagination.page, search, classFilter, activeTab === 'pending' ? 'PENDING' : 'ACTIVE');
      return;
    }
    const timer = setTimeout(() => {
      fetchStudents(pagination.page, search, classFilter, activeTab === 'pending' ? 'PENDING' : 'ACTIVE');
    }, 250);
    return () => clearTimeout(timer);
  }, [search, classFilter, activeTab, pagination.page]);

  const fetchClasses = async () => {
    try {
      const res = await api.get('/school-admin/classes', { params: { limit: 100 } });
      if (res.data.success) {
        setClasses(res.data.data);
        setCached('classes:all', res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudents = async (page = 1, searchQuery = '', classId = '', status = 'ACTIVE') => {
    const cacheKey = page === 1 && !searchQuery && !classId && status === 'ACTIVE' ? 'students:enrolled:p1' : null;
    if (!cacheKey || !getCached(cacheKey)) {
      setLoading(true);
    }
    setFetching(true);
    try {
      const res = await api.get('/school-admin/students', {
        params: { page, limit: 10, search: searchQuery, classId, status },
      });
      if (res.data.success) {
        setStudents(res.data.data);
        setPagination(res.data.pagination);
        if (cacheKey) setCached(cacheKey, { data: res.data.data, pagination: res.data.pagination });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setFetching(false);
    }
  };

  const handleDelete = async (student) => {
    if (deletingId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Deleting student records is disabled.');
      return;
    }
    if (!window.confirm(`Delete student "${student.firstName} ${student.lastName}"?`)) return;

    setDeletingId(student.id);
    try {
      const res = await api.delete(`/school-admin/students/${student.id}`);
      if (res.data.success) {
        fetchStudents(pagination.page, search, classFilter, activeTab === 'pending' ? 'PENDING' : 'ACTIVE');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-36 max-w-full">
      {/* Top Segmented Controls */}
      <div className="flex bg-slate-100 p-1 rounded-2xl text-xs font-bold">
        <button
          onClick={() => setActiveTab('enrolled')}
          className={`flex-1 py-1.5 rounded-xl transition-all ${
            activeTab === 'enrolled' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Enrolled Students
        </button>
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex-1 py-1.5 rounded-xl transition-all ${
            activeTab === 'pending' ? 'bg-white text-amber-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Online Applications (Pending)
        </button>
      </div>

      {/* Top Header & Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            {activeTab === 'enrolled' ? 'Student Directory' : 'Pending Verification'}
          </h2>
          <p className="text-[11px] text-slate-500 flex items-center gap-2">
            <span>
              Total Count:{' '}
              <span className="font-bold text-slate-700">
                {loading && students.length === 0 ? '...' : pagination.totalRecords}
              </span>
            </span>
            <SyncBadge active={fetching && students.length > 0} />
          </p>
        </div>
        {activeTab === 'enrolled' && (
          isExpired ? (
            <button
              type="button"
              onClick={() =>
                toast.lock('Subscription expired. New student admissions are locked until license renewal.')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
              title="Read-Only Mode: Admission disabled"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>New Admission</span>
            </button>
          ) : (
            <Link
              to="/students/admission"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4" />
              <span>New Admission</span>
            </Link>
          )
        )}
      </div>

      {/* Search & Class Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, father name, phone, roll # or adm #..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
          />
        </div>

        {activeTab === 'enrolled' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => setClassFilter('')}
              className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                classFilter === ''
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              All Classes
            </button>
            {classes.map((c) => (
              <button
                key={c.id}
                onClick={() => setClassFilter(c.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                  classFilter === c.id
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {c.name}-{c.section}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Student Cards List */}
      <div className="space-y-2.5">
        {loading && students.length === 0 ? (
          <InlineLoader label="Loading students..." compact />
        ) : students.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
            {activeTab === 'enrolled' ? (
              <div className="space-y-2">
                <p>No students found.</p>
                {isExpired ? (
                  <button
                    type="button"
                    onClick={() =>
                      toast.lock('Subscription expired. New admissions are disabled.')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Start New Admission</span>
                  </button>
                ) : (
                  <Link
                    to="/students/admission"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Start New Admission</span>
                  </Link>
                )}
              </div>
            ) : (
              'No pending online admission applications.'
            )}
          </div>
        ) : (
          students.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 flex flex-col gap-2 hover:border-emerald-300 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/students/${s.id}`}
                  className="flex items-center gap-2.5 flex-1 min-w-0"
                >
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-100 to-teal-50 text-emerald-800 font-black text-sm flex items-center justify-center border border-emerald-200/60 flex-shrink-0">
                    {s.firstName?.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-extrabold text-slate-900 leading-tight truncate">
                        {s.firstName} {s.lastName}
                      </h3>
                      {s.status === 'PENDING' && (
                        <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 flex-shrink-0">
                          Pending
                        </span>
                      )}
                    </div>
                    {s.parentName && (
                      <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
                        Father: <span className="text-slate-700 font-semibold">{s.parentName}</span>
                      </p>
                    )}
                  </div>
                </Link>

                <div className="flex items-center gap-1 flex-shrink-0">
                  {s.status === 'PENDING' ? (
                    <Link
                      to={`/students/${s.id}/approve`}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1 active:scale-95 transition-transform"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Review</span>
                    </Link>
                  ) : (
                    <>
                      <Link
                        to={`/students/${s.id}`}
                        title="View Profile"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      {isExpired ? (
                        <button
                          type="button"
                          onClick={() =>
                            toast.lock('Subscription expired. Editing student details is disabled.')
                          }
                          title="Editing disabled in Read-Only mode"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <Link
                          to={`/students/${s.id}/edit`}
                          title="Edit Student"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
                      )}
                      {isExpired ? (
                        <button
                          type="button"
                          onClick={() =>
                            toast.lock('Subscription expired. Deleting student records is disabled.')
                          }
                          title="Deleting disabled in Read-Only mode"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          disabled={deletingId === s.id}
                          onClick={() => handleDelete(s)}
                          title="Delete Student"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-rose-50 disabled:opacity-40 text-slate-500 hover:text-rose-600 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Student details strip */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md whitespace-nowrap flex-shrink-0">
                    {s.classRoom ? `${s.classRoom.name} - ${s.classRoom.section}` : 'No Class'}
                  </span>
                  {s.isPromoted && (
                    <span className="text-[9px] font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 whitespace-nowrap">
                      Old{s.promotedFromClass ? ` • From ${s.promotedFromClass}` : ' Student'}
                    </span>
                  )}
                  {s.admissionNo && (
                    <span className="text-[10px] font-mono font-semibold text-slate-500 truncate">
                      {s.admissionNo}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 text-slate-500 font-mono text-[11px] flex-shrink-0">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <a href={`tel:${s.parentPhone}`} className="hover:underline text-slate-700 font-semibold">
                    {s.parentPhone}
                  </a>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Pagination
        pagination={pagination}
        onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
      />
    </div>
  );
};

export default Students;

import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import Pagination from '../components/Pagination';
import { InlineLoader, SyncBadge } from '../components/SkeletonLoader';
import { getCached, setCached } from '../utils/fastCache';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Layers,
  Plus,
  Search,
  DoorClosed,
  Edit2,
  Trash2,
  BookOpen,
  UserCheck,
  ChevronRight,
  Eye,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const Classes = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const navigate = useNavigate();
  const cachedClasses = getCached('classes:p1');
  const [classes, setClasses] = useState(cachedClasses?.data || []);
  const [pagination, setPagination] = useState(
    cachedClasses?.pagination || { page: 1, limit: 10, totalPages: 1, totalRecords: 0 }
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(!cachedClasses);
  const [fetching, setFetching] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchClasses(pagination.page, search);
      return;
    }
    const timer = setTimeout(() => {
      fetchClasses(pagination.page, search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, pagination.page]);

  const fetchClasses = async (page = 1, searchQuery = '') => {
    const cacheKey = page === 1 && !searchQuery ? 'classes:p1' : null;
    if (!cacheKey || !getCached(cacheKey)) {
      setLoading(true);
    }
    setFetching(true);
    try {
      const res = await api.get('/school-admin/classes', {
        params: { page, limit: 10, search: searchQuery },
      });
      if (res.data.success) {
        setClasses(res.data.data);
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

  const handleDelete = async (item) => {
    if (deletingId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Deleting classes is disabled.');
      return;
    }
    if (!window.confirm(`Delete "${item.name} - ${item.section}"?`)) return;

    const classId = item.id || item._id;
    setDeletingId(classId);
    try {
      const res = await api.delete(`/school-admin/classes/${classId}`);
      if (res.data.success) {
        fetchClasses(pagination.page, search);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-36 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Classrooms & Sections</h2>
          <p className="text-[11px] text-slate-500 flex items-center gap-2">
            <span>
              Active Classes:{' '}
              <span className="font-bold text-slate-700">
                {loading && classes.length === 0 ? '...' : pagination.totalRecords}
              </span>
            </span>
            <SyncBadge active={fetching && classes.length > 0} />
          </p>
        </div>
        {isExpired ? (
          <button
            type="button"
            onClick={() =>
              toast.lock('Subscription expired. Creating new classes is locked until license renewal.')
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
            title="Read-Only Mode: Class creation disabled"
          >
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>New Class</span>
          </button>
        ) : (
          <Link
            to="/classes/new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4" />
            <span>New Class</span>
          </Link>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search class name, section, room..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
        />
      </div>

      {/* Classes List */}
      <div className="space-y-2.5">
        {loading && classes.length === 0 ? (
          <InlineLoader label="Loading classes..." compact />
        ) : classes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
            <p>No classes found.</p>
            {isExpired ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400">
                <Lock className="w-3.5 h-3.5" />
                Class creation locked in Read-Only mode
              </span>
            ) : (
              <Link
                to="/classes/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Class</span>
              </Link>
            )}
          </div>
        ) : (
          classes.map((c) => {
            const classId = c.id || c._id;
            return (
              <div
                key={classId}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col gap-2 hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <Link
                    to={`/classes/${classId}`}
                    className="flex items-center gap-3 flex-1"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-200/70 text-teal-800 font-black text-sm flex items-center justify-center">
                      {c.section}
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                        {c.name} - Section {c.section}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                        {c.roomNumber && (
                          <span className="flex items-center gap-1 text-slate-600 font-medium">
                            <DoorClosed className="w-3 h-3 text-slate-400" />
                            {c.roomNumber}
                          </span>
                        )}
                        <span>•</span>
                        <span className="text-emerald-700 font-bold">
                          {c._count?.students || 0}/{c.capacity} Enrolled
                        </span>
                      </div>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/classes/${classId}`}
                      title="View Class Dashboard"
                      className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                    {isExpired ? (
                      <button
                        type="button"
                        onClick={() =>
                          toast.lock('Subscription expired. Editing class details is disabled.')
                        }
                        title="Editing disabled in Read-Only mode"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <Link
                        to={`/classes/${classId}/edit`}
                        title="Edit Class"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                    )}
                    {isExpired ? (
                      <button
                        type="button"
                        onClick={() =>
                          toast.lock('Subscription expired. Deleting classes is disabled.')
                        }
                        title="Deleting disabled in Read-Only mode"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        disabled={deletingId === classId}
                        onClick={() => handleDelete(c)}
                        title="Delete Class"
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-rose-50 disabled:opacity-40 text-slate-500 hover:text-rose-600 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Class Teacher & Assign Subject Strip */}
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <Link
                    to={`/classes/${classId}`}
                    className="flex items-center gap-1.5 text-slate-700 hover:text-slate-900 min-w-0"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                    <span className="font-semibold text-[11px] truncate">
                      Teacher: {c.classTeacher?.name || 'Not Allocated'}
                    </span>
                  </Link>

                  <Link
                    to="/subjects/assign"
                    state={{ from: '/classes', fromLabel: 'Back to Classes', classId }}
                    className="inline-flex items-center gap-1.5 text-white font-bold bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-xl text-[11px] shadow-xs active:scale-95 transition-transform flex-shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>+ Assign Subject ({c._count?.assignments || 0})</span>
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Pagination
        pagination={pagination}
        onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
      />
    </div>
  );
};

export default Classes;

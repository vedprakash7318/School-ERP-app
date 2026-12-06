import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import Pagination from '../components/Pagination';
import { InlineLoader, SyncBadge } from '../components/SkeletonLoader';
import { getCached, setCached } from '../utils/fastCache';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Users2,
  Plus,
  Search,
  Phone,
  Edit2,
  Trash2,
  Eye,
  ChevronRight,
  CheckCircle2,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

const Staff = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'approved'; // 'approved' or 'applications'

  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'approved') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };

  const cachedStaff = activeTab === 'approved' ? getCached('staff:p1') : null;
  const [staff, setStaff] = useState(cachedStaff?.data || []);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(
    cachedStaff?.pagination || { page: 1, limit: 10, totalPages: 1, totalRecords: 0 }
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(!cachedStaff);
  const [fetching, setFetching] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (activeTab === 'approved') {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        fetchStaff(pagination.page, search);
        return;
      }
      const timer = setTimeout(() => {
        fetchStaff(pagination.page, search);
      }, 250);
      const isHiddenForPrincipal = (member) => {
    const memberEmail = (member.email || '').toLowerCase().trim();
    const myEmail = (user?.email || '').toLowerCase().trim();
    const isPrincipalRow =
      member.isPrincipal ||
      member.employeeCode === 'PRINCIPAL' ||
      (member.designation || '').toLowerCase().trim() === 'principal';
    const isSelfRow = member.isSelf || (myEmail && memberEmail && memberEmail === myEmail);
    return user?.role === 'PRINCIPAL' && (isPrincipalRow || isSelfRow);
  };

  const isProtectedMember = (member) => {
    const memberEmail = (member.email || '').toLowerCase().trim();
    const myEmail = (user?.email || '').toLowerCase().trim();
    return Boolean(
      member.isPrincipal ||
        member.isSelf ||
        member.employeeCode === 'PRINCIPAL' ||
        (member.designation || '').toLowerCase().trim() === 'principal' ||
        (myEmail && memberEmail && memberEmail === myEmail)
    );
  };

  const visibleStaff = staff.filter((member) => !isHiddenForPrincipal(member));

  return () => clearTimeout(timer);
    } else {
      fetchApplications();
    }
  }, [activeTab, search, pagination.page]);

  const fetchStaff = async (page = 1, searchQuery = '') => {
    const cacheKey = page === 1 && !searchQuery ? 'staff:p1' : null;
    if (!cacheKey || !getCached(cacheKey)) {
      setLoading(true);
    }
    setFetching(true);
    try {
      const res = await api.get('/school-admin/staff', {
        params: { page, limit: 10, search: searchQuery },
      });
      if (res.data.success) {
        setStaff(res.data.data);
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

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/school-admin/staff/applications');
      if (res.data.success) {
        setApplications(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item) => {
    if (busyId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Deleting staff records is disabled.');
      return;
    }
    if (!window.confirm(`Delete staff "${item.name}"?`)) return;
    setBusyId(item.id);
    try {
      const res = await api.delete(`/school-admin/staff/${item.id}`);
      if (res.data.success) {
        fetchStaff(pagination.page, search);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectApp = async (app) => {
    if (busyId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Rejecting staff applications is disabled.');
      return;
    }
    if (!window.confirm(`Reject onboarding application from ${app.name}?`)) return;
    setBusyId(app.id);
    try {
      await api.post(`/school-admin/staff/applications/${app.id}/reject`);
      fetchApplications();
    } catch (err) {
      toast.error('Failed to reject application');
    } finally {
      setBusyId(null);
    }
  };

  const isHiddenForPrincipal = (member) => {
    const memberEmail = (member.email || '').toLowerCase().trim();
    const myEmail = (user?.email || '').toLowerCase().trim();
    const isPrincipalRow =
      member.isPrincipal ||
      member.employeeCode === 'PRINCIPAL' ||
      (member.designation || '').toLowerCase().trim() === 'principal';
    const isSelfRow = member.isSelf || (myEmail && memberEmail && memberEmail === myEmail);
    return user?.role === 'PRINCIPAL' && (isPrincipalRow || isSelfRow);
  };

  const isProtectedMember = (member) => {
    const memberEmail = (member.email || '').toLowerCase().trim();
    const myEmail = (user?.email || '').toLowerCase().trim();
    return Boolean(
      member.isPrincipal ||
        member.isSelf ||
        member.employeeCode === 'PRINCIPAL' ||
        (member.designation || '').toLowerCase().trim() === 'principal' ||
        (myEmail && memberEmail && memberEmail === myEmail)
    );
  };

  const visibleStaff = staff.filter((member) => !isHiddenForPrincipal(member));

  return (
    <div className="p-4 space-y-4 pb-36 max-w-full">
      {/* Top Segmented Controls: Approved Faculty vs Self-Onboarding */}
      <div className="flex bg-slate-100 p-1 rounded-2xl text-xs font-bold">
        <button
          onClick={() => setActiveTab('approved')}
          className={`flex-1 py-1.5 rounded-xl transition-all ${
            activeTab === 'approved' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Approved Faculty & Staff
        </button>
        <button
          onClick={() => setActiveTab('applications')}
          className={`flex-1 py-1.5 rounded-xl transition-all ${
            activeTab === 'applications' ? 'bg-white text-amber-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Onboarding Applications
        </button>
      </div>

      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            {activeTab === 'approved' ? 'Faculty Directory' : 'Pending Applications'}
          </h2>
          <p className="text-[11px] text-slate-500 flex items-center gap-2">
            {activeTab === 'approved' ? (
              <span>
                Total Staff:{' '}
                <span className="font-bold text-slate-700">
                  {loading && visibleStaff.length === 0 ? '...' : pagination.totalRecords}
                </span>
              </span>
            ) : (
              <span>Pending Review: {applications.length}</span>
            )}
            <SyncBadge active={fetching && (visibleStaff.length > 0 || applications.length > 0)} />
          </p>
        </div>
        {activeTab === 'approved' && (
          isExpired ? (
            <button
              type="button"
              onClick={() =>
                toast.lock('Subscription expired. Adding new staff is locked until license renewal.')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
              title="Read-Only Mode: Add staff disabled"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Add Staff</span>
            </button>
          ) : (
            <Link
              to="/staff/new"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4" />
              <span>Add Staff</span>
            </Link>
          )
        )}
      </div>

      {activeTab === 'approved' && (
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search teacher by name, EMP #, designation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
          />
        </div>
      )}

      {/* TAB 1: Approved Staff List */}
      {activeTab === 'approved' && (
        <div className="space-y-2.5">
          {loading && visibleStaff.length === 0 ? (
            <InlineLoader label="Loading staff..." compact />
          ) : visibleStaff.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
              <p>No staff found.</p>
              {isExpired ? (
                <button
                  type="button"
                  onClick={() =>
                    toast.lock('Subscription expired. Adding new staff is locked.')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Register First Staff</span>
                </button>
              ) : (
                <Link
                  to="/staff/new"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register First Staff</span>
                </Link>
              )}
            </div>
          ) : (
            visibleStaff.map((member) => {
              const protectedMember = isProtectedMember(member);
              return (
              <div
                key={member.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 flex flex-col gap-2 hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/staff/${member.id}`}
                    className="flex items-center gap-2.5 flex-1 min-w-0"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 font-black text-sm flex items-center justify-center flex-shrink-0">
                      {member.name?.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-extrabold text-slate-900 leading-tight truncate">
                        {member.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          {member.designation}
                        </span>
                        {member.employeeCode && (
                          <span className="font-mono text-[10px] text-slate-500 font-semibold truncate">
                            {member.employeeCode}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Link
                      to={`/staff/${member.id}`}
                      title="View Profile & Password"
                      className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                    {!protectedMember && (
                      isExpired ? (
                        <button
                          type="button"
                          onClick={() =>
                            toast.lock('Subscription expired. Editing staff records is disabled.')
                          }
                          title="Editing disabled in Read-Only mode"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <Link
                          to={`/staff/${member.id}/edit`}
                          title="Edit Staff"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
                      )
                    )}
                    {!protectedMember && (
                      isExpired ? (
                        <button
                          type="button"
                          onClick={() =>
                            toast.lock('Subscription expired. Deleting staff records is disabled.')
                          }
                          title="Deleting disabled in Read-Only mode"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          disabled={busyId === member.id}
                          onClick={() => handleDelete(member)}
                          title="Delete Staff"
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-rose-50 disabled:opacity-40 text-slate-500 hover:text-rose-600 active:scale-90 transition-all border border-slate-200/80 shadow-2xs"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                  <span className="text-slate-500 font-medium">{member.qualification || 'Educator'}</span>
                  <div className="flex items-center gap-1 text-slate-700 font-semibold font-mono">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <a href={`tel:${member.phone}`} className="hover:underline">
                      {member.phone}
                    </a>
                  </div>
                </div>
              </div>
              );
            })
          )}

          <Pagination
            pagination={pagination}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          />
        </div>
      )}

      {/* TAB 2: Pending Applications from Public Portal */}
      {activeTab === 'applications' && (
        <div className="space-y-2.5">
          {loading && applications.length === 0 ? (
            <InlineLoader label="Loading applications..." compact />
          ) : applications.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
              No pending staff onboarding applications.
            </div>
          ) : (
            applications.map((app) => (
              <div
                key={app.id}
                className="bg-white rounded-2xl border border-amber-200/80 shadow-xs p-3.5 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Application
                    </span>
                    <h3 className="text-sm font-black text-slate-900 mt-1">{app.name}</h3>
                    <p className="text-xs text-slate-500">
                      Qualification: <strong className="text-slate-800">{app.highestQualification}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Subjects: <span className="font-semibold text-emerald-700">{app.subjectsTaught}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-slate-900 block">
                      Exp: {app.experienceYears}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Expected: ₹{app.expectedSalary || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="p-2 bg-slate-50 rounded-xl text-[11px] font-mono text-slate-600 space-y-0.5">
                  <div>Phone: {app.phone} • Email: {app.email}</div>
                  {app.aadharNo && <div>Aadhar: {app.aadharNo} • PAN: {app.panNo}</div>}
                  {app.bankName && <div>Bank: {app.bankName} (A/C: {app.accountNo})</div>}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    disabled={busyId === app.id}
                    onClick={() => handleRejectApp(app)}
                    className="px-3 py-1.5 border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-50 font-bold text-xs rounded-xl"
                  >
                    {busyId === app.id ? 'Rejecting...' : 'Reject'}
                  </button>
                  <Link
                    to={`/staff/approve/${app.id}`}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1 active:scale-95 transition-transform"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Review & Approve</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Staff;

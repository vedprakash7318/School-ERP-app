import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardSkeleton, SyncBadge } from '../components/SkeletonLoader';
import TeacherDashboardSection from '../components/TeacherDashboardSection';
import { getCached, setCached } from '../utils/fastCache';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Users2,
  Layers,
  BookOpen,
  Calendar,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  CreditCard,
  UserPlus,
  ArrowRight,
  Clock,
  Settings,
  Lock,
} from 'lucide-react';

const Dashboard = () => {
  const { user, updateSubscriptionState } = useAuth();
  const { toast } = useToast();
  const cachedDash = getCached('dashboard');
  const [data, setData] = useState(cachedDash);
  const [loading, setLoading] = useState(!cachedDash);
  const [fetching, setFetching] = useState(false);

  const isTeacherOrStaff = ['STAFF', 'TEACHER'].includes(user?.role);

  useEffect(() => {
    if (!isTeacherOrStaff) {
      fetchDashboard();
    } else {
      setLoading(false);
    }
  }, [isTeacherOrStaff]);

  const fetchDashboard = async () => {
    setFetching(true);
    try {
      const res = await api.get('/school-admin/dashboard');
      if (res.data.success) {
        setData(res.data.data);
        setCached('dashboard', res.data.data);
        if (res.data.data?.subscription) {
          updateSubscriptionState(res.data.data.subscription, res.data.data.isSubscriptionActive);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setFetching(false);
    }
  };

  const sub = data?.subscription || user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : !user?.isSubscriptionActive;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (isTeacherOrStaff) {
    return <TeacherDashboardSection />;
  }

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="p-4 space-y-4 pb-36">
      {/* Clean Greeting & Live School Pulse Hero Card */}
      <div className="bg-gradient-to-br from-emerald-800 via-teal-800 to-slate-900 rounded-3xl p-4 sm:p-5 text-white shadow-md relative overflow-hidden">
        {/* Subtle decorative glow highlights */}
        <div className="absolute -right-6 -top-6 w-28 h-28 bg-emerald-400/15 rounded-full blur-xl pointer-events-none" />
        <div className="absolute -left-6 -bottom-6 w-28 h-28 bg-teal-400/15 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10 space-y-3.5">
          {/* Top Row: User Greeting & Academic Session Link */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold text-emerald-300">
                {getGreeting()} 👋
              </span>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight mt-0.5">
                {user?.name || 'Administrator'}
              </h2>
              <p className="text-[10px] text-emerald-200/80 font-medium flex items-center gap-2">
                <span>{todayFormatted}</span>
                {fetching && data && <SyncBadge active label="Refreshing..." />}
              </p>
            </div>

            <Link
              to="/sessions"
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full border border-white/20 active:scale-95 transition-all text-white shadow-xs flex-shrink-0"
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-300" />
              <span>{data?.activeSession?.name || 'Set Session'}</span>
            </Link>
          </div>

          {/* Center: Live Institution Strength (Replaces redundant School Name & Prefix with actionable Live Counts) */}
          <div className="grid grid-cols-3 gap-2 p-2.5 bg-black/25 backdrop-blur-md rounded-2xl border border-white/10">
            <Link
              to="/students"
              className="text-center hover:bg-white/5 rounded-xl py-1 transition-colors active:scale-95"
            >
              <span className="block text-base font-black text-white">
                {data?.totalStudents ?? 0}
              </span>
              <span className="text-[10px] font-bold text-emerald-300/90 uppercase tracking-wider">
                Students
              </span>
            </Link>

            <Link
              to="/classes"
              className="text-center border-x border-white/10 hover:bg-white/5 rounded-xl py-1 transition-colors active:scale-95"
            >
              <span className="block text-base font-black text-white">
                {data?.totalClasses ?? 0}
              </span>
              <span className="text-[10px] font-bold text-emerald-300/90 uppercase tracking-wider">
                Classes
              </span>
            </Link>

            <Link
              to="/staff"
              className="text-center hover:bg-white/5 rounded-xl py-1 transition-colors active:scale-95"
            >
              <span className="block text-base font-black text-white">
                {data?.totalStaff ?? 0}
              </span>
              <span className="text-[10px] font-bold text-emerald-300/90 uppercase tracking-wider">
                Teachers
              </span>
            </Link>
          </div>

          {/* Bottom Row: Subtle License Validity Status */}
          <div className="flex items-center justify-between text-[11px] pt-0.5">
            <div className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  isExpired ? 'bg-rose-400' : 'bg-emerald-400 animate-pulse'
                }`}
              />
              <span className={isExpired ? 'text-rose-200' : 'text-emerald-200/90'}>
                {sub?.plan ? `${sub.plan.name}` : isExpired ? 'Expired License' : 'Active License'}
                {sub?.endDate
                  ? isExpired
                    ? ` • Expired on ${new Date(sub.endDate).toLocaleDateString()}`
                    : ` • Valid till ${new Date(sub.endDate).toLocaleDateString()}`
                  : ''}
              </span>
            </div>
            <span
              className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                isExpired
                  ? 'text-rose-200 bg-rose-500/30 border-rose-400/40'
                  : 'text-emerald-300 bg-white/10 border-white/10'
              }`}
            >
              {isExpired ? 'Expired' : 'Live'}
            </span>
          </div>
        </div>
      </div>

      {/* Pending Applications Alerts */}
      {(data?.pendingAdmissions > 0 || data?.pendingStaff > 0) && (
        <div className="space-y-2">
          {data?.pendingAdmissions > 0 && (
            <Link
              to="/students"
              className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-amber-900 text-xs active:scale-98 transition-transform"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-black block">
                    {data.pendingAdmissions} Pending Online Admission Applications
                  </span>
                  <span className="text-[10px] text-amber-700">Received from public admission link</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-600" />
            </Link>
          )}

          {data?.pendingStaff > 0 && (
            <Link
              to="/staff"
              className="p-3 bg-orange-50 border border-orange-200 rounded-2xl flex items-center justify-between text-orange-900 text-xs active:scale-98 transition-transform"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center text-orange-700">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-black block">
                    {data.pendingStaff} Staff Onboarding Applications
                  </span>
                  <span className="text-[10px] text-orange-700">Awaiting your approval</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-orange-600" />
            </Link>
          )}
        </div>
      )}

      {/* Today's Fee Collection Highlight Card */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-black">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Today's Fee Collection
            </span>
            <div className="text-xl font-black text-slate-900">
              ₹{data?.todayFeeCollection || 0}
            </div>
            <span className="text-[10px] font-semibold text-emerald-700">
              {data?.todayTransactionsCount || 0} Receipts Issued Today
            </span>
          </div>
        </div>
        {isExpired ? (
          <button
            type="button"
            onClick={() =>
              toast.lock('Subscription expired. Fee collection is locked until license renewal.')
            }
            className="px-3.5 py-2 bg-slate-100 text-slate-500 border border-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-not-allowed"
            title="Read-Only Mode: Fee collection disabled"
          >
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Collect Fee</span>
          </button>
        ) : (
          <Link
            to="/fees/collect"
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs active:scale-95 transition-transform flex items-center gap-1.5"
          >
            <span>Collect Fee</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Quick Action Shortcuts (6 Grid) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Management Modules
          </h3>
          {isExpired ? (
            <button
              type="button"
              onClick={() =>
                toast.lock('Subscription expired. New student admissions are locked until license renewal.')
              }
              className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-not-allowed"
              title="Read-Only Mode: Admission disabled"
            >
              <Lock className="w-3 h-3 text-slate-400" />
              <span>+ Admission</span>
            </button>
          ) : (
            <Link
              to="/students/admission"
              className="text-xs font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5 active:scale-95 transition-all shadow-2xs"
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-600 stroke-[2.4]" />
              <span>+ Admission</span>
            </Link>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <Link
            to="/students"
            className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center active:scale-95 transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-1">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700">Students</span>
          </Link>

          <Link
            to="/fees"
            className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center active:scale-95 transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-1">
              <CreditCard className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700">Fees</span>
          </Link>

          <Link
            to="/classes"
            className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center active:scale-95 transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center mb-1">
              <Layers className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700">Classes</span>
          </Link>

          <Link
            to="/subjects"
            className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center active:scale-95 transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-1">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700">Subjects</span>
          </Link>

          <Link
            to="/staff"
            className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center active:scale-95 transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-1">
              <Users2 className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700">Staff & HR</span>
          </Link>

          <Link
            to="/sessions"
            className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center active:scale-95 transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center mb-1">
              <Calendar className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700">Sessions</span>
          </Link>
        </div>
      </div>

      {/* KPI Tiles 2x2 */}
      <div>
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
          Institution Live Counts
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/students"
            className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-sm shadow-xs block active:scale-95 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Active Students</span>
              <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <GraduationCap className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {data?.totalStudents || 0}
            </div>
          </Link>

          <Link
            to="/staff"
            className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-amber-300 hover:shadow-sm shadow-xs block active:scale-95 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Teachers</span>
              <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <Users2 className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {data?.totalStaff || 0}
            </div>
          </Link>

          <Link
            to="/classes"
            className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-teal-300 hover:shadow-sm shadow-xs block active:scale-95 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Classes</span>
              <span className="p-2 rounded-xl bg-teal-50 text-teal-600">
                <Layers className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {data?.totalClasses || 0}
            </div>
          </Link>

          <Link
            to="/subjects"
            className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm shadow-xs block active:scale-95 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Subjects</span>
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {data?.totalSubjects || 0}
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Admissions List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Recent Admissions
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">Latest enrolled students</p>
          </div>
          <Link
            to="/students"
            className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-extrabold text-xs rounded-full border border-emerald-200 shadow-2xs flex items-center gap-1 active:scale-95 transition-all"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {data?.recentStudents?.length === 0 ? (
            <div className="py-6 px-4 text-center space-y-2.5 bg-slate-50/80 rounded-2xl border border-dashed border-slate-200 my-1">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">No students registered yet</p>
                <p className="text-[10px] text-slate-400">Enroll your school's first student to see recent activity</p>
              </div>
              <Link
                to="/students/admission"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs active:scale-95 transition-all"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Take First Admission</span>
              </Link>
            </div>
          ) : (
            data?.recentStudents?.map((s) => (
              <Link
                key={s.id}
                to={`/students/${s.id}`}
                className="py-2.5 flex items-center justify-between hover:bg-slate-50 rounded-2xl px-2 active:scale-98 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center shadow-2xs">
                    {s.firstName?.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 leading-tight">
                      {s.firstName} {s.lastName}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Adm #{s.admissionNo} • Roll #{s.rollNo}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {s.classRoom ? `${s.classRoom.name}-${s.classRoom.section}` : '-'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

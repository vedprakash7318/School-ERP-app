import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  LayoutGrid,
  GraduationCap,
  CreditCard,
  User,
  Plus,
  X,
  UserPlus,
  Users2,
  CalendarCheck,
  Sparkles,
  Lock,
} from 'lucide-react';

const BottomNav = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Close the quick actions menu whenever route changes
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavigate = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  const isTeacherOrStaff = ['STAFF', 'TEACHER'].includes(user?.role);

  // 4 Main Tabs: 2 on Left, 2 on Right
  const leftTabs = isTeacherOrStaff
    ? [
        { to: '/', label: 'Home', icon: LayoutGrid, end: true },
        { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
      ]
    : [
        { to: '/', label: 'Home', icon: LayoutGrid, end: true },
        { to: '/students', label: 'Students', icon: GraduationCap },
      ];

  const rightTabs = isTeacherOrStaff
    ? [
        { to: '/teacher/my-class', label: 'My Class', icon: GraduationCap },
        { to: '/profile', label: 'Profile', icon: User },
      ]
    : [
        { to: '/fees', label: 'Fees', icon: CreditCard },
        { to: '/profile', label: 'Profile', icon: User },
      ];

  // 4 Core Quick Actions for Center '+' Button
  const quickActions = isTeacherOrStaff
    ? [
        {
          title: 'My Attendance',
          subtitle: 'Check-In & Calendar',
          path: '/attendance',
          icon: CalendarCheck,
          bg: 'bg-emerald-50 hover:bg-emerald-100/80 border-emerald-200/80',
          iconBg: 'bg-emerald-600 text-white',
        },
        {
          title: 'My Class',
          subtitle: 'Students & Updates',
          path: '/teacher/my-class',
          icon: GraduationCap,
          bg: 'bg-blue-50 hover:bg-blue-100/80 border-blue-200/80',
          iconBg: 'bg-blue-600 text-white',
        },
        {
          title: 'My Profile',
          subtitle: 'Details & Password',
          path: '/profile',
          icon: User,
          bg: 'bg-amber-50 hover:bg-amber-100/80 border-amber-200/80',
          iconBg: 'bg-amber-600 text-white',
        },
        {
          title: 'Faculty Home',
          subtitle: 'Classes & Subjects',
          path: '/',
          icon: LayoutGrid,
          bg: 'bg-purple-50 hover:bg-purple-100/80 border-purple-200/80',
          iconBg: 'bg-purple-600 text-white',
        },
      ]
    : [
        {
          title: 'New Admission',
          subtitle: 'Enroll student',
          path: '/students/admission',
          icon: UserPlus,
          bg: 'bg-emerald-50 hover:bg-emerald-100/80 border-emerald-200/80',
          iconBg: 'bg-emerald-600 text-white',
        },
        {
          title: 'Collect Fee',
          subtitle: 'Payment & receipt',
          path: '/fees/collect',
          icon: CreditCard,
          bg: 'bg-blue-50 hover:bg-blue-100/80 border-blue-200/80',
          iconBg: 'bg-blue-600 text-white',
        },
        {
          title: 'Attendance',
          subtitle: 'Daily attendance',
          path: '/attendance',
          icon: CalendarCheck,
          bg: 'bg-amber-50 hover:bg-amber-100/80 border-amber-200/80',
          iconBg: 'bg-amber-600 text-white',
        },
        {
          title: 'Add Staff',
          subtitle: 'Faculty / teacher',
          path: '/staff/new',
          icon: Users2,
          bg: 'bg-purple-50 hover:bg-purple-100/80 border-purple-200/80',
          iconBg: 'bg-purple-600 text-white',
        },
      ];

  return (
    <>
      {/* Quick Action Drawer & Backdrop */}
      {isOpen && (
        <div className="absolute inset-0 z-40 flex flex-col justify-end">
          {/* Backdrop Dimmer */}
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200"
            onClick={() => setIsOpen(false)}
          />

          {/* Quick Action Card (Floats neatly above Bottom Navigation Bar) */}
          <div className="relative z-45 mx-3 mb-24 bg-white rounded-3xl p-4 shadow-2xl border border-slate-200/90 animate-in fade-in slide-in-from-bottom-5 duration-200">
            {/* Drawer Header */}
            <div className="flex items-center pb-3 mb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-black shadow-xs shadow-emerald-600/30">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    Quick Actions
                    <span className="text-[10px] px-1.5 py-0.2 bg-emerald-50 text-emerald-700 rounded-md font-bold border border-emerald-200">
                      Shortcuts
                    </span>
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    1-Tap operational shortcuts
                  </p>
                </div>
              </div>
            </div>

            {/* 4 Quick Action 2x2 Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {quickActions.map((action) => {
                const ActionIcon = action.icon;
                const isActionLocked =
                  isExpired &&
                  (action.path === '/students/admission' ||
                    action.path === '/fees/collect' ||
                    action.path === '/attendance' ||
                    action.path === '/staff/new');
                return (
                  <button
                    key={action.title}
                    type="button"
                    onClick={() => {
                      if (isActionLocked) {
                        toast.lock(
                          `Subscription expired. ${action.title} is locked until license renewal.`
                        );
                        return;
                      }
                      handleNavigate(action.path);
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border ${
                      isActionLocked
                        ? 'bg-slate-50 border-slate-200/80 cursor-not-allowed opacity-80'
                        : action.bg
                    } text-left transition-all active:scale-95 group shadow-xs`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl ${
                        isActionLocked ? 'bg-slate-200 text-slate-500' : action.iconBg
                      } flex items-center justify-center shadow-xs flex-shrink-0 group-hover:scale-105 transition-transform`}
                    >
                      {isActionLocked ? (
                        <Lock className="w-4 h-4 stroke-[2.4]" />
                      ) : (
                        <ActionIcon className="w-4 h-4 stroke-[2.4]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-black text-slate-800 leading-tight truncate">
                          {action.title}
                        </span>
                        {isActionLocked && (
                          <span className="text-[8px] font-extrabold uppercase px-1 rounded bg-slate-200/80 text-slate-600">
                            Locked
                          </span>
                        )}
                      </div>
                      <div className="text-[9px] text-slate-500 font-medium truncate mt-0.5">
                        {isActionLocked ? 'Renewal required' : action.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main 5-Column Bottom Navigation Bar (4 Tabs + 1 Center Action Button) */}
      <nav className="w-full bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] flex items-center justify-around z-50 shadow-lg shadow-slate-900/10 flex-shrink-0 relative">
        {/* Left Tabs (Home, Students) */}
        {leftTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all active:scale-90 ${
                  isActive
                    ? 'text-emerald-700 font-extrabold'
                    : 'text-slate-400 hover:text-slate-600 font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`p-1 rounded-xl transition-all ${
                      isActive ? 'bg-emerald-50 text-emerald-600' : ''
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] mt-0.5 tracking-tight font-semibold">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}

        {/* Center '+' Quick Actions Button */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="flex flex-col items-center justify-center -mt-5 group focus:outline-none"
            aria-label={isOpen ? 'Close Quick Menu' : 'Open Quick Menu'}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center text-white border-[3.5px] border-white shadow-lg transition-all duration-300 active:scale-90 ${
                isOpen
                  ? 'bg-rose-500 shadow-rose-500/40 rotate-45'
                  : 'bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-500 shadow-emerald-600/35 hover:scale-105'
              }`}
            >
              <Plus className="w-6 h-6 stroke-[2.6]" />
            </div>
            <span
              className={`text-[9px] mt-0.5 tracking-tight font-extrabold transition-colors ${
                isOpen ? 'text-rose-600' : 'text-slate-500 group-hover:text-emerald-700'
              }`}
            >
              {isOpen ? 'Close' : 'Quick'}
            </span>
          </button>
        </div>

        {/* Right Tabs (Fees, Profile) */}
        {rightTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all active:scale-90 ${
                  isActive
                    ? 'text-emerald-700 font-extrabold'
                    : 'text-slate-400 hover:text-slate-600 font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`p-1 rounded-xl transition-all ${
                      isActive ? 'bg-emerald-50 text-emerald-600' : ''
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] mt-0.5 tracking-tight font-semibold">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </>
  );
};

export default BottomNav;

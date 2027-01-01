import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import MobileAppShell from './components/MobileAppShell';
import AppHeader from './components/AppHeader';
import BottomNav from './components/BottomNav';

// Public Portals
import PublicAdmission from './pages/PublicAdmission';
import PublicJoinStaff from './pages/PublicJoinStaff';
import Login from './pages/Login';

// Protected App Pages
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentAdmission from './pages/StudentAdmission';
import StudentProfile from './pages/StudentProfile';
import StudentEdit from './pages/StudentEdit';
import StudentApprove from './pages/StudentApprove';

import Classes from './pages/Classes';
import ClassForm from './pages/ClassForm';
import ClassDetail from './pages/ClassDetail';

import Subjects from './pages/Subjects';
import SubjectForm from './pages/SubjectForm';
import AssignSubject from './pages/AssignSubject';

import Staff from './pages/Staff';
import StaffForm from './pages/StaffForm';
import StaffApprove from './pages/StaffApprove';
import StaffProfile from './pages/StaffProfile';

import Fees from './pages/Fees';
import FeeCollection from './pages/FeeCollection';
import FeeReceipt from './pages/FeeReceipt';
import FeeStructureForm from './pages/FeeStructureForm';
import PaymentMethods from './pages/PaymentMethods';

import Sessions from './pages/Sessions';
import SessionForm from './pages/SessionForm';

import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Trash from './pages/Trash';
import Support from './pages/Support';
import Attendance from './pages/Attendance';
import TeacherClassStudents from './pages/TeacherClassStudents';

const ProtectedLayout = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-9 h-9 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user || !['PRINCIPAL', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'STAFF', 'TEACHER'].includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return (
    <MobileAppShell>
      <AppHeader />
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden w-full no-scrollbar pb-24">
        <Outlet />
      </div>
      <BottomNav />
    </MobileAppShell>
  );
};

const App = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          {/* 1. Protected School Admin & Principal Mobile App Routes (Highest Priority) */}
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Dashboard />} />

            {/* Students */}
            <Route path="/students" element={<Students />} />
            <Route path="/students/admission" element={<StudentAdmission />} />
            <Route path="/students/new" element={<StudentAdmission />} />
            <Route path="/students/:id/edit" element={<StudentEdit />} />
            <Route path="/students/:id/approve" element={<StudentApprove />} />
            <Route path="/students/:id" element={<StudentProfile />} />

            {/* Classes */}
            <Route path="/classes" element={<Classes />} />
            <Route path="/classes/new" element={<ClassForm />} />
            <Route path="/classes/:id/edit" element={<ClassForm />} />
            <Route path="/classes/:id" element={<ClassDetail />} />

            {/* Subjects */}
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/subjects/new" element={<SubjectForm />} />
            <Route path="/subjects/:id/edit" element={<SubjectForm />} />
            <Route path="/subjects/assign" element={<AssignSubject />} />

            {/* Staff */}
            <Route path="/staff" element={<Staff />} />
            <Route path="/staff/new" element={<StaffForm />} />
            <Route path="/staff/:id/edit" element={<StaffForm />} />
            <Route path="/staff/approve/:id" element={<StaffApprove />} />
            <Route path="/staff/:id" element={<StaffProfile />} />

            {/* Fees */}
            <Route path="/fees" element={<Fees />} />
            <Route path="/fees/collect" element={<FeeCollection />} />
            <Route path="/fees/receipt/:id" element={<FeeReceipt />} />
            <Route path="/fee-structure" element={<Navigate to="/profile?tab=fee-setup" replace />} />
            <Route path="/fee-structure/new" element={<FeeStructureForm />} />
            <Route path="/fee-structure/:id/edit" element={<FeeStructureForm />} />
            <Route path="/fees/payment-methods" element={<PaymentMethods />} />

            {/* Sessions */}
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/sessions/new" element={<SessionForm />} />

            {/* Settings & Profile */}
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/teacher/my-class" element={<TeacherClassStudents />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/trash" element={<Trash />} />
            <Route path="/support" element={<Support />} />
          </Route>

          {/* 2. Direct Auth Route */}
          <Route path="/login" element={<Login />} />

          {/* 3. Public School Specific Online Portals */}
          <Route path="/:slug/login" element={<Login />} />
          <Route path="/:slug/admission" element={<PublicAdmission />} />
          <Route path="/:slug/join-staff" element={<PublicJoinStaff />} />

          {/* 4. Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ToastProvider>
  );
};

export default App;

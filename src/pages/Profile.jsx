import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { ProfileSkeleton, CardListSkeleton } from '../components/SkeletonLoader';
import { getCached, setCached, clearFastCache } from '../utils/fastCache';
import { resolveAssetUrl, prepareLogoDataUrl } from '../utils/assetUrl';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  User,
  GraduationCap,
  CreditCard,
  ShieldCheck,
  School,
  Lock,
  Save,
  CheckCircle2,
  AlertCircle,
  Users,
  UserPlus,
  LogOut,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  KeyRound,
  Shield,
  Briefcase,
  Upload,
  Edit3,
  Layers,
  BookOpen,
  CalendarCheck,
  Calendar,
  Users2,
  Eye,
  Check,
  Trash2,
  Receipt,
  Settings,
  Plus,
  Globe,
  Copy,
  ExternalLink,
  Share2,
  Headphones,
} from 'lucide-react';

const Profile = () => {
  const { user, logout, updateSubscriptionState, updateSchoolInfo } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const isTeacherOrStaff = ['STAFF', 'TEACHER'].includes(user?.role);
  const isAdminOwner = ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();
  const currentView = searchParams.get('tab') || 'menu';
  const [teacherOverview, setTeacherOverview] = useState(null);

  const setCurrentView = (view) => {
    const next = new URLSearchParams(searchParams);
    if (view === 'menu') {
      next.delete('tab');
    } else {
      next.set('tab', view);
    }
    setSearchParams(next);
  };

  // School details and users list
  const cachedSchool = getCached('profile-school');
  const cachedUsers = getCached('profile-users');
  const cachedFees = getCached('profile-fees');
  const cachedStats = getCached('profile-stats');
  const cachedSessions = getCached('sessions');
  const [loading, setLoading] = useState(!cachedSchool);
  const [school, setSchool] = useState(cachedSchool);
  const [schoolUsers, setSchoolUsers] = useState(cachedUsers || []);

  const activeSub = school?.subscriptions?.[0] || user?.subscription;
  const isExpired = activeSub
    ? Boolean(
        activeSub.isExpired === true ||
        activeSub.status === 'EXPIRED' ||
        (activeSub.endDate && new Date(activeSub.endDate) < new Date())
      )
    : !user?.isSubscriptionActive;

  // Fee Structures & Policies state (Accessible directly in Profile)
  const [feeStructures, setFeeStructures] = useState(cachedFees?.list || []);
  const [activeSession, setActiveSession] = useState(
    (Array.isArray(cachedSessions) ? cachedSessions.find((s) => s.isActive) : null) ||
      cachedFees?.activeSession ||
      null
  );
  const [sessionsList, setSessionsList] = useState(cachedSessions || []);
  const [trashCount, setTrashCount] = useState(0);
  const [loadingFeeStructures, setLoadingFeeStructures] = useState(false);

  // Student metrics state (Accessible directly in Profile)
  const [studentStats, setStudentStats] = useState(
    cachedStats || {
      totalStudents: 0,
      pendingCount: 0,
      recentStudents: [],
    }
  );

  const [copiedLink, setCopiedLink] = useState(null);

  const schoolSlug = school?.slug || user?.school?.slug || '';
  const admissionUrl = `${window.location.origin}/${schoolSlug}/admission`;
  const staffJoinUrl = `${window.location.origin}/${schoolSlug}/join-staff`;

  const handleCopyLink = (url, linkType) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedLink(linkType);
      setTimeout(() => setCopiedLink(null), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  // Form: School Profile & Branding (Account)
  const [schoolForm, setSchoolForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    admissionPrefix: 'DPS',
    logo: '',
    chargeAdmissionFeeOnPromotion: false,
  });
  const [schoolMsg, setSchoolMsg] = useState({ error: '', success: '' });
  const [isSubmittingSchool, setIsSubmittingSchool] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const [savingPromotionPolicy, setSavingPromotionPolicy] = useState(false);
  const [promotionPolicySaved, setPromotionPolicySaved] = useState('');
  const [deletingFeeId, setDeletingFeeId] = useState(null);

  // Permissions configuration for Principal
  const defaultPrincipalPermissions = {
    students: 'WRITE',
    fees: 'WRITE',
    attendance: 'WRITE',
    classes: 'WRITE',
    subjects: 'WRITE',
    staff: 'WRITE',
    sessions: 'READ',
    settings: 'READ',
  };

  const permissionModules = [
    { key: 'students', label: 'Students', icon: GraduationCap },
    { key: 'fees', label: 'Fee Collection', icon: CreditCard },
    { key: 'attendance', label: 'Daily Attendance', icon: CalendarCheck },
    { key: 'classes', label: 'Classes & Sections', icon: Layers },
    { key: 'subjects', label: 'Subjects', icon: BookOpen },
    { key: 'staff', label: 'Staff & HR', icon: Users2 },
    { key: 'sessions', label: 'Academic Sessions', icon: Calendar },
    { key: 'settings', label: 'School Settings', icon: Shield },
  ];

  // Form: Appoint Principal (Principal)
  const [isAppointOpen, setIsAppointOpen] = useState(false);
  const [principalForm, setPrincipalForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'PRINCIPAL',
    password: '',
    permissions: defaultPrincipalPermissions,
  });
  const [principalMsg, setPrincipalMsg] = useState({ error: '', success: '' });
  const [isSubmittingPrincipal, setIsSubmittingPrincipal] = useState(false);

  // Sub-tabs for Appointed Principal View: 'details' (Profile & Permissions) | 'password' (Dedicated Reset Password Tab)
  const [principalTab, setPrincipalTab] = useState('details');
  const [principalPwdForm, setPrincipalPwdForm] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [isSubmittingPrincipalPwd, setIsSubmittingPrincipalPwd] = useState(false);
  const [showPrincipalPwd, setShowPrincipalPwd] = useState(false);

  // Form: Edit / Update Appointed Principal (Only 1 allowed)
  const [isEditPrincipalOpen, setIsEditPrincipalOpen] = useState(false);
  const [editPrincipalForm, setEditPrincipalForm] = useState({
    name: '',
    email: '',
    phone: '',
    permissions: defaultPrincipalPermissions,
  });

  // Form: Security & Password (Privacy)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwdMsg, setPwdMsg] = useState({ error: '', success: '' });
  const [isSubmittingPwd, setIsSubmittingPwd] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const resolvedSchoolLogo = resolveAssetUrl(
    schoolForm.logo || school?.logo || user?.school?.logo || ''
  );

  useEffect(() => {
    setLogoLoadError(false);
  }, [resolvedSchoolLogo]);

  const fetchData = async () => {
    try {
      if (isTeacherOrStaff) {
        const res = await api.get('/school-admin/teacher-portal/overview').catch(() => ({ data: { success: false } }));
        if (res.data.success) {
          setTeacherOverview(res.data.data);
          setCached('teacher-overview', res.data.data);
        }
        return;
      }

      const settingsPromise = api.get(`/school-admin/settings?_t=${Date.now()}`).then((settingsRes) => {
        if (settingsRes.data.success) {
          const s = settingsRes.data.data;
          setSchool(s);
          setCached('profile-school', s);
          updateSchoolInfo(s);
          if (s.subscriptions?.[0]) {
            updateSubscriptionState(s.subscriptions[0], s.isSubscriptionActive);
          }
          setSchoolForm({
            name: s.name || '',
            email: s.email || '',
            phone: s.phone || '',
            address: s.address || '',
            city: s.city || '',
            state: s.state || '',
            admissionPrefix: s.admissionPrefix || 'DPS',
            logo: s.logo || '',
            chargeAdmissionFeeOnPromotion: Boolean(s.chargeAdmissionFeeOnPromotion),
          });
        }
      });

      api.get('/school-admin/settings/users')
        .then((usersRes) => {
          if (usersRes.data.success) {
            setSchoolUsers(usersRes.data.data);
            setCached('profile-users', usersRes.data.data);
          }
        })
        .catch(() => {});

      api.get('/school-admin/fee-structures')
        .then((feeStructRes) => {
          if (feeStructRes.data.success) {
            const list = feeStructRes.data.data || [];
            const sess = feeStructRes.data.activeSession || null;
            setFeeStructures(list);
            setActiveSession((prev) => sess || prev);
            setCached('profile-fees', { list, activeSession: sess });
          }
        })
        .catch(() => {});

      api.get('/school-admin/sessions')
        .then((sessionsRes) => {
          if (sessionsRes.data.success) {
            const list = sessionsRes.data.data || [];
            setSessionsList(list);
            setCached('sessions', list);
            const active = list.find((s) => s.isActive) || null;
            if (active) setActiveSession(active);
          }
        })
        .catch(() => {});

      api.get('/school-admin/dashboard')
        .then((dashRes) => {
          if (dashRes.data.success) {
            setCached('dashboard', dashRes.data.data);
            if (dashRes.data.data.activeSession) {
              setActiveSession((prev) => prev || dashRes.data.data.activeSession);
            }
            const stats = {
              totalStudents: dashRes.data.data.totalStudents || 0,
              pendingCount: dashRes.data.data.pendingAdmissions || 0,
              recentStudents: dashRes.data.data.recentStudents || [],
            };
            setStudentStats(stats);
            setCached('profile-stats', stats);
          }
        })
        .catch(() => {});

      if (isAdminOwner) {
        api.get('/school-admin/trash')
          .then((trashRes) => {
            if (trashRes.data.success) {
              setTrashCount(trashRes.data.counts?.total || 0);
            }
          })
          .catch(() => {});
      }

      await settingsPromise;
    } catch (err) {
      console.error('Failed to load profile data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeeStructures = async () => {
    try {
      setLoadingFeeStructures(true);
      const res = await api.get('/school-admin/fee-structures');
      if (res.data.success) {
        setFeeStructures(res.data.data || []);
        setActiveSession(res.data.activeSession || null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingFeeStructures(false);
    }
  };

  const handleDeleteFeeStructure = async (id, className) => {
    if (isExpired) {
      toast.lock('Subscription expired. Deleting fee structures is disabled.');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete the fee structure for "${className}"?`)) return;
    setDeletingFeeId(id);
    try {
      const res = await api.delete(`/school-admin/fee-structures/${id}`);
      if (res.data.success) {
        clearFastCache();
        fetchFeeStructures();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete fee structure');
    } finally {
      setDeletingFeeId(null);
    }
  };

  const handleSetPromotionAdmissionFee = async (targetValue) => {
    if (isExpired) {
      toast.lock('Subscription expired. Updating policy is disabled.');
      return;
    }
    if (savingPromotionPolicy || Boolean(school?.chargeAdmissionFeeOnPromotion) === targetValue) {
      return;
    }
    setSavingPromotionPolicy(true);
    setPromotionPolicySaved('');
    try {
      const res = await api.put('/school-admin/settings', {
        chargeAdmissionFeeOnPromotion: targetValue,
      });
      if (res.data.success) {
        const updatedSchool = {
          ...(school || {}),
          ...(res.data.data || {}),
          chargeAdmissionFeeOnPromotion: targetValue,
        };
        setSchool(updatedSchool);
        setSchoolForm((prev) => ({ ...prev, chargeAdmissionFeeOnPromotion: targetValue }));
        setCached('profile-school', updatedSchool);
        const msg = targetValue
          ? 'Saved: YES — Admission Fee WILL be charged on Re-Admission / Promotion.'
          : 'Saved: NO — Admission Fee skipped on Re-Admission / Promotion (Regular fees only).';
        setPromotionPolicySaved(msg);
        toast.success(msg);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update promotion fee policy');
    } finally {
      setSavingPromotionPolicy(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/school-admin/settings/users');
      if (res.data.success) {
        setSchoolUsers(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Logo upload with compression, durable Data URL & immediate persistence
  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isExpired) {
      setSchoolMsg({
        error: 'Subscription Expired: School ERP is in Read-Only mode. Updating school logo is locked.',
        success: '',
      });
      e.target.value = '';
      return;
    }

    setUploadingLogo(true);
    setLogoLoadError(false);
    setSchoolMsg({ error: '', success: '' });

    try {
      const preparedDataUrl = await prepareLogoDataUrl(file);
      let finalLogoUrl = preparedDataUrl;

      try {
        const blobRes = await fetch(preparedDataUrl);
        const compressedBlob = await blobRes.blob();
        const formData = new FormData();
        formData.append('file', compressedBlob, file.name || 'school-logo.png');
        const res = await api.post('/upload?type=logos', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data?.success && res.data?.data?.url) {
          finalLogoUrl = res.data.data.url;
        }
      } catch (err) {
        console.error('Upload endpoint failed, using prepared Data URL:', err);
      }

      setSchoolForm((prev) => ({ ...prev, logo: finalLogoUrl }));
      updateSchoolInfo({ logo: finalLogoUrl });

      // Persist logo immediately so reloading or switching pages keeps the new logo
      const saveRes = await api.put('/school-admin/settings', { logo: finalLogoUrl });
      if (saveRes.data?.success) {
        const updatedSchool = saveRes.data.data;
        setSchool(updatedSchool);
        setCached('profile-school', updatedSchool);
        updateSchoolInfo(updatedSchool);
        setLogoLoadError(false);
        toast.success('School logo uploaded & saved!');
        setSchoolMsg({ success: 'School logo uploaded and saved!', error: '' });
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to upload & save school logo.';
      toast.error(msg);
      setSchoolMsg({ error: msg, success: '' });
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  // Save Account / School info
  const handleSaveSchool = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setSchoolMsg({ error: 'Subscription Expired: School ERP is in Read-Only mode. Updating school settings is locked.', success: '' });
      return;
    }
    setSchoolMsg({ error: '', success: '' });
    setIsSubmittingSchool(true);

    try {
      const { chargeAdmissionFeeOnPromotion: _policyManagedInFeeSetup, ...accountPayload } = schoolForm;
      const res = await api.put('/school-admin/settings', accountPayload);
      if (res.data.success) {
        const updatedSchool = res.data.data;
        setSchool(updatedSchool);
        setCached('profile-school', updatedSchool);
        updateSchoolInfo(updatedSchool);
        setSchoolForm((prev) => ({ ...prev, logo: updatedSchool?.logo ?? prev.logo }));
        setLogoLoadError(false);
        setSchoolMsg({ success: 'School account & branding saved successfully!', error: '' });
      }
    } catch (err) {
      setSchoolMsg({ error: err.response?.data?.message || 'Failed to update settings', success: '' });
    } finally {
      setIsSubmittingSchool(false);
    }
  };

  // Appoint Principal (Single Principal per school)
  const handleAppointPrincipal = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setPrincipalMsg({ error: 'Subscription Expired: School ERP is in Read-Only mode. Appointing principal is locked.', success: '' });
      return;
    }
    setPrincipalMsg({ error: '', success: '' });
    setIsSubmittingPrincipal(true);

    try {
      const res = await api.post('/school-admin/settings/users', principalForm);
      if (res.data.success) {
        setPrincipalMsg({ success: res.data.message, error: '' });
        setPrincipalForm({
          name: '',
          email: '',
          phone: '',
          role: 'PRINCIPAL',
          password: '',
          permissions: defaultPrincipalPermissions,
        });
        setIsAppointOpen(false);
        fetchUsers();
      }
    } catch (err) {
      setPrincipalMsg({ error: err.response?.data?.message || 'Failed to appoint principal', success: '' });
    } finally {
      setIsSubmittingPrincipal(false);
    }
  };

  // Permission selector helpers
  const handleSetPrincipalPermission = (key, level) => {
    setPrincipalForm((prev) => ({
      ...prev,
      permissions: {
        ...(prev.permissions || defaultPrincipalPermissions),
        [key]: level,
      },
    }));
  };

  const handleApplyPrincipalPreset = (type) => {
    if (type === 'ALL_WRITE') {
      const allWrite = {};
      permissionModules.forEach((m) => (allWrite[m.key] = 'WRITE'));
      setPrincipalForm((prev) => ({ ...prev, permissions: allWrite }));
    } else if (type === 'ALL_READ') {
      const allRead = {};
      permissionModules.forEach((m) => (allRead[m.key] = 'READ'));
      setPrincipalForm((prev) => ({ ...prev, permissions: allRead }));
    } else if (type === 'ACADEMIC') {
      setPrincipalForm((prev) => ({
        ...prev,
        permissions: {
          students: 'WRITE',
          fees: 'READ',
          attendance: 'WRITE',
          classes: 'WRITE',
          subjects: 'WRITE',
          staff: 'READ',
          sessions: 'READ',
          settings: 'NONE',
        },
      }));
    }
  };

  const handleSetEditPrincipalPermission = (key, level) => {
    setEditPrincipalForm((prev) => ({
      ...prev,
      permissions: {
        ...(prev.permissions || defaultPrincipalPermissions),
        [key]: level,
      },
    }));
  };

  const handleApplyEditPrincipalPreset = (type) => {
    if (type === 'ALL_WRITE') {
      const allWrite = {};
      permissionModules.forEach((m) => (allWrite[m.key] = 'WRITE'));
      setEditPrincipalForm((prev) => ({ ...prev, permissions: allWrite }));
    } else if (type === 'ALL_READ') {
      const allRead = {};
      permissionModules.forEach((m) => (allRead[m.key] = 'READ'));
      setEditPrincipalForm((prev) => ({ ...prev, permissions: allRead }));
    } else if (type === 'ACADEMIC') {
      setEditPrincipalForm((prev) => ({
        ...prev,
        permissions: {
          students: 'WRITE',
          fees: 'READ',
          attendance: 'WRITE',
          classes: 'WRITE',
          subjects: 'WRITE',
          staff: 'READ',
          sessions: 'READ',
          settings: 'NONE',
        },
      }));
    }
  };

  // Open Edit Principal Form pre-filled
  const handleOpenEditPrincipal = () => {
    if (principal) {
      setEditPrincipalForm({
        name: principal.name || '',
        email: principal.email || '',
        phone: principal.phone || '',
        permissions: principal.permissions || defaultPrincipalPermissions,
      });
      setPrincipalTab('details');
      setIsEditPrincipalOpen(true);
    }
  };

  // Update Appointed Principal Profile & Permissions
  const handleUpdatePrincipal = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setPrincipalMsg({ error: 'Subscription Expired: School ERP is in Read-Only mode. Updating principal is locked.', success: '' });
      return;
    }
    setPrincipalMsg({ error: '', success: '' });
    setIsSubmittingPrincipal(true);

    try {
      const res = await api.put('/school-admin/settings/principal', {
        name: editPrincipalForm.name,
        email: editPrincipalForm.email,
        phone: editPrincipalForm.phone,
        permissions: editPrincipalForm.permissions,
      });
      if (res.data.success) {
        setPrincipalMsg({ success: res.data.message || 'Principal details updated successfully!', error: '' });
        setIsEditPrincipalOpen(false);
        fetchUsers();
      }
    } catch (err) {
      setPrincipalMsg({ error: err.response?.data?.message || 'Failed to update principal', success: '' });
    } finally {
      setIsSubmittingPrincipal(false);
    }
  };

  // Dedicated Reset Principal Password Handler
  const handleResetPrincipalPassword = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setPrincipalMsg({ error: 'Subscription Expired: School ERP is in Read-Only mode. Resetting password is locked.', success: '' });
      return;
    }
    setPrincipalMsg({ error: '', success: '' });

    if (!principalPwdForm.newPassword || principalPwdForm.newPassword.length < 6) {
      setPrincipalMsg({ error: 'New password must be at least 6 characters long.', success: '' });
      return;
    }

    if (principalPwdForm.newPassword !== principalPwdForm.confirmPassword) {
      setPrincipalMsg({ error: 'New password and confirm password do not match.', success: '' });
      return;
    }

    setIsSubmittingPrincipalPwd(true);
    try {
      const res = await api.put('/school-admin/settings/principal', {
        password: principalPwdForm.newPassword,
      });
      if (res.data.success) {
        setPrincipalMsg({
          success: `Principal password updated successfully for ${principal.name}!`,
          error: '',
        });
        setPrincipalPwdForm({ newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      setPrincipalMsg({ error: err.response?.data?.message || 'Failed to reset password', success: '' });
    } finally {
      setIsSubmittingPrincipalPwd(false);
    }
  };

  // Change Password (Privacy)
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg({ error: '', success: '' });

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPwdMsg({ error: 'New password and confirm password do not match', success: '' });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPwdMsg({ error: 'New password must be at least 6 characters long', success: '' });
      return;
    }

    setIsSubmittingPwd(true);
    try {
      const res = await api.put('/school-admin/settings/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (res.data.success) {
        setPwdMsg({ success: res.data.message, error: '' });
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      setPwdMsg({ error: err.response?.data?.message || 'Failed to change password', success: '' });
    } finally {
      setIsSubmittingPwd(false);
    }
  };

  const principal = schoolUsers.find((u) => u.role === 'PRINCIPAL') || null;
  const owners = schoolUsers.filter((u) => u.role === 'SCHOOL_ADMIN');
  const resolvedActiveSession =
    (Array.isArray(sessionsList) ? sessionsList.find((s) => s.isActive) : null) ||
    activeSession;
  const subscription = school?.subscriptions?.[0] || user?.subscription;
  const isSubscriptionDatePast = subscription?.endDate
    ? new Date(subscription.endDate) < new Date()
    : false;
  const isSubscriptionExpired = subscription
    ? Boolean(
        subscription.isExpired === true ||
        subscription.status === 'EXPIRED' ||
        isSubscriptionDatePast
      )
    : !user?.isSubscriptionActive;

  if (loading && !school && !teacherOverview) {
    return <ProfileSkeleton />;
  }

  const options = isTeacherOrStaff
    ? [
        {
          id: 'my-profile',
          title: 'My Profile',
          subtitle: `${teacherOverview?.staff?.designation || 'Faculty'} • Personal & contact details`,
          icon: User,
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        },
        {
          id: 'my-classes',
          to: '/teacher/my-class',
          title: 'My Classes',
          subtitle: `${teacherOverview?.classTeacherOf?.length || 0} Class Teacher • ${
            teacherOverview?.assignedSubjects?.length || 0
          } Subjects`,
          icon: GraduationCap,
          color: 'bg-blue-50 text-blue-700 border-blue-200',
        },
        {
          id: 'my-attendance',
          to: '/attendance',
          title: 'My Attendance',
          subtitle: 'Check-In, Check-Out & Monthly Calendar',
          icon: CalendarCheck,
          color: 'bg-teal-50 text-teal-700 border-teal-200',
        },
        {
          id: 'support',
          to: '/support',
          title: 'Help & Support',
          subtitle: 'Raise ticket, ask questions & helpline',
          icon: Headphones,
          color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          badge: 'Support',
          badgeColor: 'bg-indigo-100 text-indigo-800',
        },
        {
          id: 'privacy',
          title: 'Privacy & Password',
          subtitle: 'Change login password & account security',
          icon: ShieldCheck,
          color: 'bg-purple-50 text-purple-700 border-purple-200',
        },
      ]
    : [
        {
          id: 'account',
          title: 'Account',
          subtitle: 'School branding, logo, code & campus info',
          icon: School,
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        },
        {
          id: 'sessions',
          title: 'Academic Sessions',
          subtitle: resolvedActiveSession
            ? `Active: ${resolvedActiveSession.name} • Manage academic years`
            : 'Create & activate academic year cycle',
          icon: Calendar,
          color: 'bg-sky-50 text-sky-700 border-sky-200',
          badge: resolvedActiveSession?.name || 'Setup Needed',
          badgeColor: resolvedActiveSession
            ? 'bg-emerald-100 text-emerald-800'
            : 'bg-amber-100 text-amber-800',
          to: '/sessions',
        },
        {
          id: 'fee-setup',
          title: 'Fee Setup',
          subtitle: feeStructures.length > 0
            ? `${feeStructures.length} Class Fee Policies Configured`
            : 'Configure class tuition, admission & installment policy',
          icon: CreditCard,
          color: 'bg-teal-50 text-teal-700 border-teal-200',
          badge: feeStructures.length > 0 ? `${feeStructures.length} Classes` : 'Setup Needed',
          badgeColor: feeStructures.length > 0 ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800',
        },
        {
          id: 'payment-methods',
          title: 'Payment Methods',
          subtitle: 'Create UPI (Auto QR), Cash & Bank methods',
          icon: CreditCard,
          color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          to: '/fees/payment-methods',
        },
        {
          id: 'students',
          title: 'Students',
          subtitle: `${studentStats.totalStudents} Active Students • Prefix: ${school?.admissionPrefix || 'DPS'}`,
          icon: GraduationCap,
          color: 'bg-blue-50 text-blue-700 border-blue-200',
          badge: `${studentStats.totalStudents} Enrolled`,
          badgeColor: 'bg-blue-100 text-blue-800',
        },
        ...(isAdminOwner
          ? [
              {
                id: 'principal',
                title: 'Principal',
                subtitle: principal ? `Appointed: ${principal.name}` : 'Appoint single academic head',
                icon: UserPlus,
                color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                badge: principal ? 'Appointed (1/1)' : 'Not Appointed',
                badgeColor: principal ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-800',
              },
              {
                id: 'subscription',
                title: 'Subscription',
                subtitle: `${subscription?.plan?.name || 'Academic License'} • ${
                  isSubscriptionExpired ? 'Expired' : 'Active'
                }`,
                icon: Sparkles,
                color: isSubscriptionExpired
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200',
                badge: isSubscriptionExpired ? 'EXPIRED' : (subscription?.status || 'Active'),
                badgeColor: isSubscriptionExpired
                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                  : 'bg-emerald-100 text-emerald-800',
              },
              {
                id: 'trash',
                title: 'Trash',
                subtitle: 'View deactivated data & restore anytime',
                icon: Trash2,
                color: 'bg-rose-50 text-rose-700 border-rose-200',
                badge: trashCount > 0 ? `${trashCount} Items` : 'Empty',
                badgeColor: trashCount > 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600',
                to: '/trash',
              },
            ]
          : []),
        {
          id: 'public-links',
          title: 'Public Portal Links',
          subtitle: 'Online Admission & Staff recruitment portal links',
          icon: Globe,
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          badge: 'Public',
          badgeColor: 'bg-emerald-100 text-emerald-800',
        },
        {
          id: 'support',
          title: 'Help & Support',
          subtitle: 'Raise support ticket, ask questions & helpline',
          icon: Headphones,
          color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          badge: 'Support',
          badgeColor: 'bg-indigo-100 text-indigo-800',
          to: '/support',
        },
        {
          id: 'privacy',
          title: 'Privacy',
          subtitle: 'Change login password & account security',
          icon: ShieldCheck,
          color: 'bg-purple-50 text-purple-700 border-purple-200',
        },
      ];

  return (
    <div className="p-3.5 space-y-3.5 max-w-full min-w-0 overflow-x-hidden">
      {/* ========================================================================= */}
      {/* 1. TOP COMPACT PROFILE HERO CARD (Visible on all views)                   */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 min-w-[48px] max-w-[48px] h-[48px] rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-lg flex items-center justify-center shadow-xs flex-shrink-0 overflow-hidden">
            {resolvedSchoolLogo && !logoLoadError ? (
              <img
                src={resolvedSchoolLogo}
                alt={schoolForm.name || school?.name || 'School Logo'}
                onError={() => setLogoLoadError(true)}
                className="w-full h-full object-contain bg-white p-1"
              />
            ) : (
              <span>{user?.name?.charAt(0) || 'P'}</span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                  user?.role === 'SCHOOL_ADMIN'
                    ? 'text-amber-800 bg-amber-50 border-amber-300'
                    : user?.role === 'PRINCIPAL'
                    ? 'text-indigo-800 bg-indigo-50 border-indigo-300'
                    : 'text-slate-700 bg-slate-50 border-slate-200'
                }`}
              >
                {user?.role === 'SCHOOL_ADMIN'
                  ? '👑 OWNER'
                  : user?.role === 'PRINCIPAL'
                  ? '🎓 PRINCIPAL'
                  : user?.role}
              </span>
              <span className="text-[10px] font-bold text-slate-400 font-mono">
                {school?.code || 'DPS'}
              </span>
            </div>
            <h2 className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
              {user?.name}
            </h2>
            <p className="text-[11px] text-slate-500 truncate font-mono">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SUB-VIEW HEADER & QUICK SWITCHER (Shown when inside a section)        */}
      {/* ========================================================================= */}
      {currentView !== 'menu' && (
        <div className="space-y-2 animate-in fade-in">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setCurrentView('menu')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Profile</span>
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 capitalize">
              {currentView}
            </span>
          </div>

          {/* Quick segment pills to switch between options directly */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-xl overflow-x-auto no-scrollbar">
            {options.map((opt) => (
              <button
                key={opt.id}
                onClick={() =>
                  opt.to
                    ? navigate(opt.to, { state: { from: '/profile' } })
                    : setCurrentView(opt.id)
                }
                className={`px-3 py-1.5 text-[11px] font-bold rounded-lg whitespace-nowrap transition-all flex-shrink-0 ${
                  currentView === opt.id
                    ? 'bg-white text-emerald-800 font-extrabold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. MAIN MENU VIEW: Clean native mobile option list                        */}
      {/* ========================================================================= */}
      {currentView === 'menu' && (
        <div className="space-y-3 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
            {options.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  onClick={() =>
                    opt.to
                      ? navigate(opt.to, { state: { from: '/profile' } })
                      : setCurrentView(opt.id)
                  }
                  className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center border flex-shrink-0 ${opt.color}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {opt.title}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">
                        {opt.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {opt.badge && (
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${opt.badgeColor}`}
                      >
                        {opt.badge}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Universal Logout Button */}
          <button
            onClick={logout}
            className="w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs rounded-2xl border border-rose-200 flex items-center justify-center gap-2 active:scale-98 transition-transform shadow-xs"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out of School Account</span>
          </button>

          <p className="text-center text-[10px] text-slate-400 font-mono">
            EduCloud App v2.0 • Multi-Tenant School ERP
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TEACHER MY PROFILE VIEW                                                   */}
      {/* ========================================================================= */}
      {isTeacherOrStaff && currentView === 'my-profile' && (
        <div className="space-y-3 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
              Faculty Profile Details
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] text-slate-400 block">Full Name</span>
                <span className="font-bold text-slate-900">
                  {teacherOverview?.staff?.name || user?.name}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Employee Code</span>
                <span className="font-mono font-bold text-emerald-700">
                  {teacherOverview?.staff?.employeeCode || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Designation</span>
                <span className="font-bold text-slate-800">
                  {teacherOverview?.staff?.designation || 'Teacher'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Department</span>
                <span className="font-bold text-slate-800">
                  {teacherOverview?.staff?.department || 'General'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Phone</span>
                <span className="font-mono font-bold text-slate-800">
                  {teacherOverview?.staff?.phone || user?.phone || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Qualification</span>
                <span className="font-bold text-slate-800">
                  {teacherOverview?.staff?.qualification || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Joining Date</span>
                <span className="font-mono font-semibold text-slate-800">
                  {teacherOverview?.staff?.joiningDate
                    ? new Date(teacherOverview.staff.joiningDate).toLocaleDateString('en-IN')
                    : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Attendance Phone</span>
                <span className="font-semibold text-slate-800">
                  {teacherOverview?.staff?.hasRegisteredDevice ? 'Bound' : 'Not Bound'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. OPTION 1: ACCOUNT (School Identity, Logo, Prefix, Campus)              */}
      {/* ========================================================================= */}
      {currentView === 'account' && (
        <div className="space-y-3 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <School className="w-4 h-4 text-emerald-600" />
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  School Profile & Identity
                </h3>
                <p className="text-[10px] text-slate-400">Institutional branding & contact</p>
              </div>
            </div>

            {schoolMsg.error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {schoolMsg.error}
              </div>
            )}
            {schoolMsg.success && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-medium">
                {schoolMsg.success}
              </div>
            )}

            <form onSubmit={handleSaveSchool} className="space-y-3 text-xs">
              {/* Logo Preview (Strictly 56x56px, never overflows) */}
              <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="w-14 h-14 min-w-[56px] max-w-[56px] h-[56px] rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0 p-1">
                  {resolvedSchoolLogo && !logoLoadError ? (
                    <img
                      src={resolvedSchoolLogo}
                      alt={schoolForm.name || 'School Logo'}
                      onError={() => setLogoLoadError(true)}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <School className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    {uploadingLogo ? 'Uploading School Logo...' : 'Upload School Logo'}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingLogo || isExpired}
                    onChange={handleLogoUpload}
                    className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white font-bold cursor-pointer disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">School Name *</label>
                <input
                  type="text"
                  required
                  value={schoolForm.name}
                  onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Admission Prefix</label>
                  <input
                    type="text"
                    required
                    value={schoolForm.admissionPrefix}
                    onChange={(e) => setSchoolForm({ ...schoolForm, admissionPrefix: e.target.value.toUpperCase() })}
                    placeholder="DPS"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    required
                    value={schoolForm.phone}
                    onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Official Email</label>
                <input
                  type="email"
                  required
                  value={schoolForm.email}
                  onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Campus Address</label>
                <input
                  type="text"
                  value={schoolForm.address}
                  onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
                  placeholder="Street / Campus Location"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={schoolForm.city}
                    onChange={(e) => setSchoolForm({ ...schoolForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={schoolForm.state}
                    onChange={(e) => setSchoolForm({ ...schoolForm, state: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmittingSchool || uploadingLogo || isExpired}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold rounded-xl shadow-xs shadow-emerald-600/30 flex items-center justify-center gap-1.5 active:scale-98 transition-transform"
              >
                <Save className="w-4 h-4" />
                <span>{uploadingLogo ? 'Uploading Logo...' : isSubmittingSchool ? 'Saving...' : 'Save School Details'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. OPTION 2: PRINCIPAL (Single Academic Head - 1 Allowed Per School)      */}
      {/* ========================================================================= */}
      {currentView === 'principal' && (
        <div className="space-y-3 animate-in fade-in">
          {/* Header Card */}
          <div className="bg-gradient-to-tr from-indigo-900 to-slate-900 rounded-2xl text-white p-3.5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                Academic Leadership
              </span>
              <span className="text-[10px] font-mono text-indigo-300 font-bold">
                {principal ? '1 of 1 Appointed' : '0 of 1 Appointed'}
              </span>
            </div>
            <p className="text-[11px] text-indigo-200 leading-tight">
              Each school has only <strong>one Academic Principal</strong> who manages curriculum, teachers, classes, and students.
            </p>
            {/* Show Appoint button ONLY when NO Principal exists! Multiple create option is removed */}
            {!principal && (
              <button
                onClick={() => setIsAppointOpen(!isAppointOpen)}
                className="px-3.5 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isAppointOpen ? 'Close Form' : '+ Appoint School Principal'}</span>
              </button>
            )}
          </div>

          {/* Sub-Tabs for Principal: [ Profile & Permissions ] [ Reset Password ] */}
          {principal && (
            <div className="flex bg-slate-100 p-1 rounded-2xl text-xs font-bold shadow-2xs">
              <button
                type="button"
                onClick={() => {
                  setPrincipalTab('details');
                  setIsEditPrincipalOpen(false);
                }}
                className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  principalTab === 'details'
                    ? 'bg-white text-indigo-950 shadow-xs font-black'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Profile & Permissions</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrincipalTab('password');
                  setIsEditPrincipalOpen(false);
                }}
                className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  principalTab === 'password'
                    ? 'bg-white text-indigo-950 shadow-xs font-black'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Reset Password</span>
              </button>
            </div>
          )}

          {/* Feedback Messages */}
          {principalMsg.success && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{principalMsg.success}</span>
            </div>
          )}
          {principalMsg.error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{principalMsg.error}</span>
            </div>
          )}

          {/* Appoint Principal Form (ONLY shown when NO principal exists) */}
          {!principal && isAppointOpen && (
            <div className="bg-white rounded-2xl border-2 border-indigo-200/90 shadow-md p-3.5 space-y-2.5 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-indigo-50 pb-2">
                <span className="text-xs font-black uppercase text-indigo-900 tracking-wider">
                  Appoint School Principal (1 Allowed)
                </span>
                <button
                  type="button"
                  onClick={() => setIsAppointOpen(false)}
                  className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 font-bold flex items-center justify-center text-xs"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleAppointPrincipal} className="space-y-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Rajesh Sharma"
                    value={principalForm.name}
                    onChange={(e) => setPrincipalForm({ ...principalForm, name: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Official Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="principal@school.com"
                      value={principalForm.email}
                      onChange={(e) => setPrincipalForm({ ...principalForm, email: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Phone *</label>
                    <input
                      type="text"
                      required
                      placeholder="Phone Number"
                      value={principalForm.phone}
                      onChange={(e) => setPrincipalForm({ ...principalForm, phone: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    Password <span className="text-slate-400 font-normal">(Default: Phone number)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Leave empty to use phone number as password"
                    value={principalForm.password}
                    onChange={(e) => setPrincipalForm({ ...principalForm, password: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-800"
                  />
                </div>

                {/* Module Access Permissions Matrix */}
                <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-1.5">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                        Principal Access Permissions
                      </span>
                      <p className="text-[10px] text-slate-400">
                        Set Read Only, Read & Write, or No Access per module
                      </p>
                    </div>

                    {/* Presets */}
                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                      <span className="text-[9px] font-bold text-slate-400 px-1">Preset:</span>
                      <button
                        type="button"
                        onClick={() => handleApplyPrincipalPreset('ALL_WRITE')}
                        className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                      >
                        All Write
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPrincipalPreset('ACADEMIC')}
                        className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors"
                      >
                        Academic
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPrincipalPreset('ALL_READ')}
                        className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                      >
                        All Read
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {permissionModules.map((mod) => {
                      const ModIcon = mod.icon;
                      const currentLevel = principalForm.permissions?.[mod.key] || 'WRITE';
                      return (
                        <div
                          key={mod.key}
                          className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col gap-2 shadow-2xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0">
                              <ModIcon className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-xs font-extrabold text-slate-800">
                              {mod.label}
                            </span>
                          </div>

                          {/* 3-Way Segmented Control */}
                          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleSetPrincipalPermission(mod.key, 'NONE')}
                              className={`py-1.5 rounded-md text-[10px] font-black transition-all ${
                                currentLevel === 'NONE'
                                  ? 'bg-rose-500 text-white shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              None
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetPrincipalPermission(mod.key, 'READ')}
                              className={`py-1.5 rounded-md text-[10px] font-black transition-all ${
                                currentLevel === 'READ'
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Read
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetPrincipalPermission(mod.key, 'WRITE')}
                              className={`py-1.5 rounded-md text-[10px] font-black transition-all ${
                                currentLevel === 'WRITE'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Read & Write
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingPrincipal}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs shadow-xs active:scale-98 transition-transform"
                >
                  {isSubmittingPrincipal ? 'Appointing...' : 'Appoint Principal'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 1: Profile & Permissions (Mutually Exclusive: Edit Mode OR View Mode) */}
          {principal && principalTab === 'details' && (
            <>
              {/* EDIT MODE: Only shown when isEditPrincipalOpen is TRUE */}
              {isEditPrincipalOpen ? (
                <div className="bg-white rounded-2xl border-2 border-indigo-200/90 shadow-md p-3.5 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-indigo-50 pb-2">
                    <span className="text-xs font-black uppercase text-indigo-900 tracking-wider">
                      Update Principal Profile & Permissions
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditPrincipalOpen(false)}
                      className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 font-bold flex items-center justify-center text-xs hover:bg-slate-200"
                    >
                      ×
                    </button>
                  </div>

                  <form onSubmit={handleUpdatePrincipal} className="space-y-2.5 text-xs">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={editPrincipalForm.name}
                        onChange={(e) => setEditPrincipalForm({ ...editPrincipalForm, name: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Email *</label>
                        <input
                          type="email"
                          required
                          value={editPrincipalForm.email}
                          onChange={(e) => setEditPrincipalForm({ ...editPrincipalForm, email: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Phone *</label>
                        <input
                          type="text"
                          required
                          value={editPrincipalForm.phone}
                          onChange={(e) => setEditPrincipalForm({ ...editPrincipalForm, phone: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Edit Principal Access Permissions Matrix */}
                    <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-1.5">
                        <div>
                          <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                            Principal Access Permissions
                          </span>
                          <p className="text-[10px] text-slate-400">
                            Adjust Read Only, Read & Write, or No Access per module
                          </p>
                        </div>

                        {/* Presets */}
                        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                          <span className="text-[9px] font-bold text-slate-400 px-1">Preset:</span>
                          <button
                            type="button"
                            onClick={() => handleApplyEditPrincipalPreset('ALL_WRITE')}
                            className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                          >
                            All Write
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyEditPrincipalPreset('ACADEMIC')}
                            className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors"
                          >
                            Academic
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyEditPrincipalPreset('ALL_READ')}
                            className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                          >
                            All Read
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {permissionModules.map((mod) => {
                          const ModIcon = mod.icon;
                          const currentLevel = editPrincipalForm.permissions?.[mod.key] || 'WRITE';
                          return (
                            <div
                              key={mod.key}
                              className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col gap-2 shadow-2xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0">
                                  <ModIcon className="w-3.5 h-3.5" />
                                </div>
                                <span className="text-xs font-extrabold text-slate-800">
                                  {mod.label}
                                </span>
                              </div>

                              {/* 3-Way Segmented Control */}
                              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                                <button
                                  type="button"
                                  onClick={() => handleSetEditPrincipalPermission(mod.key, 'NONE')}
                                  className={`py-1.5 rounded-md text-[10px] font-black transition-all ${
                                    currentLevel === 'NONE'
                                      ? 'bg-rose-500 text-white shadow-xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  None
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetEditPrincipalPermission(mod.key, 'READ')}
                                  className={`py-1.5 rounded-md text-[10px] font-black transition-all ${
                                    currentLevel === 'READ'
                                      ? 'bg-blue-600 text-white shadow-xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Read
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetEditPrincipalPermission(mod.key, 'WRITE')}
                                  className={`py-1.5 rounded-md text-[10px] font-black transition-all ${
                                    currentLevel === 'WRITE'
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Read & Write
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsEditPrincipalOpen(false)}
                        className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-xl text-xs transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmittingPrincipal}
                        className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs shadow-xs active:scale-98 transition-transform"
                      >
                        {isSubmittingPrincipal ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                /* VIEW MODE: Only shown when isEditPrincipalOpen is FALSE */
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 block">
                      Official School Principal
                    </span>
                    <span className="text-[9px] font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                      1 of 1 Maximum
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200/90 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-800 text-white font-black text-sm flex items-center justify-center flex-shrink-0 shadow-xs">
                          {principal.name?.charAt(0) || 'P'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-300">
                              🎓 OFFICIAL PRINCIPAL
                            </span>
                            <span className="font-extrabold text-xs text-slate-900 truncate">{principal.name}</span>
                          </div>
                          <div className="text-[10px] text-slate-600 font-mono mt-0.5 truncate">
                            {principal.email} {principal.phone && `• ${principal.phone}`}
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300 flex-shrink-0">
                        {principal.status || 'ACTIVE'}
                      </span>
                    </div>

                    {/* Active Permissions Summary */}
                    <div className="pt-2 border-t border-indigo-100 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-extrabold uppercase text-indigo-900 tracking-wider flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                          Active Access Permissions
                        </span>
                        <span className="text-[9px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                          {Object.values(principal.permissions || defaultPrincipalPermissions).filter((v) => v === 'WRITE').length} Write /{' '}
                          {Object.values(principal.permissions || defaultPrincipalPermissions).filter((v) => v === 'READ').length} Read
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        {permissionModules.map((mod) => {
                          const level = principal.permissions?.[mod.key] || defaultPrincipalPermissions[mod.key] || 'WRITE';
                          const ModIcon = mod.icon;
                          return (
                            <div
                              key={mod.key}
                              className="bg-white/80 p-1.5 rounded-xl border border-indigo-100 flex items-center justify-between shadow-2xs"
                            >
                              <span className="text-[10px] font-bold text-slate-700 truncate flex items-center gap-1">
                                <ModIcon className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                {mod.label.split('&')[0].trim()}
                              </span>
                              <span
                                className={`text-[8px] font-black px-1.5 py-0.2 rounded-md ${
                                  level === 'WRITE'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : level === 'READ'
                                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                                }`}
                              >
                                {level === 'WRITE' ? 'Read/Write' : level === 'READ' ? 'Read Only' : 'No Access'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-indigo-100 flex items-center justify-between text-[10px]">
                      <button
                        type="button"
                        onClick={() => setPrincipalTab('password')}
                        className="font-bold text-slate-600 hover:text-indigo-800 flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs"
                      >
                        <KeyRound className="w-3 h-3 text-indigo-600" />
                        <span>Reset Password</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenEditPrincipal}
                        className="font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 shadow-xs active:scale-95 transition-transform"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit Details & Permissions</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: Dedicated Reset Password Tab */}
          {principal && principalTab === 'password' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3.5 animate-in fade-in">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-black shadow-xs">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Reset Principal Login Password
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Set a new password for {principal.name} ({principal.email})
                  </p>
                </div>
              </div>

              <form onSubmit={handleResetPrincipalPassword} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    New Login Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPrincipalPwd ? 'text' : 'password'}
                      required
                      placeholder="Minimum 6 characters"
                      value={principalPwdForm.newPassword}
                      onChange={(e) => setPrincipalPwdForm({ ...principalPwdForm, newPassword: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-indigo-500 font-mono pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPrincipalPwd(!showPrincipalPwd)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Confirm New Password *
                  </label>
                  <input
                    type={showPrincipalPwd ? 'text' : 'password'}
                    required
                    placeholder="Re-enter new password"
                    value={principalPwdForm.confirmPassword}
                    onChange={(e) => setPrincipalPwdForm({ ...principalPwdForm, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-indigo-500 font-mono"
                  />
                </div>

                {/* Quick helper to set password as phone */}
                {principal.phone && (
                  <button
                    type="button"
                    onClick={() => setPrincipalPwdForm({
                      newPassword: principal.phone.trim(),
                      confirmPassword: principal.phone.trim(),
                    })}
                    className="text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg border border-indigo-200/80 transition-colors inline-flex items-center gap-1"
                  >
                    <span>Quick: Use Phone Number ({principal.phone})</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingPrincipalPwd}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs shadow-xs active:scale-98 transition-transform"
                >
                  {isSubmittingPrincipalPwd ? 'Updating Password...' : 'Update Principal Password'}
                </button>
              </form>
            </div>
          )}

          {/* Placeholder when No Principal Appointed */}
          {!principal && !isAppointOpen && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 text-center space-y-1.5">
              <GraduationCap className="w-8 h-8 text-indigo-500 mx-auto" />
              <p className="text-xs font-bold text-slate-700">No Principal Appointed</p>
              <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                Tap '+ Appoint School Principal' above to set up the single academic head account.
              </p>
            </div>
          )}

          {/* School Owner Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 block">
              School Ownership
            </span>
            {owners.map((o) => (
              <div
                key={o.id}
                className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-200/80 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                      👑 OWNER
                    </span>
                    <span className="font-extrabold text-xs text-slate-900">{o.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-600 font-mono mt-0.5">
                    {o.email} {o.phone && `• ${o.phone}`}
                  </div>
                </div>
                <span className="text-[9px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                  {o.status || 'ACTIVE'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. OPTION 3: SUBSCRIPTION (License, Plan, Billing & Features)             */}
      {/* ========================================================================= */}
      {currentView === 'subscription' && (
        <div className="space-y-3 animate-in fade-in">
          <div className="bg-gradient-to-br from-slate-950 to-slate-900 rounded-2xl text-white p-4 shadow-xs space-y-3 border border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                ERP Subscription
              </span>
              <span
                className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                  isSubscriptionExpired
                    ? 'text-rose-400 bg-rose-500/20 border-rose-500/40'
                    : 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40'
                }`}
              >
                {isSubscriptionExpired ? 'EXPIRED' : (subscription?.status || 'ACTIVE')}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                {isSubscriptionExpired ? 'Expired Plan (Read-Only Mode)' : 'Active Plan'}
              </span>
              <h4 className="text-lg font-black text-white mt-0.5 flex items-center gap-1.5">
                <span>{subscription?.plan?.name || 'Academic License'}</span>
                {isSubscriptionExpired ? (
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-400" />
                )}
              </h4>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Plan Cycle:</span>
                <span className="font-mono font-bold text-slate-200">
                  {subscription?.plan?.billingCycle || 'ANNUAL'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Valid Until:</span>
                <span
                  className={`font-mono font-bold ${
                    isSubscriptionExpired ? 'text-rose-300' : 'text-slate-200'
                  }`}
                >
                  {subscription?.endDate
                    ? `${new Date(subscription.endDate).toLocaleDateString()}${
                        isSubscriptionExpired ? ' (Expired)' : ''
                      }`
                    : 'Active'}
                </span>
              </div>
            </div>

            {isSubscriptionExpired && (
              <div className="mt-3 p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Subscription Term Expired:</strong> Term ended on{' '}
                  {subscription?.endDate
                    ? new Date(subscription.endDate).toLocaleDateString()
                    : '25/11/2026'}
                  . School is currently operating in <strong>Read-Only Mode</strong>. Creating admissions, hiring staff, and collecting fees are paused. Please contact Super Admin to renew your license.
                </span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 block">
                Plan Features Included
              </span>
              {isSubscriptionExpired && (
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                  Locked (Read-Only)
                </span>
              )}
            </div>
            <div className="space-y-1.5 text-xs text-slate-700">
              {[
                'Unlimited Students & Public Admission',
                'Academic Sessions & Class Allocation',
                'Curriculum & Subject-Teacher Mapping',
                'Fees Ledger & Instant Receipts',
                'Faculty & Staff Directory',
                'Dual Leadership (Owner & Principal)',
              ].map((f, i) => (
                <div key={i} className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-2">
                    {isSubscriptionExpired ? (
                      <Lock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    )}
                    <span className="text-[11px] font-medium text-slate-800">{f}</span>
                  </div>
                  {isSubscriptionExpired && (
                    <span className="text-[9px] font-bold text-slate-400 font-mono">
                      VIEW ONLY
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* All Subscription History */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Subscription History
              </span>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {(school?.subscriptions || []).length} Records
              </span>
            </div>

            {(!school?.subscriptions || school.subscriptions.length === 0) ? (
              <p className="text-xs text-slate-400 text-center py-4">
                No subscription history found.
              </p>
            ) : (
              <div className="space-y-2">
                {school.subscriptions.map((subItem, idx) => {
                  const subExpired =
                    subItem.isExpired === true ||
                    subItem.status === 'EXPIRED' ||
                    (subItem.endDate && new Date(subItem.endDate) < new Date());
                  return (
                    <div
                      key={subItem._id || subItem.id || idx}
                      className={`p-3 rounded-xl border ${
                        subExpired
                          ? 'bg-slate-50/80 border-slate-200'
                          : 'bg-emerald-50/40 border-emerald-200/80'
                      } space-y-1.5`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {subItem.plan?.name || 'Academic License'}
                          </span>
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200 flex-shrink-0">
                            {subItem.plan?.billingCycle || 'PLAN'}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full border flex-shrink-0 ${
                            subExpired
                              ? 'text-rose-700 bg-rose-50 border-rose-200'
                              : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          {subExpired ? 'EXPIRED' : subItem.status || 'ACTIVE'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-600">
                        <span className="font-mono">
                          {subItem.startDate ? new Date(subItem.startDate).toLocaleDateString() : 'N/A'}
                          {' → '}
                          {subItem.endDate ? new Date(subItem.endDate).toLocaleDateString() : 'N/A'}
                        </span>
                        <span className="font-mono font-bold text-slate-800">
                          ₹{(subItem.amountPaid ?? subItem.plan?.price ?? 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. OPTION 4: PRIVACY (Change Password & Security)                         */}
      {/* ========================================================================= */}
      {currentView === 'privacy' && (
        <div className="space-y-3 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <Lock className="w-4 h-4 text-slate-700" />
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Change Login Password
                </h3>
                <p className="text-[10px] text-slate-400">Secure your account credentials</p>
              </div>
            </div>

            {pwdMsg.error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {pwdMsg.error}
              </div>
            )}
            {pwdMsg.success && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-medium">
                {pwdMsg.success}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-2.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Current Password *</label>
                <input
                  type="password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  placeholder="Enter current password"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">New Password *</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    placeholder="Min 6 chars"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    placeholder="Repeat password"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmittingPwd}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold rounded-xl shadow-xs flex items-center justify-center gap-1.5 active:scale-98 transition-transform"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{isSubmittingPwd ? 'Updating Password...' : 'Update Password'}</span>
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 block">
              Security & Isolation
            </span>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span className="text-[11px]">Strict multi-tenant database isolation by School ID.</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span className="text-[11px]">10-salt rounds Bcrypt password encryption.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* OPTION: FEE SETUP & POLICY                                                */}
      {/* ========================================================================= */}
      {currentView === 'fee-setup' && (
        <div className="space-y-3 animate-in fade-in">
          {/* Header Card */}
          <div className="bg-gradient-to-r from-teal-800 to-emerald-900 text-white rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300 bg-white/10 px-2 py-0.5 rounded-md inline-block">
                Fee Setup
              </span>
              <h3 className="text-sm font-black mt-1">Class Fees</h3>
              <p className="text-[10px] text-teal-100/90 mt-0.5">
                Session: <strong className="text-white">{activeSession?.name || 'Current Academic Session'}</strong>
              </p>
            </div>
            {isExpired ? (
              <button
                type="button"
                onClick={() => toast.lock('Subscription expired. Adding class fees is disabled.')}
                className="px-3 py-2 bg-white/20 text-white/70 font-extrabold text-xs rounded-xl flex items-center gap-1 flex-shrink-0 cursor-not-allowed"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Locked</span>
              </button>
            ) : (
              <Link
                to="/fee-structure/new"
                className="px-3 py-2 bg-white text-teal-900 font-extrabold text-xs rounded-xl shadow-xs active:scale-95 transition-transform flex items-center gap-1 flex-shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Class Fee</span>
              </Link>
            )}
          </div>

          {/* Quick Operations Bar */}
          <div className="grid grid-cols-2 gap-2">
            {isExpired ? (
              <div
                onClick={() => toast.lock('Subscription expired. Fee collection is locked.')}
                className="p-3 bg-slate-50 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2.5 cursor-not-allowed opacity-60"
              >
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center font-bold">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-500">Collect Fee</span>
                  <span className="text-[10px] text-slate-400">Locked in Read-Only</span>
                </div>
              </div>
            ) : (
              <Link
                to="/fees/collect"
                className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2.5 active:scale-95 transition-transform"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">Collect Fee</span>
                  <span className="text-[10px] text-slate-400">Record student payment</span>
                </div>
              </Link>
            )}

            <Link
              to="/fees"
              className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2.5 active:scale-95 transition-transform"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                <Receipt className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold text-slate-800">Fee Receipts</span>
                <span className="text-[10px] text-slate-400">View transaction ledger</span>
              </div>
            </Link>
          </div>

          {/* Promotion Admission Fee YES / NO Setting */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-xs font-black text-slate-900">
                  Charge Admission Fee on Re-Admission / Promotion?
                </h4>
                <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                  Applies when promoting students to the next class (e.g. LKG &rarr; UKG).
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide border flex-shrink-0 ${
                  savingPromotionPolicy
                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                    : school?.chargeAdmissionFeeOnPromotion
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {savingPromotionPolicy
                  ? 'Saving...'
                  : school?.chargeAdmissionFeeOnPromotion
                  ? 'Current: YES'
                  : 'Current: NO'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={savingPromotionPolicy || isExpired}
                onClick={() => handleSetPromotionAdmissionFee(false)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 ${
                  !school?.chargeAdmissionFeeOnPromotion
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {!school?.chargeAdmissionFeeOnPromotion && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                <span>NO (Regular Fee Only)</span>
              </button>

              <button
                type="button"
                disabled={savingPromotionPolicy || isExpired}
                onClick={() => handleSetPromotionAdmissionFee(true)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 ${
                  Boolean(school?.chargeAdmissionFeeOnPromotion)
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {Boolean(school?.chargeAdmissionFeeOnPromotion) && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                <span>YES (Charge Admission Fee)</span>
              </button>
            </div>

            {promotionPolicySaved && (
              <p className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{promotionPolicySaved}</span>
              </p>
            )}
          </div>

          {/* Configured Structures List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">
                Configured Classes ({feeStructures.length})
              </h4>
              <button
                type="button"
                disabled={loadingFeeStructures}
                onClick={fetchFeeStructures}
                className="text-[10px] font-bold text-teal-700 hover:text-teal-900 disabled:opacity-50"
              >
                {loadingFeeStructures ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            {loadingFeeStructures && feeStructures.length === 0 ? (
              <CardListSkeleton count={3} />
            ) : feeStructures.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2.5">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700">No Fee Structures Configured Yet</p>
                  <p className="text-[10px] text-slate-400 max-w-xs mx-auto mt-0.5">
                    Set up tuition, admission, and installment fees for each class so new admissions can calculate fees accurately.
                  </p>
                </div>
                {isExpired ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400">
                    <Lock className="w-3.5 h-3.5" />
                    Fee structure configuration locked
                  </span>
                ) : (
                  <Link
                    to="/fee-structure/new"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs rounded-xl shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Configure First Class Fee</span>
                  </Link>
                )}
              </div>
            ) : (
              feeStructures.map((st) => (
                <div
                  key={st.id || st._id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-sm font-black text-slate-900">{st.className}</h4>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 bg-teal-50 text-teal-800 rounded-md border border-teal-200">
                          {{
                            MONTHLY: 'Monthly',
                            QUARTERLY: 'Quarterly',
                            HALF_YEARLY: 'Half-Yearly',
                            ANNUALLY: 'Yearly',
                          }[st.billingCycle] || st.billingCycle || 'Monthly'}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-emerald-700 block mt-0.5 font-mono">
                        ₹{(st.totalAnnualFee || 0).toLocaleString()} <span className="text-[10px] font-normal text-slate-400">/ year</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {isExpired ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-100 rounded-md border border-slate-200 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Locked
                        </span>
                      ) : (
                        <>
                          <Link
                            to={`/fee-structure/${st.id || st._id}/edit`}
                            className="px-2.5 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors"
                          >
                            Edit
                          </Link>
                          <button
                            disabled={deletingFeeId === (st.id || st._id)}
                            onClick={() => handleDeleteFeeStructure(st.id || st._id, st.className)}
                            className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Fee heads breakdown chips */}
                  {st.heads && st.heads.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                      {st.heads.map((h, i) => {
                        const f = Number(h.frequency);
                        const cycleLabel = f === 12 ? 'Monthly' : f === 4 ? 'Quarterly' : f === 2 ? 'Half-Yearly' : 'Once';
                        return (
                          <span
                            key={i}
                            className="text-[10px] font-medium bg-slate-50 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200/80 flex items-center gap-1"
                          >
                            <span className="text-[8px] font-black uppercase px-1 rounded bg-slate-200/80 text-slate-700">
                              {cycleLabel}
                            </span>
                            <span>{h.name}:</span>
                            <strong className="font-mono text-slate-900">₹{h.amount}</strong>
                            {f > 1 ? <span className="text-emerald-700 font-mono text-[9px]">({f}x)</span> : ''}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* OPTION: STUDENTS & ADMISSIONS                                             */}
      {/* ========================================================================= */}
      {currentView === 'students' && (
        <div className="space-y-3 animate-in fade-in">
          {/* Header Card */}
          <div className="bg-gradient-to-r from-blue-800 to-indigo-900 text-white rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 bg-white/10 px-2 py-0.5 rounded-md inline-block">
                Students Management
              </span>
              <h3 className="text-sm font-black mt-1">Enrollment & Admissions</h3>
              <p className="text-[10px] text-blue-100/90 mt-0.5">
                Prefix: <strong className="text-white font-mono">{school?.admissionPrefix || 'DPS'}</strong> (Sequential: {school?.admissionPrefix || 'DPS'}-{new Date().getFullYear()}-001)
              </p>
            </div>
            <Link
              to="/students/admission"
              className="px-3 py-2 bg-white text-blue-900 font-extrabold text-xs rounded-xl shadow-xs active:scale-95 transition-transform flex items-center gap-1 flex-shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Admission</span>
            </Link>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs text-center">
              <span className="block text-base font-black text-slate-900">
                {studentStats.totalStudents}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Total Enrolled
              </span>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs text-center">
              <span className="block text-base font-black text-emerald-700 font-mono">
                {school?.admissionPrefix || 'DPS'}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Adm Prefix
              </span>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs text-center">
              <span className={`block text-base font-black ${studentStats.pendingCount > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                {studentStats.pendingCount}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Pending Apps
              </span>
            </div>
          </div>

          {/* Quick Navigation Buttons */}
          <div className="space-y-2">
            <Link
              to="/students/admission"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 active:scale-98 transition-transform"
            >
              <UserPlus className="w-4 h-4" />
              <span>Take New Student Admission</span>
            </Link>

            <Link
              to="/students"
              className="w-full py-3 bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-xs rounded-2xl border border-slate-200 shadow-xs flex items-center justify-center gap-2 active:scale-98 transition-transform"
            >
              <GraduationCap className="w-4 h-4 text-blue-600" />
              <span>Open Complete Student Directory ({studentStats.totalStudents} Students)</span>
            </Link>
          </div>

          {/* Pending Applications Alert Banner */}
          {studentStats.pendingCount > 0 && (
            <Link
              to="/students"
              className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-amber-900 active:scale-98 transition-transform"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold block">{studentStats.pendingCount} Online Admission Applications Pending</span>
                  <span className="text-[10px] text-amber-700">Tap to review & approve applications</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-600" />
            </Link>
          )}

          {/* Recent Enrolled Students Mini List */}
          {studentStats.recentStudents && studentStats.recentStudents.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Recent Admissions
                </span>
                <Link to="/students" className="text-[11px] font-bold text-blue-600 hover:text-blue-800">
                  View All &rarr;
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {studentStats.recentStudents.slice(0, 4).map((s) => (
                  <Link
                    key={s.id || s._id}
                    to={`/students/${s.id || s._id}`}
                    className="py-2 flex items-center justify-between hover:bg-slate-50 rounded-xl px-1.5 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center">
                        {s.firstName?.charAt(0)}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">
                          {s.firstName} {s.lastName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Adm #{s.admissionNo} • Roll #{s.rollNo}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                      {s.classRoom ? `${s.classRoom.name}-${s.classRoom.section}` : '-'}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 10. OPTION: PUBLIC PORTAL LINKS (Shareable URLs for Admission & Staff)    */}
      {/* ========================================================================= */}
      {currentView === 'public-links' && (
        <div className="space-y-3.5 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  School Public Portals & Links
                </h3>
                <p className="text-xs text-slate-500">
                  Direct shareable URLs for parents & staff applications
                </p>
              </div>
            </div>

            {isExpired && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-amber-900 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  <strong>Read-Only Notice:</strong> Subscription has expired. New online submissions from these public links are temporarily locked until subscription renewal.
                </span>
              </div>
            )}

            {/* Admission Portal Card */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Online Student Admission Link</h4>
                    <p className="text-[10px] text-slate-500">Allows parents to apply for admission directly</p>
                  </div>
                </div>
                <a
                  href={admissionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1 shadow-xs"
                >
                  <span>Preview</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono text-xs text-slate-700 break-all select-all">
                {admissionUrl}
              </div>

              <button
                type="button"
                onClick={() => handleCopyLink(admissionUrl, 'admission')}
                className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all shadow-xs ${
                  copiedLink === 'admission'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {copiedLink === 'admission' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Admission Link Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Online Admission Link</span>
                  </>
                )}
              </button>
            </div>

            {/* Staff Join Portal Card */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Staff & Teacher Join Link</h4>
                    <p className="text-[10px] text-slate-500">Recruitment portal for teacher job applications</p>
                  </div>
                </div>
                <a
                  href={staffJoinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-amber-800 inline-flex items-center gap-1 shadow-xs"
                >
                  <span>Preview</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono text-xs text-slate-700 break-all select-all">
                {staffJoinUrl}
              </div>

              <button
                type="button"
                onClick={() => handleCopyLink(staffJoinUrl, 'staff')}
                className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all shadow-xs ${
                  copiedLink === 'staff'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                {copiedLink === 'staff' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Staff Join Link Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Staff Join Link</span>
                  </>
                )}
              </button>
            </div>

            {/* Sharing Instructions */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-slate-600 text-xs">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-slate-500" />
                <span>How to use these public links:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-500">
                <li>Share the Admission link with parents via WhatsApp, SMS, or post it on social media.</li>
                <li>Add these links as buttons on your school's official website.</li>
                <li>All submissions will appear immediately in your ERP under <strong>Students &rarr; Online Applications</strong> or <strong>Staff &rarr; Applications</strong>.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;

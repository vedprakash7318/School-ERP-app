import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { getCached, setCached, clearFastCache } from '../utils/fastCache';
import { useSmartBack } from '../utils/navigation';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  CreditCard,
  Plus,
  Trash2,
  Calendar,
  AlertCircle,
  AlertTriangle,
  Lock,
  CheckCircle2,
} from 'lucide-react';

const normalizeFeeHeads = (rawHeads = []) => {
  const admIdx = rawHeads.findIndex(
    (h) => Boolean(h?.isAdmissionFee) || /admission/i.test(String(h?.name || ''))
  );
  const existingAdm = admIdx >= 0 ? rawHeads[admIdx] : null;
  const fixedAdmissionHead = {
    name: 'Admission Fee',
    amount: existingAdm && existingAdm.amount !== undefined && existingAdm.amount !== null ? String(existingAdm.amount) : '0',
    frequency: existingAdm?.frequency || 1,
    isAdmissionFee: true,
  };
  const otherHeads = rawHeads
    .filter((_, i) => i !== admIdx)
    .map((h) => ({
      name: h.name || '',
      amount: h.amount !== undefined && h.amount !== null ? String(h.amount) : '',
      frequency: h.frequency || 1,
      isAdmissionFee: false,
    }));
  return [fixedAdmissionHead, ...otherHeads];
};

const FeeStructureForm = () => {
  const { user } = useAuth();
  const isExpired = !user?.isSubscriptionActive;

  const { id } = useParams();
  const goBack = useSmartBack('/profile?tab=fee-setup');
  const isEditing = Boolean(id && id !== 'undefined');

  const cachedSessions = getCached('sessions');
  const cachedClasses = getCached('classes');
  const cachedFees = getCached('profile-fees');

  const initialActiveSession = Array.isArray(cachedSessions)
    ? cachedSessions.find((s) => s.isActive) || null
    : cachedFees?.activeSession || null;
  const initialExisting = Array.isArray(cachedFees?.list) ? cachedFees.list : [];
  const initialClasses = Array.isArray(cachedClasses) ? cachedClasses : [];

  const [activeSession, setActiveSession] = useState(initialActiveSession);
  const [classes, setClasses] = useState(initialClasses);
  const [existingStructures, setExistingStructures] = useState(initialExisting);
  const [loading, setLoading] = useState(
    isEditing || (!initialClasses.length && !initialActiveSession)
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    className: 'Class 1',
    billingCycle: 'MONTHLY',
    heads: [
      { name: 'Admission Fee', amount: '6000', frequency: 1, isAdmissionFee: true },
      { name: 'Tuition Fee', amount: '2500', frequency: 12, isAdmissionFee: false },
      { name: 'Exam Fee', amount: '2000', frequency: 1, isAdmissionFee: false },
      { name: 'Lab / Computer Fee', amount: '1200', frequency: 4, isAdmissionFee: false },
    ],
  });

  useEffect(() => {
    fetchInitialData();
  }, [id]);

  const fetchInitialData = async () => {
    try {
      const [sessRes, clsRes, fsListRes] = await Promise.all([
        api.get('/school-admin/sessions'),
        api.get('/school-admin/classes', { params: { limit: 100 } }),
        api.get('/school-admin/fee-structures').catch(() => ({ data: { success: false, data: [] } })),
      ]);

      let active = null;
      if (sessRes.data.success) {
        setCached('sessions', sessRes.data.data || []);
        active = sessRes.data.data.find((s) => s.isActive) || null;
        setActiveSession(active);
      }

      const existingList = fsListRes.data?.success ? fsListRes.data.data || [] : [];
      setExistingStructures(existingList);
      if (fsListRes.data?.success) {
        setCached('profile-fees', { list: existingList, activeSession: active || fsListRes.data.activeSession || null });
      }

      const configuredSet = new Set(
        existingList
          .filter((st) => {
            if (isEditing && (st.id === id || st._id === id)) return false;
            if (!active) return true;
            const sessId = st.academicSession?._id || st.academicSession?.id || st.academicSession;
            return !sessId || sessId === (active.id || active._id);
          })
          .map((st) => (st.className || '').trim().toLowerCase())
      );

      if (clsRes.data.success) {
        const clsData = clsRes.data.data || [];
        setClasses(clsData);
        setCached('classes', clsData);
        if (clsData.length > 0 && !isEditing) {
          const firstAvailable = clsData.find(
            (c) => !configuredSet.has((c.name || '').trim().toLowerCase())
          );
          setForm((prev) => ({
            ...prev,
            className: firstAvailable ? firstAvailable.name : '',
          }));
        }
      }

      if (isEditing) {
        const fsRes = await api.get(`/school-admin/fee-structures/${id}`);
        if (fsRes.data.success) {
          const item = fsRes.data.data;
          setForm({
            className: item.className || 'Class 1',
            billingCycle: item.billingCycle || 'MONTHLY',
            heads: normalizeFeeHeads(
              item.heads?.length > 0
                ? item.heads
                : [{ name: 'Tuition Fee', amount: '2000', frequency: 12 }]
            ),
          });
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load configuration data.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddHead = () => {
    setForm((prev) => ({
      ...prev,
      heads: [...prev.heads, { name: '', amount: '', frequency: 1, isAdmissionFee: false }],
    }));
  };

  const handleRemoveHead = (idx) => {
    if (idx === 0) return;
    setForm((prev) => ({
      ...prev,
      heads: prev.heads.filter((_, i) => i !== idx),
    }));
  };

  const handleHeadChange = (idx, field, val) => {
    if (idx === 0 && field === 'name') return;
    setForm((prev) => {
      const updated = prev.heads.map((h, i) => {
        if (i !== idx) return h;
        return {
          ...h,
          [field]: val,
          name: i === 0 ? 'Admission Fee' : field === 'name' ? val : h.name,
          isAdmissionFee: i === 0,
        };
      });
      return { ...prev, heads: updated };
    });
  };

  const calculatedTotal = form.heads.reduce((sum, h) => {
    const amt = parseFloat(h.amount) || 0;
    const freq = parseInt(h.frequency) || 1;
    return sum + amt * freq;
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isExpired) {
      setErrorMsg('Subscription Expired: School ERP is in Read-Only mode. Saving fee structures is locked until license renewal.');
      return;
    }
    if (!activeSession) {
      setErrorMsg('Please activate an Academic Session first in the Sessions module.');
      return;
    }
    if (!form.className.trim()) {
      setErrorMsg('Please select a class without an existing fee structure.');
      return;
    }

    const activeSessId = activeSession.id || activeSession._id;
    const duplicateForClass = existingStructures.find((st) => {
      if (isEditing && (st.id === id || st._id === id)) return false;
      const sessId = st.academicSession?._id || st.academicSession?.id || st.academicSession;
      const sameSess = !sessId || sessId === activeSessId;
      return sameSess && (st.className || '').trim().toLowerCase() === form.className.trim().toLowerCase();
    });
    if (duplicateForClass) {
      setErrorMsg(`Fee structure already exists for "${form.className.trim()}". Please edit the existing structure instead.`);
      return;
    }

    if (form.heads.length === 0) {
      setErrorMsg('Please add at least one fee breakdown head.');
      return;
    }

    setSubmitting(true);
    try {
      const sanitizedHeads = form.heads.map((h, idx) => ({
        name: idx === 0 ? 'Admission Fee' : String(h.name || '').trim(),
        amount: parseFloat(h.amount) || 0,
        frequency: parseInt(h.frequency, 10) || 1,
        isAdmissionFee: idx === 0,
      }));
      const payload = {
        ...form,
        heads: sanitizedHeads,
        academicSessionId: activeSessId,
        totalAnnualFee: calculatedTotal,
      };

      if (isEditing) {
        await api.put(`/school-admin/fee-structures/${id}`, payload);
      } else {
        await api.post('/school-admin/fee-structures', payload);
      }

      clearFastCache();
      goBack('/profile?tab=fee-setup', { replace: true });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save fee structure.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <InlineLoader label="Loading fee structure form..." />;
  }

  // Unique class names from classes list
  const uniqueClassNames = Array.from(new Set(classes.map((c) => c.name)));
  const activeSessId = activeSession?.id || activeSession?._id;
  const configuredClassNames = new Set(
    existingStructures
      .filter((st) => {
        if (isEditing && (st.id === id || st._id === id)) return false;
        const sessId = st.academicSession?._id || st.academicSession?.id || st.academicSession;
        return !activeSessId || !sessId || sessId === activeSessId;
      })
      .map((st) => (st.className || '').trim().toLowerCase())
  );
  const allClassesConfigured =
    !isEditing &&
    uniqueClassNames.length > 0 &&
    uniqueClassNames.every((name) => configuredClassNames.has((name || '').trim().toLowerCase()));

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => goBack('/profile?tab=fee-setup')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
          Session: {activeSession?.name || 'Active'}
        </span>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black tracking-tight">
            {isEditing ? 'Edit Class Fee' : 'Set Class Fee'}
          </h2>
          <p className="text-[10px] text-emerald-100/90 mt-0.5">
            Add tuition, admission, exam &amp; other fees for this class
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-200 flex-shrink-0">
          <CreditCard className="w-5 h-5" />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {/* Basic Configuration */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Class *
              </label>
              {uniqueClassNames.length > 0 ? (
                <select
                  disabled={isExpired || allClassesConfigured}
                  required
                  value={form.className}
                  onChange={(e) => setForm({ ...form, className: e.target.value })}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {allClassesConfigured && (
                    <option value="">All classes already configured</option>
                  )}
                  {uniqueClassNames.map((name) => {
                    const alreadyCreated = configuredClassNames.has((name || '').trim().toLowerCase());
                    return (
                      <option key={name} value={name} disabled={alreadyCreated}>
                        {alreadyCreated ? `${name} (Already Added)` : name}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  disabled={isExpired}
                  value={form.className}
                  onChange={(e) => setForm({ ...form, className: e.target.value })}
                  placeholder="e.g. Class 1"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                />
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Fee Collection Schedule *
              </label>
              <select
                disabled={isExpired}
                value={form.billingCycle}
                onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="MONTHLY">Monthly (12 Months)</option>
                <option value="QUARTERLY">Quarterly (4 Times / Yr)</option>
                <option value="HALF_YEARLY">Half-Yearly (2 Times / Yr)</option>
                <option value="ANNUALLY">Yearly (1 Time)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Fee Items */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800">Fee Items</span>
            {!isExpired && (
              <button
                type="button"
                onClick={handleAddHead}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 flex items-center gap-1 active:scale-95 transition-transform"
              >
                <Plus className="w-3 h-3" />
                <span>Add Fee</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            {form.heads.map((head, idx) => {
              const isFixedAdmission = idx === 0;
              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border ${
                    isFixedAdmission
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5">
                      <input
                        type="text"
                        required
                        readOnly={isFixedAdmission}
                        disabled={isExpired || isFixedAdmission}
                        placeholder="Fee Name (e.g. Tuition)"
                        value={isFixedAdmission ? 'Admission Fee' : head.name}
                        onChange={(e) => handleHeadChange(idx, 'name', e.target.value)}
                        title={
                          isFixedAdmission
                            ? 'Fixed Admission Fee item (name locked, auto-included)'
                            : undefined
                        }
                        className={`w-full px-2 py-1.5 rounded-lg text-xs border ${
                          isFixedAdmission
                            ? 'bg-white/90 border-emerald-200 font-extrabold text-emerald-950 cursor-not-allowed'
                            : 'bg-white border-slate-200 font-semibold disabled:bg-slate-100 disabled:text-slate-500'
                        }`}
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        required
                        min="0"
                        disabled={isExpired}
                        placeholder="Amount ₹"
                        value={head.amount}
                        onChange={(e) => handleHeadChange(idx, 'amount', e.target.value)}
                        className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </div>
                    <div className="col-span-3">
                      <select
                        disabled={isExpired}
                        value={head.frequency}
                        onChange={(e) => handleHeadChange(idx, 'frequency', e.target.value)}
                        className="w-full px-1.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] font-medium disabled:bg-slate-100 disabled:text-slate-500"
                      >
                        <option value="12">Monthly (12x)</option>
                        <option value="4">Quarterly (4x)</option>
                        <option value="2">Half-Yr (2x)</option>
                        <option value="1">One Time (1x)</option>
                      </select>
                    </div>
                    <div className="col-span-1 flex items-center justify-center">
                      {isFixedAdmission ? (
                        <span
                          title="Fixed Admission Fee (cannot be deleted)"
                          className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200"
                        >
                          <Lock className="w-3 h-3" />
                        </span>
                      ) : (
                        !isExpired && (
                          <button
                            type="button"
                            onClick={() => handleRemoveHead(idx)}
                            className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Total Calculation Strip */}
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between text-xs">
            <span className="font-extrabold text-emerald-900">Total Yearly Fee:</span>
            <span className="text-base font-black text-emerald-950 font-mono">
              ₹{calculatedTotal.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          {isExpired ? (
            <button
              type="button"
              disabled
              className="w-full py-3.5 bg-slate-200 text-slate-500 font-extrabold text-sm rounded-2xl flex items-center justify-center gap-2 cursor-not-allowed border border-slate-300"
            >
              <Lock className="w-4 h-4" />
              <span>Locked in Read-Only Mode</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || allClassesConfigured}
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <CreditCard className="w-5 h-5" />
              <span>
                {submitting
                  ? 'Saving Fee...'
                  : allClassesConfigured
                  ? 'All Classes Already Added'
                  : 'Save Fee Setup'}
              </span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default FeeStructureForm;

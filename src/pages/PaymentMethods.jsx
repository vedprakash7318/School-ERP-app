import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import UpiQrCode from '../components/UpiQrCode';
import {
  ArrowLeft,
  Plus,
  QrCode,
  Landmark,
  Banknote,
  Trash2,
  Power,
  Lock,
  CheckCircle2,
} from 'lucide-react';

const TYPE_OPTIONS = [
  { value: 'UPI', label: 'UPI / QR', icon: QrCode },
  { value: 'CASH', label: 'Cash', icon: Banknote },
  { value: 'BANK_TRANSFER', label: 'Bank Account', icon: Landmark },
];

const PaymentMethods = () => {
  const goBack = useSmartBack('/fees');
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const [methods, setMethods] = useState([]);
  const [schoolName, setSchoolName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyMethodId, setBusyMethodId] = useState(null);

  const [form, setForm] = useState({
    type: 'UPI',
    label: '',
    upiId: '',
    payeeName: '',
    bankName: '',
    accountHolder: '',
    accountNumber: '',
    ifscCode: '',
    instructions: '',
  });

  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    setLoading(true);
    try {
      const res = await api.get('/school-admin/payment-methods');
      if (res.data.success) {
        setMethods(res.data.data || []);
        setSchoolName(res.data.schoolName || '');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load payment methods');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (isExpired) {
      toast.lock('Subscription expired. Modifying payment methods is locked.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/school-admin/payment-methods', form);
      if (res.data.success) {
        setMethods(res.data.data || []);
        setForm({
          type: form.type,
          label: '',
          upiId: '',
          payeeName: '',
          bankName: '',
          accountHolder: '',
          accountNumber: '',
          ifscCode: '',
          instructions: '',
        });
        toast.success('Payment method saved!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save payment method');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (method) => {
    if (isExpired || busyMethodId) return;
    setBusyMethodId(method._id);
    try {
      const res = await api.put(`/school-admin/payment-methods/${method._id}`, {
        isActive: !method.isActive,
      });
      if (res.data.success) {
        setMethods(res.data.data || []);
      }
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setBusyMethodId(null);
    }
  };

  const handleDelete = async (methodId) => {
    if (isExpired || busyMethodId) return;
    if (!window.confirm('Remove this payment method?')) return;
    setBusyMethodId(methodId);
    try {
      const res = await api.delete(`/school-admin/payment-methods/${methodId}`);
      if (res.data.success) {
        setMethods(res.data.data || []);
        toast.success('Payment method removed');
      }
    } catch (err) {
      toast.error('Failed to delete payment method');
    } finally {
      setBusyMethodId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-28 max-w-full">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goBack('/fees')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
          Payment Setup
        </span>
      </div>

      <div>
        <h2 className="text-base font-extrabold text-slate-900">Payment Methods</h2>
        <p className="text-[11px] text-slate-500">
          Create UPI (auto-generates QR), Cash &amp; Bank methods for fee collection.
        </p>
      </div>

      {/* Add Payment Method Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3 text-xs"
      >
        <h3 className="font-extrabold text-slate-800 text-xs border-b border-slate-100 pb-2">
          Add New Payment Method
        </h3>

        <div className="grid grid-cols-3 gap-2">
          {TYPE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = form.type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, type: opt.value })}
                className={`py-2 px-1 rounded-xl border text-[10px] font-bold flex flex-col items-center gap-1 transition-all ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-700 mb-1">
            Display Label *
          </label>
          <input
            type="text"
            required
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            placeholder={
              form.type === 'UPI'
                ? 'e.g. School Main UPI'
                : form.type === 'CASH'
                ? 'e.g. School Cash Counter'
                : 'e.g. SBI School Account'
            }
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        {form.type === 'UPI' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                  UPI ID *
                </label>
                <input
                  type="text"
                  required
                  value={form.upiId}
                  onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                  placeholder="school@okicici"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                  Payee Name
                </label>
                <input
                  type="text"
                  value={form.payeeName}
                  onChange={(e) => setForm({ ...form, payeeName: e.target.value })}
                  placeholder={schoolName || 'School Name'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
            </div>

            {form.upiId.trim() && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 text-center space-y-1.5">
                <span className="text-[10px] font-bold text-emerald-800 block">
                  Live Auto-Generated UPI QR Preview
                </span>
                <UpiQrCode
                  upiId={form.upiId}
                  payeeName={form.payeeName || schoolName}
                  size={130}
                />
                <span className="text-[10px] font-mono text-emerald-700 block">
                  {form.upiId}
                </span>
              </div>
            )}
          </div>
        )}

        {form.type === 'BANK_TRANSFER' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Bank Name *
              </label>
              <input
                type="text"
                required
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                placeholder="e.g. State Bank of India"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Account Holder
              </label>
              <input
                type="text"
                value={form.accountHolder}
                onChange={(e) => setForm({ ...form, accountHolder: e.target.value })}
                placeholder={schoolName || 'School Trust'}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Account Number *
              </label>
              <input
                type="text"
                required
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                placeholder="e.g. 123456789012"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                IFSC Code *
              </label>
              <input
                type="text"
                required
                value={form.ifscCode}
                onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })}
                placeholder="e.g. SBIN0001234"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono uppercase text-slate-800"
              />
            </div>
          </div>
        )}

        {form.type === 'CASH' && (
          <div>
            <label className="block text-[10px] font-bold text-slate-700 mb-1">
              Cash Note / Counter Info (Optional)
            </label>
            <input
              type="text"
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              placeholder="e.g. Fee Counter #1 (Collector name recorded on receipt)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving || isExpired}
          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5"
        >
          {isExpired ? <Lock className="w-3.5 h-3.5" /> : <Plus className="w-4 h-4" />}
          <span>{saving ? 'Saving...' : 'Save Payment Method'}</span>
        </button>
      </form>

      {/* Configured Methods List */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider px-1">
          Configured Methods ({methods.length})
        </h3>

        {loading && methods.length === 0 ? (
          <InlineLoader label="Loading payment methods..." compact />
        ) : methods.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-400">
            No payment methods created yet. Add UPI, Cash, or Bank above.
          </div>
        ) : (
          methods.map((m) => (
            <div
              key={m._id}
              className={`bg-white rounded-2xl border p-3.5 space-y-2 shadow-xs ${
                m.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-900">{m.label}</span>
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {m.type === 'BANK_TRANSFER' ? 'BANK' : m.type}
                    </span>
                  </div>
                  {m.type === 'UPI' && (
                    <p className="text-[11px] font-mono text-slate-600 mt-0.5">
                      UPI: <strong>{m.upiId}</strong> ({m.payeeName || schoolName})
                    </p>
                  )}
                  {m.type === 'BANK_TRANSFER' && (
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {m.bankName} • A/c: <strong className="font-mono">{m.accountNumber}</strong> • IFSC:{' '}
                      <strong className="font-mono">{m.ifscCode}</strong>
                    </p>
                  )}
                  {(m.type === 'CHEQUE' || m.type === 'OTHER') && m.instructions && (
                    <p className="text-[11px] text-slate-600 mt-0.5">{m.instructions}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyMethodId === m._id || isExpired}
                    onClick={() => handleToggle(m)}
                    title={m.isActive ? 'Disable' : 'Enable'}
                    className={`p-1.5 rounded-lg border text-xs disabled:opacity-40 ${
                      m.isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyMethodId === m._id || isExpired}
                    onClick={() => handleDelete(m._id)}
                    title="Delete"
                    className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 disabled:opacity-40 text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {m.type === 'UPI' && m.upiId && m.isActive && (
                <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
                  <UpiQrCode upiId={m.upiId} payeeName={m.payeeName || schoolName} size={84} />
                  <div className="text-[10px] text-slate-500">
                    <span className="font-bold text-slate-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Auto-QR Ready
                    </span>
                    <span className="block mt-0.5">
                      Students/Parents can scan this QR directly during fee collection.
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PaymentMethods;

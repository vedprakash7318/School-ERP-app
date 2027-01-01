import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Lock,
  Eye,
  Pencil,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const formatFeeSchedule = (cycle) =>
  ({
    MONTHLY: 'Monthly',
    QUARTERLY: 'Quarterly',
    HALF_YEARLY: 'Half-Yearly',
    ANNUALLY: 'Yearly',
  }[cycle] || cycle || 'Monthly');

const FeeStructure = () => {
  const goBack = useSmartBack('/fees');
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const [structures, setStructures] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedStructure, setSelectedStructure] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const resStruct = await api.get('/school-admin/fee-structures');
      if (resStruct.data.success) {
        setStructures(resStruct.data.data);
        setActiveSession(resStruct.data.activeSession);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (deletingId) return;
    if (isExpired) {
      toast.lock('Subscription expired. Deleting fee structures is disabled.');
      return;
    }
    if (!window.confirm('Delete this fee structure?')) return;
    setDeletingId(id);
    try {
      const res = await api.delete(`/school-admin/fee-structures/${id}`);
      if (res.data.success) {
        if ((selectedStructure?.id || selectedStructure?._id) === id) {
          setSelectedStructure(null);
        }
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-28 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Class Fee Structures</h2>
          <p className="text-[11px] text-slate-500">
            Session: <span className="font-bold text-emerald-700">{activeSession?.name || 'None Active'}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => goBack('/fees')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          {isExpired ? (
            <button
              type="button"
              onClick={() =>
                toast.lock('Subscription expired. Creating new fee structures is disabled.')
              }
              title="Creating fee structures is disabled in Read-Only mode"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-400 font-extrabold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>New Structure</span>
            </button>
          ) : (
            <Link
              to="/fee-structure/new"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4" />
              <span>New Structure</span>
            </Link>
          )}
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {loading ? (
          <InlineLoader label="Loading fee structures..." compact />
        ) : structures.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
            <p>No fee structures defined yet.</p>
            {isExpired ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400">
                <Lock className="w-3.5 h-3.5" />
                Fee structure configuration locked in Read-Only mode
              </span>
            ) : (
              <Link
                to="/fee-structure/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Configure First Fee Structure</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Class</th>
                    <th className="py-2.5 px-3">Fee Cycle</th>
                    <th className="py-2.5 px-3 text-center">Fee Items</th>
                    <th className="py-2.5 px-3 text-right">Yearly Fee</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {structures.map((st) => (
                    <tr key={st.id || st._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3">
                        <span className="font-black text-slate-900 block">{st.className}</span>
                        <span className="text-[10px] text-slate-400">All sections</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {formatFeeSchedule(st.billingCycle)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-600">
                        {st.heads?.length || 0}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-800">
                        ₹{st.totalAnnualFee?.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedStructure(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] rounded-lg active:scale-95 transition-transform"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* View & Edit Fee Structure Modal */}
      {selectedStructure && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedStructure(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-900 to-teal-900 text-white flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black">{selectedStructure.className}</h3>
                  <span className="text-[10px] font-bold bg-white/15 text-emerald-100 px-2 py-0.5 rounded border border-white/20">
                    {formatFeeSchedule(selectedStructure.billingCycle)}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200 mt-0.5">
                  Applies automatically to all sections of {selectedStructure.className}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStructure(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Annual Total Strip */}
            <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900">Annual Total</span>
              <span className="text-lg font-black font-mono text-emerald-800">
                ₹{selectedStructure.totalAnnualFee?.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Fee Heads Breakdown */}
            <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
              {selectedStructure.heads?.map((h, i) => {
                const f = Number(h.frequency);
                const cycleLabel =
                  f === 12 ? 'Monthly' : f === 4 ? 'Quarterly' : f === 2 ? 'Half-Yearly' : 'Once / Annual';
                const cyclePer = f === 12 ? '/mo' : f === 4 ? '/qtr' : f === 2 ? '/term' : 'once';
                return (
                  <div
                    key={i}
                    className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                        {cycleLabel}
                      </span>
                      <span className="text-slate-800 font-bold">{h.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-slate-900 font-bold">
                        ₹{h.amount}{' '}
                        <span className="text-[10px] font-normal text-slate-500">{cyclePer}</span>
                      </span>
                      {f > 1 && (
                        <span className="text-[10px] font-mono text-emerald-700 block font-semibold">
                          (₹{(Number(h.amount) * f).toLocaleString('en-IN')}/yr)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer Actions */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              {isExpired ? (
                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  Read-Only mode
                </span>
              ) : (
                <button
                  type="button"
                  disabled={deletingId === (selectedStructure.id || selectedStructure._id)}
                  onClick={() => handleDelete(selectedStructure.id || selectedStructure._id)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50 rounded-xl border border-rose-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deletingId === (selectedStructure.id || selectedStructure._id) ? 'Deleting...' : 'Delete'}</span>
                </button>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setSelectedStructure(null)}
                  className="px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl"
                >
                  Close
                </button>
                {isExpired ? (
                  <button
                    type="button"
                    onClick={() =>
                      toast.lock('Subscription expired. Editing fee structures is disabled.')
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-200 text-slate-500 font-bold text-xs rounded-xl cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                ) : (
                  <Link
                    to={`/fee-structure/${selectedStructure.id || selectedStructure._id}/edit`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-sm"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeeStructure;

import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  CreditCard,
  Plus,
  Search,
  Printer,
  ChevronRight,
  Settings,
  Layers,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const Fees = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();
  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;
  const navigate = useNavigate();
  const [receipts, setReceipts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalRecords: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchReceipts(pagination.page, search);
      return;
    }
    const timer = setTimeout(() => {
      fetchReceipts(pagination.page, search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, pagination.page]);

  const fetchReceipts = async (page = 1, searchQuery = '') => {
    setLoading(true);
    try {
      const res = await api.get('/school-admin/fees/receipts', {
        params: { page, limit: 10, search: searchQuery },
      });
      if (res.data.success) {
        setReceipts(res.data.data);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-36 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Fee Accounting</h2>
          <p className="text-[11px] text-slate-500">
            {loading && receipts.length === 0 ? (
              <span className="inline-block w-24 h-3 bg-slate-200 rounded animate-pulse align-middle" />
            ) : (
              `Collect fees, ledger tracking & receipts • ${pagination.totalRecords} Issued`
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/fees/payment-methods"
            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl border border-indigo-200 transition-colors flex items-center gap-1"
          >
            <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
            <span>Pay Setup</span>
          </Link>
          <Link
            to="/fee-structure"
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center gap-1"
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
            <span>Fee Setup</span>
          </Link>
          {isExpired ? (
            <button
              type="button"
              onClick={() =>
                toast.lock('Subscription expired. Fee collection is locked until license renewal.')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed"
              title="Read-Only Mode: Fee collection disabled"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Collect Fee</span>
            </button>
          ) : (
            <Link
              to="/fees/collect"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4" />
              <span>Collect Fee</span>
            </Link>
          )}
        </div>
      </div>

      {/* Prominent Fee Setup & Structure Quick Access Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <span className="text-[9px] font-black uppercase tracking-wider text-emerald-300 bg-white/10 px-2 py-0.5 rounded-md inline-block">
            Class Fee Setup
          </span>
          <h3 className="text-xs font-black text-white mt-1">Configure Class Fee Policy</h3>
          <p className="text-[10px] text-emerald-100/90 truncate">
            Tuition, admission, exam fees & installment cycles per grade
          </p>
        </div>
        <Link
          to="/fee-structure"
          className="px-3 py-2 bg-white text-emerald-900 font-extrabold text-xs rounded-xl shadow-xs active:scale-95 transition-transform flex-shrink-0 flex items-center gap-1"
        >
          <span>Fee Setup</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search receipt #, student name, admission #..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
        />
      </div>

      {/* Receipts List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between animate-pulse"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-4 bg-slate-200 rounded font-mono" />
                    <div className="w-14 h-4 bg-slate-200 rounded" />
                  </div>
                  <div className="w-36 h-3 bg-slate-200 rounded" />
                  <div className="w-28 h-2.5 bg-slate-200 rounded" />
                </div>
                <div className="space-y-1.5 flex flex-col items-end">
                  <div className="w-16 h-5 bg-slate-200 rounded" />
                  <div className="w-14 h-3 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : receipts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs space-y-2">
            <p>No fee receipts logged yet.</p>
            <Link
              to="/fees/collect"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Collect First Fee</span>
            </Link>
          </div>
        ) : (
          receipts.map((r) => (
            <Link
              key={r.id}
              to={`/fees/receipt/${r.id}`}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 flex flex-col gap-2 hover:border-emerald-300 transition-colors cursor-pointer active:scale-98 block"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {r.receiptNo}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                    {r.student?.firstName} {r.student?.lastName}
                  </h3>
                  <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                    <span>Adm: {r.student?.admissionNo}</span>
                    <span>•</span>
                    <span>
                      {r.student?.classRoom?.name}-{r.student?.classRoom?.section}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-base font-black text-slate-900 block">₹{r.amountPaid}</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.2 rounded">
                    {r.paymentMode}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>{new Date(r.paymentDate).toLocaleDateString()}</span>
                <span className="text-emerald-700 font-extrabold text-xs flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 shadow-2xs">
                  <Printer className="w-3.5 h-3.5" />
                  <span>View Receipt</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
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

export default Fees;

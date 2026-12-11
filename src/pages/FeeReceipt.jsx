import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  ArrowLeft,
  Printer,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Plus,
  School,
  Share2,
} from 'lucide-react';

const FeeReceipt = () => {
  const { id } = useParams();
  const goBack = useSmartBack('/fees');

  const [receipt, setReceipt] = useState(null);
  const [logoError, setLogoError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReceipt();
  }, [id]);

  const fetchReceipt = async () => {
    try {
      const res = await api.get(`/school-admin/fees/receipts/${id}`);
      if (res.data.success) {
        setReceipt(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load receipt.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <InlineLoader label="Loading fee receipt..." />;
  }

  if (error || !receipt) {
    return (
      <div className="p-4 space-y-4 max-w-full">
        <button
          type="button"
          onClick={() => goBack('/fees')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error || 'Receipt not found.'}</span>
        </div>
      </div>
    );
  }

  const student = receipt.student;
  const school = receipt.school;
  const resolvedLogo = resolveAssetUrl(school?.logo);

  return (
    <div className="px-3.5 pt-2 pb-28 space-y-3.5 max-w-full">
      {/* Top Header Navigation (Hidden on print) */}
      <div className="flex items-center justify-between pt-1 print:hidden">
        <button
          type="button"
          onClick={() => goBack('/fees')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <button
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs active:scale-95 transition-transform"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / PDF</span>
        </button>
      </div>

      {/* Main Printable Receipt Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-4 text-slate-900 print:shadow-none print:border-none print:p-0">
        {/* School Letterhead Header */}
        <div className="text-center pb-3 border-b-2 border-emerald-600 space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white mx-auto flex items-center justify-center font-black mb-1 overflow-hidden border border-slate-200">
            {resolvedLogo && !logoError ? (
              <img
                src={resolvedLogo}
                alt={school?.name || 'School Logo'}
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain bg-white p-1"
              />
            ) : (
              <School className="w-5 h-5" />
            )}
          </div>
          <h1 className="text-base font-black uppercase tracking-tight text-slate-900">
            {school?.name || 'School ERP'}
          </h1>
          <p className="text-[10px] text-slate-500 font-medium">
            Affiliation / Code: <strong className="font-mono text-slate-700">{school?.code || 'DPS'}</strong>
            {school?.city ? ` • ${school.city}` : ''}
          </p>
          <div className="inline-block px-3 py-0.5 bg-emerald-50 text-emerald-800 font-black text-[10px] uppercase tracking-widest rounded-full border border-emerald-200 mt-1">
            Official Fee Payment Receipt
          </div>
        </div>

        {/* Receipt Meta & Date */}
        <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
          <div>
            <span className="text-[10px] text-slate-400 block font-medium">Receipt Number</span>
            <span className="font-mono font-black text-slate-900">{receipt.receiptNo || receipt.receiptNumber}</span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-medium">Payment Date</span>
            <span className="font-bold text-slate-900">
              {new Date(receipt.createdAt || receipt.paymentDate).toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
        </div>

        {/* Student Information Details */}
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500 text-[11px]">Student Name:</span>
            <strong className="text-slate-900 font-extrabold">
              {student ? `${student.firstName} ${student.lastName}` : 'N/A'}
            </strong>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500 text-[11px]">Class &amp; Section (At Payment):</span>
            <span className="font-bold text-slate-800">
              {receipt.paymentClassName ||
                (receipt.classRoom ? `${receipt.classRoom.name} - ${receipt.classRoom.section}` : null) ||
                (student?.classRoom ? `${student.classRoom.name} - ${student.classRoom.section}` : 'N/A')}
            </span>
          </div>
          {(receipt.wasPromotedAfterPayment || student?.isPromoted) && (
            <div className="flex justify-between py-1 border-b border-slate-100 gap-2">
              <span className="text-slate-500 text-[11px]">Promotion Status:</span>
              <span className="font-bold text-indigo-700 text-right">
                Old / Promoted Student
                {student?.promotedFromClass ? ` (From ${student.promotedFromClass})` : ''}
                {receipt.currentClassName ? ` → Now ${receipt.currentClassName}` : ''}
              </span>
            </div>
          )}
          {receipt.previousClassFeeSummary && (
            <div className="flex justify-between py-1 border-b border-slate-100 gap-2">
              <span className="text-slate-500 text-[11px]">
                {receipt.previousClassFeeSummary.className || student?.promotedFromClass || 'Previous Class'} Fee Status:
              </span>
              <span
                className={`font-extrabold ${
                  receipt.previousClassFeeSummary.isCleared ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {receipt.previousClassFeeSummary.isCleared
                  ? `No Due (₹${(receipt.previousClassFeeSummary.totalPaid || 0).toLocaleString('en-IN')} Paid)`
                  : `₹${(receipt.previousClassFeeSummary.pendingDue || 0).toLocaleString('en-IN')} Pending`}
              </span>
            </div>
          )}
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500 text-[11px]">Roll No / Admission No:</span>
            <span className="font-mono font-bold text-slate-800">
              Roll #{student?.rollNo || 'N/A'} • Adm: {student?.admissionNo || 'N/A'}
            </span>
          </div>
          {student?.parentName && (
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500 text-[11px]">Father / Guardian:</span>
              <span className="font-bold text-slate-800">{student.parentName}</span>
            </div>
          )}
        </div>

        {/* Payment Summary Box */}
        <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 text-center space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
            Amount Received
          </span>
          <div className="text-2xl font-black text-emerald-950 font-mono">
            ₹{receipt.amountPaid?.toLocaleString('en-IN')}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-emerald-800 pt-1">
            <span className="font-bold">
              Mode: {receipt.paymentMode === 'BANK_TRANSFER' ? 'BANK' : receipt.paymentMode}
              {receipt.paymentMethodLabel ? ` (${receipt.paymentMethodLabel})` : ''}
            </span>
            {receipt.transactionRef && (
              <>
                <span>•</span>
                <span className="font-mono">Ref: {receipt.transactionRef}</span>
              </>
            )}
            {receipt.collectedByName && (
              <>
                <span>•</span>
                <span className="font-bold">Collected By: {receipt.collectedByName}</span>
              </>
            )}
          </div>
        </div>

        {receipt.remarks && (
          <p className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <strong className="text-slate-700">Remarks:</strong> {receipt.remarks}
          </p>
        )}

        {/* Signature & Seal Footer */}
        <div className="pt-8 flex justify-between items-end text-[10px] text-slate-500">
          <div>
            <p>Computer-generated receipt.</p>
            <p>Valid without physical signature.</p>
          </div>
          <div className="text-center">
            <div className="w-24 border-b border-slate-400 mb-1"></div>
            <span className="font-bold text-slate-700">Authorized Signatory</span>
          </div>
        </div>
      </div>

      {/* Action Buttons (Hidden on Print) */}
      <div className="space-y-2 pt-2 print:hidden">
        <Link
          to="/fees/collect"
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 active:scale-98 transition-transform"
        >
          <Plus className="w-4 h-4" />
          <span>Collect Another Fee</span>
        </Link>
        <Link
          to="/fees"
          className="w-full py-2.5 text-center text-xs font-bold text-slate-500 hover:text-slate-800 block"
        >
          ← Return to Fee Accounting
        </Link>
      </div>
    </div>
  );
};

export default FeeReceipt;

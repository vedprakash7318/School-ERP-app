import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { School, ShieldCheck, AlertCircle, Headphones } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';

const AppHeader = ({ title, showSchoolName = true }) => {
  const { user, isExpired: authExpired } = useAuth();
  const school = user?.school;
  const [logoError, setLogoError] = useState(false);
  const resolvedLogo = resolveAssetUrl(school?.logo);

  useEffect(() => {
    setLogoError(false);
  }, [resolvedLogo]);

  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-3.5 py-2.5 flex items-center justify-between shadow-xs w-full min-w-0 max-w-full flex-shrink-0">
      <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-xs flex-shrink-0 overflow-hidden">
          {resolvedLogo && !logoError ? (
            <img
              src={resolvedLogo}
              alt={school?.name || 'School Logo'}
              onError={() => setLogoError(true)}
              className="w-full h-full object-contain bg-white p-0.5"
            />
          ) : (
            <School className="w-4 h-4" />
          )}
        </div>
        <div className="leading-tight min-w-0 flex-1">
          <h1 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
            {title || school?.name || 'School ERP'}
          </h1>
          {showSchoolName && (
            <div className="flex items-center gap-1.5 mt-0.5 truncate">
              <span className="text-[10px] font-bold text-emerald-600 font-mono">
                {school?.code || 'DPS'}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0">
        <Link
          to="/support"
          title="Help & Support Desk"
          className="inline-flex items-center gap-1 text-[10px] font-extrabold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-full shadow-2xs active:scale-95 transition-all"
        >
          <Headphones className="w-3 h-3" />
          <span>Support</span>
        </Link>

        {['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role) && (
          isExpired ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full shadow-2xs">
              <AlertCircle className="w-3 h-3" />
              Expired
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shadow-2xs">
              <ShieldCheck className="w-3 h-3" />
              Active
            </span>
          )
        )}
      </div>
    </header>
  );
};

export default AppHeader;

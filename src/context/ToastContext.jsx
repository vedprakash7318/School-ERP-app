import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { Lock, AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const dismissToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', title = '') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newToast = { id, message, type, title };
      setToasts((prev) => [...prev.slice(-2), newToast]);

      timersRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, 3600);
      return id;
    },
    [dismissToast]
  );

  const toast = {
    success: (msg, title = 'Success') => showToast(msg, 'success', title),
    error: (msg, title = 'Error') => showToast(msg, 'error', title),
    warning: (msg, title = 'Notice') => showToast(msg, 'warning', title),
    lock: (msg, title = 'Read-Only Mode') => showToast(msg, 'lock', title),
    info: (msg, title = 'Info') => showToast(msg, 'info', title),
  };

  const getStyle = (type) => {
    switch (type) {
      case 'success':
        return {
          container: 'bg-slate-900/95 border-emerald-500/40 text-white',
          iconWrap: 'bg-emerald-500/20 text-emerald-400',
          title: 'text-emerald-300',
          Icon: CheckCircle2,
        };
      case 'error':
        return {
          container: 'bg-slate-900/95 border-rose-500/40 text-white',
          iconWrap: 'bg-rose-500/20 text-rose-400',
          title: 'text-rose-300',
          Icon: AlertCircle,
        };
      case 'lock':
      case 'warning':
        return {
          container: 'bg-slate-900/95 border-amber-500/40 text-white',
          iconWrap: 'bg-amber-500/20 text-amber-400',
          title: 'text-amber-300',
          Icon: type === 'lock' ? Lock : AlertCircle,
        };
      default:
        return {
          container: 'bg-slate-900/95 border-slate-700 text-white',
          iconWrap: 'bg-slate-700/60 text-slate-300',
          title: 'text-slate-300',
          Icon: Info,
        };
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, dismissToast, toast }}>
      {children}
      {/* Phone-Friendly Floating Toast Container */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-1.5rem)] max-w-[390px] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => {
          const { container, iconWrap, title, Icon } = getStyle(t.type);
          return (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={`pointer-events-auto flex items-start gap-2.5 p-3 rounded-2xl border backdrop-blur-md shadow-2xl shadow-slate-950/35 animate-in fade-in slide-in-from-top-3 duration-200 cursor-pointer ${container}`}
            >
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${iconWrap}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                {t.title && (
                  <p className={`text-[11px] font-black uppercase tracking-wider leading-none mb-1 ${title}`}>
                    {t.title}
                  </p>
                )}
                <p className="text-xs font-medium text-slate-100 leading-snug break-words">
                  {t.message}
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  dismissToast(t.id);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg flex-shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);

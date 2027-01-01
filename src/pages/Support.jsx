import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';
import {
  ArrowLeft,
  Headphones,
  Phone,
  Mail,
  Clock,
  Plus,
  Send,
  CheckCircle2,
  MessageSquare,
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';

const STATUS_BADGE = {
  OPEN: 'bg-sky-50 text-sky-700 border-sky-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-800 border-amber-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const PRIORITY_BADGE = {
  LOW: 'bg-slate-100 text-slate-600 border-slate-200',
  MEDIUM: 'bg-blue-50 text-blue-700 border-blue-200',
  HIGH: 'bg-amber-50 text-amber-800 border-amber-200',
  URGENT: 'bg-rose-50 text-rose-700 border-rose-200',
};

const Support = () => {
  const goBack = useSmartBack('/');
  const { user } = useAuth();
  const { toast } = useToast();

  const [contact, setContact] = useState({
    supportPhone: '',
    supportEmail: '',
    supportHours: 'Mon–Sat, 9:00 AM – 7:00 PM',
    supportNote: '',
  });
  const [tickets, setTickets] = useState([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    type: 'TICKET',
    category: 'GENERAL',
    priority: 'MEDIUM',
    subject: '',
    description: '',
  });

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [busyTicketId, setBusyTicketId] = useState(null);

  const loadSupportData = useCallback(async () => {
    setLoading(true);
    try {
      const [contactRes, ticketsRes] = await Promise.all([
        api.get('/school-admin/support/contact').catch(() => ({ data: { success: false } })),
        api.get('/school-admin/support/tickets', { params: { status: 'ALL' } }),
      ]);
      if (contactRes.data?.success && contactRes.data.data) {
        setContact(contactRes.data.data);
      }
      if (ticketsRes.data?.success) {
        setTickets(ticketsRes.data.data || []);
        if (ticketsRes.data.summary) setSummary(ticketsRes.data.summary);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load support desk');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSupportData();
  }, [loadSupportData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) {
      toast.error('Please enter both subject and details.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/school-admin/support/tickets', form);
      if (res.data.success) {
        toast.success(res.data.message);
        setForm({
          type: 'TICKET',
          category: 'GENERAL',
          priority: 'MEDIUM',
          subject: '',
          description: '',
        });
        setShowForm(false);
        await loadSupportData();
        if (res.data.data?.id || res.data.data?._id) {
          setExpandedId(res.data.data.id || res.data.data._id);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (ticketId) => {
    const msg = (replyDrafts[ticketId] || '').trim();
    if (!msg) {
      toast.error('Please write a message first.');
      return;
    }
    setBusyTicketId(ticketId);
    try {
      const res = await api.post(`/school-admin/support/tickets/${ticketId}/reply`, {
        message: msg,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
        await loadSupportData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setBusyTicketId(null);
    }
  };

  const handleStatusChange = async (ticketId, newStatus) => {
    setBusyTicketId(ticketId);
    try {
      const res = await api.patch(`/school-admin/support/tickets/${ticketId}/status`, {
        status: newStatus,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        await loadSupportData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setBusyTicketId(null);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        t.ticketNo?.toLowerCase().includes(q) ||
        t.subject?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.createdByName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const roleLabel = (role) =>
    ({
      SUPER_ADMIN: 'Super Admin Support',
      SCHOOL_ADMIN: 'Owner',
      PRINCIPAL: 'Principal',
      TEACHER: 'Teacher',
      STAFF: 'Staff',
    }[role] || role || 'User');

  return (
    <div className="p-4 space-y-3.5 pb-32 max-w-full">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goBack('/')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-xl border border-indigo-200">
          Help &amp; Support
        </span>
      </div>

      {/* Super Admin Helpline Contact Hero */}
      <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-emerald-950 text-white rounded-3xl p-4 shadow-md space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-white/10 px-2 py-0.5 rounded-md inline-block">
              24x7 Support Desk
            </span>
            <h2 className="text-base font-black mt-1 leading-tight">
              Need Help or Have a Question?
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Raise a ticket, ask a question, or contact our official helpline directly.
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-300 flex-shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
        </div>

        {/* Contact Details (Live from Super Admin Panel) */}
        <div className="bg-black/25 rounded-2xl p-3 border border-white/10 space-y-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center flex-shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] font-bold uppercase text-slate-400 block">
                  Support Phone
                </span>
                {contact.supportPhone ? (
                  <a
                    href={`tel:${contact.supportPhone}`}
                    className="font-mono font-extrabold text-white hover:underline block truncate"
                  >
                    {contact.supportPhone}
                  </a>
                ) : (
                  <span className="text-[11px] text-slate-400">Not set by Super Admin</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center flex-shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] font-bold uppercase text-slate-400 block">
                  Support Email
                </span>
                {contact.supportEmail ? (
                  <a
                    href={`mailto:${contact.supportEmail}`}
                    className="font-mono font-bold text-emerald-200 hover:underline block truncate text-[11px]"
                  >
                    {contact.supportEmail}
                  </a>
                ) : (
                  <span className="text-[11px] text-slate-400">Not set by Super Admin</span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[10px] text-slate-300 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-emerald-300" />
              {contact.supportHours || 'Mon–Sat, 9:00 AM – 7:00 PM'}
            </span>
            {contact.supportNote && <span className="text-emerald-200">{contact.supportNote}</span>}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-2xl shadow-md flex items-center justify-center gap-1.5 active:scale-98 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Hide Form' : 'Raise Support Ticket / Ask Question'}</span>
        </button>
      </div>

      {/* Create Ticket / Ask Question Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-3xl border border-indigo-200 p-4 shadow-sm space-y-3 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="font-black text-slate-900">New Ticket or Question</h3>
            <span className="text-[10px] font-bold text-slate-500">
              Posting as {user?.name} ({roleLabel(user?.role)})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'TICKET' })}
              className={`py-2 px-3 rounded-xl border font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                form.type === 'TICKET'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Support Ticket</span>
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'QUESTION' })}
              className={`py-2 px-3 rounded-xl border font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                form.type === 'QUESTION'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Ask Question</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
              >
                <option value="GENERAL">General Help</option>
                <option value="FEES">Fees &amp; Receipts</option>
                <option value="STUDENTS">Students &amp; Admission</option>
                <option value="ATTENDANCE">Attendance &amp; GPS</option>
                <option value="SUBSCRIPTION">Subscription &amp; Plan</option>
                <option value="TECHNICAL">Technical Issue</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">
              Subject / Title *
            </label>
            <input
              type="text"
              required
              placeholder={
                form.type === 'QUESTION'
                  ? 'e.g. How to set fee installment for new admission?'
                  : 'e.g. Need help with license renewal or receipt issue'
              }
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">
              {form.type === 'QUESTION' ? 'Your Question *' : 'Describe Your Issue *'}
            </label>
            <textarea
              rows={3}
              required
              placeholder="Write full details so Super Admin support can resolve this quickly..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {submitting
                ? 'Submitting...'
                : form.type === 'QUESTION'
                ? 'Submit Question'
                : 'Submit Support Ticket'}
            </span>
          </button>
        </form>
      )}

      {/* Summary & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-black text-slate-900">
            {['SCHOOL_ADMIN', 'PRINCIPAL'].includes(user?.role)
              ? `School Tickets & Questions (${summary.total || 0})`
              : `My Tickets & Questions (${summary.total || 0})`}
          </span>
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200">
              {summary.open || 0} Open
            </span>
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {summary.resolved || 0} Solved
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1 bg-slate-100 p-1 rounded-xl">
          {[
            { key: 'ALL', label: 'All' },
            { key: 'OPEN', label: 'Open' },
            { key: 'IN_PROGRESS', label: 'Active' },
            { key: 'RESOLVED', label: 'Solved' },
            { key: 'CLOSED', label: 'Closed' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`py-1.5 rounded-lg text-[10px] font-extrabold transition-all ${
                statusFilter === tab.key
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search ticket #, subject or details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>
      </div>

      {/* Tickets List */}
      <div className="space-y-2.5">
        {loading ? (
          <InlineLoader label="Loading support tickets..." compact />
        ) : filteredTickets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <Headphones className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No Tickets Found</p>
            <p className="text-[11px] text-slate-400">
              Tap "Raise Support Ticket / Ask Question" above whenever you need help.
            </p>
          </div>
        ) : (
          filteredTickets.map((t) => {
            const tid = t.id || t._id;
            const isOpen = expandedId === tid;
            const isBusy = busyTicketId === tid;
            return (
              <div
                key={tid}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : tid)}
                  className="w-full p-3.5 text-left space-y-1.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-mono font-black text-slate-500">
                        {t.ticketNo}
                      </span>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          t.type === 'QUESTION'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        }`}
                      >
                        {t.type}
                      </span>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          PRIORITY_BADGE[t.priority] || PRIORITY_BADGE.MEDIUM
                        }`}
                      >
                        {t.priority}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          STATUS_BADGE[t.status] || STATUS_BADGE.OPEN
                        }`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  <h4 className="text-xs font-extrabold text-slate-900">{t.subject}</h4>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>
                      By <strong>{t.createdByName}</strong> ({roleLabel(t.createdByRole)}) • {t.category}
                    </span>
                    <span className="font-mono">
                      {(t.messages || []).length} {(t.messages || []).length === 1 ? 'reply' : 'replies'}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 space-y-3 text-xs bg-slate-50/60">
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-[11px] text-slate-700 whitespace-pre-wrap">
                      {t.description}
                    </div>

                    {t.status === 'RESOLVED' && t.resolutionNote && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-[11px] space-y-0.5">
                        <div className="font-black flex items-center gap-1 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Solved by {t.resolvedByName || 'Support Team'}</span>
                        </div>
                        <p>{t.resolutionNote}</p>
                      </div>
                    )}

                    {/* Threaded Messages */}
                    {t.messages && t.messages.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-black uppercase text-slate-500 block">
                          Conversation Thread
                        </span>
                        {t.messages.map((m, i) => {
                          const isSupport = m.senderRole === 'SUPER_ADMIN';
                          return (
                            <div
                              key={i}
                              className={`p-2.5 rounded-xl border text-[11px] space-y-0.5 ${
                                isSupport
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-950'
                                  : 'bg-white border-slate-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px]">
                                <strong className={isSupport ? 'text-indigo-800' : 'text-slate-700'}>
                                  {m.senderName} ({roleLabel(m.senderRole)})
                                </strong>
                                <span className="font-mono text-slate-400">
                                  {new Date(m.createdAt).toLocaleString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap">{m.message}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Follow-up Reply & Status Controls */}
                    <div className="space-y-2 pt-1">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          disabled={isBusy}
                          placeholder="Write a follow-up reply..."
                          value={replyDrafts[tid] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [tid]: e.target.value }))
                          }
                          className="flex-1 px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSendReply(tid)}
                          className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl flex items-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isBusy ? '...' : 'Reply'}</span>
                        </button>
                      </div>

                      {t.status !== 'RESOLVED' && t.status !== 'CLOSED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(tid, 'RESOLVED')}
                          className="w-full py-1.5 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl text-[11px] flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark as Solved / Resolved</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Support;

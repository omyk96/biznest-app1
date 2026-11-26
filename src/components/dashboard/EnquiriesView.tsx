import { useMemo, useState } from 'react';
import { MessageCircle, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { Business, Enquiry, EnquiryStatus } from '../../types/biznest.ts';
import { buildWhatsAppLink } from '../../utils/whatsapp.ts';

const STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'Converted', 'Closed'];

const STATUS_TEXT_COLOR: Record<EnquiryStatus, string> = {
  New: 'text-[#1D4ED8]',
  Contacted: 'text-[#B45309]',
  Converted: 'text-[#15803D]',
  Closed: 'text-slate-500',
};

export function EnquiriesView({
  business,
  enquiries,
  onChanged,
  onGoToWebsite,
}: {
  business: Business | null;
  enquiries: Enquiry[];
  onChanged: () => Promise<void>;
  onGoToWebsite: () => void;
}) {
  const { authFetch } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'All' | EnquiryStatus>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return enquiries.filter((e) => {
      const statusOk = statusFilter === 'All' || e.status === statusFilter;
      const q = search.trim().toLowerCase();
      const qOk =
        !q ||
        e.customerName.toLowerCase().includes(q) ||
        e.customerPhone.toLowerCase().includes(q) ||
        e.message.toLowerCase().includes(q) ||
        e.productName.toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [enquiries, statusFilter, search]);

  const handleStatusChange = async (id: number, status: EnquiryStatus) => {
    try {
      await authFetch(`/api/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onChanged();
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await authFetch(`/api/enquiries/${id}`, { method: 'DELETE' });
      await onChanged();
    } catch {
      // ignore
    }
  };

  if (!business) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Set up your business website first</h1>
        <p className="text-sm text-slate-600">
          Once your public page is saved, customer enquiries submitted on your storefront will
          appear here.
        </p>
        <button
          onClick={onGoToWebsite}
          className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          Go to My Business Website
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Customer Enquiries</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enquiries submitted from your public BizNest storefront. Update follow-up status or reply
          on WhatsApp.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(['All', ...STATUSES] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enquiries..."
            className="w-full pl-9 pr-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900">
            {enquiries.length === 0 ? 'No customer enquiries yet' : 'No matching enquiries'}
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {enquiries.length === 0
              ? `Share your public link (/b/${business.slug}) or shop QR code. Any enquiries submitted by visitors will show up here.`
              : 'Try changing your status filter or search query.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {filtered.map((enq) => {
            const replyWa = buildWhatsAppLink(
              enq.customerPhone,
              `Hello ${enq.customerName}, thank you for enquiring with ${business.name}${
                enq.productName ? ` regarding ${enq.productName}` : ''
              }. How can we help you?`
            );

            return (
              <div
                key={enq.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className={`font-bold ${STATUS_TEXT_COLOR[enq.status] || 'text-slate-700'}`}>
                      {enq.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {new Date(enq.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    {enq.productName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700 font-medium">{enq.productName}</span>
                      </>
                    )}
                    {enq.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 font-semibold">Demo Entry</span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-3">
                    <h3 className="text-base font-bold text-slate-900">{enq.customerName}</h3>
                    <span className="text-sm font-mono-tabular text-slate-600">
                      {enq.customerPhone}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{enq.message}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    value={enq.status}
                    onChange={(e) => handleStatusChange(enq.id, e.target.value as EnquiryStatus)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                    aria-label="Update enquiry status"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  {replyWa && (
                    <a
                      href={replyWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Reply on WhatsApp
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(enq.id)}
                    className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                    title="Delete enquiry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

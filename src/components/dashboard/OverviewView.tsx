import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Inbox,
  Plus,
  QrCode,
  ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../../lib/i18n.ts';
import { useRouter } from '../../lib/router.tsx';
import { DashboardData } from '../../types/biznest.ts';

export function OverviewView({
  data,
  onNavigateTab,
}: {
  data: DashboardData;
  onNavigateTab: (tab: string) => void;
}) {
  const { navigate } = useRouter();
  const [copied, setCopied] = useState(false);

  const { business, products, quotations, enquiries, stats } = data;
  const publicPath = business ? `/b/${business.slug}` : '';
  const publicFullUrl = business ? `${window.location.origin}${publicPath}` : '';

  const handleCopy = () => {
    if (!publicFullUrl) return;
    navigator.clipboard.writeText(publicFullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const checklist = [
    { label: 'Add business name & category', done: Boolean(business?.name && business?.category), tab: 'website' },
    { label: 'Write a short business description', done: Boolean(business?.description && business.description.length >= 15), tab: 'website' },
    { label: 'Add phone & WhatsApp number', done: Boolean(business?.whatsapp && business?.phone), tab: 'website' },
    { label: 'Add address & opening hours', done: Boolean(business?.address && business?.openingHours), tab: 'website' },
    { label: 'Add at least 1 product or service', done: products.length > 0, tab: 'products' },
  ];

  // Combine enquiries and quotations into recent activity
  const recentActivity = [
    ...enquiries.slice(0, 4).map((e) => ({
      id: `enq-${e.id}`,
      type: 'Enquiry' as const,
      title: `${e.customerName} (${e.status})`,
      detail: e.productName ? `Enquired about ${e.productName}` : e.message,
      date: new Date(e.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      }),
      timestamp: new Date(e.createdAt).getTime(),
      tab: 'enquiries',
    })),
    ...quotations.slice(0, 4).map((q) => ({
      id: `qt-${q.id}`,
      type: 'Quotation' as const,
      title: `${q.quotationNumber} · ${q.customerName}`,
      detail: `Total ${formatINR(q.totalAmount)}`,
      date: q.quotationDate,
      timestamp: q.createdAt ? new Date(q.createdAt).getTime() : Date.now(),
      tab: 'quotations',
    })),
  ]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome back, {data.user.name || 'Business Owner'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {business
              ? `Managing ${business.name} · ${business.isPublished ? 'Public page is live' : 'Public page is hidden (Draft)'}`
              : 'Set up your business profile to launch your mini-website and QR codes.'}
          </p>
        </div>

        {business && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? 'Link Copied' : 'Copy Public Link'}
            </button>
            <button
              onClick={() => navigate(publicPath)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              View Live Page
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Profile Completion</span>
            <Globe className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {stats.completionPercent}%
          </p>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all"
              style={{ width: `${stats.completionPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Products & Services</span>
            <ShoppingBag className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{stats.productsCount}</p>
          <p className="text-xs text-slate-500">
            {products.filter((p) => p.isAvailable).length} currently available
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Quotations Created</span>
            <FileText className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{stats.quotationsCount}</p>
          <p className="text-xs text-slate-500">Ready for PDF export</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Website Status</span>
            <Inbox className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-lg font-bold text-slate-900">
            {!business ? 'Not Configured' : business.isPublished ? 'Published Live' : 'Offline Draft'}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {stats.newEnquiriesCount} new enquiries waiting
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-slate-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => onNavigateTab('website')}
            className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Globe className="w-4 h-4 text-[#1D4ED8]" />
              <span className="text-sm font-semibold text-slate-800">Edit Website</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => onNavigateTab('products')}
            className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Plus className="w-4 h-4 text-[#1D4ED8]" />
              <span className="text-sm font-semibold text-slate-800">Add Product</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => onNavigateTab('qr')}
            className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <QrCode className="w-4 h-4 text-[#1D4ED8]" />
              <span className="text-sm font-semibold text-slate-800">Generate QR Code</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => onNavigateTab('quotations')}
            className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-4 h-4 text-[#1D4ED8]" />
              <span className="text-sm font-semibold text-slate-800">New Quotation</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Checklist + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Launch Checklist</h2>
            <span className="text-xs font-mono-tabular text-slate-500">
              {checklist.filter((c) => c.done).length}/{checklist.length} completed
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {checklist.map((item) => (
              <button
                key={item.label}
                onClick={() => onNavigateTab(item.tab)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 px-1 rounded transition-colors"
              >
                <div className="flex items-center gap-3">
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                  )}
                  <span
                    className={`text-sm ${
                      item.done ? 'text-slate-500 line-through' : 'text-slate-800 font-medium'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
            <button
              onClick={() => navigate('/b/urban-salon')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              View Demo Storefront
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-600">
                No enquiries or quotations recorded yet.
              </p>
              <p className="text-xs text-slate-500">
                Share your mini-website link or create your first GST quotation to see activity here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivity.map((act) => (
                <button
                  key={act.id}
                  onClick={() => onNavigateTab(act.tab)}
                  className="w-full py-3 flex items-start justify-between gap-3 text-left hover:bg-slate-50/70 px-1 rounded transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {act.type} · {act.date}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 truncate">{act.title}</p>
                    <p className="text-xs text-slate-600 truncate">{act.detail}</p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

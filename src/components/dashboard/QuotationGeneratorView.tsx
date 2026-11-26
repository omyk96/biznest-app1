import React, { useMemo, useState } from 'react';
import { Download, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { formatINR } from '../../lib/i18n.ts';
import { Business, Product, Quotation, QuotationItem } from '../../types/biznest.ts';
import { downloadQuotationPdf } from '../../utils/pdfQuotation.ts';

export function QuotationGeneratorView({
  business,
  products,
  quotations,
  onChanged,
  onGoToWebsite,
}: {
  business: Business | null;
  products: Product[];
  quotations: Quotation[];
  onChanged: () => Promise<void>;
  onGoToWebsite: () => void;
}) {
  const { authFetch } = useAuth();

  const defaultQuoteNo = `QT-${new Date().getFullYear()}-${String(quotations.length + 1).padStart(3, '0')}`;
  const todayIso = new Date().toISOString().slice(0, 10);

  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [quotationNumber, setQuotationNumber] = useState(defaultQuoteNo);
  const [quotationDate, setQuotationDate] = useState(todayIso);
  const [items, setItems] = useState<QuotationItem[]>([
    { name: '', quantity: 1, unitPrice: 0 },
  ]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [gstPercent, setGstPercent] = useState(18);
  const [notes, setNotes] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('50% advance, 50% upon delivery/completion');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      0
    );
    const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
    const discountAmount = (subtotal * discPct) / 100;
    const taxable = Math.max(0, subtotal - discountAmount);
    const gstPct = Math.min(100, Math.max(0, Number(gstPercent) || 0));
    const gstAmount = (taxable * gstPct) / 100;
    const totalAmount = taxable + gstAmount;
    return { subtotal, discountAmount, taxable, gstAmount, totalAmount };
  }, [items, discountPercent, gstPercent]);

  const updateItem = (idx: number, patch: Partial<QuotationItem>) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const handleQuickSelectProduct = (idx: number, productId: string) => {
    const found = products.find((p) => String(p.id) === productId);
    if (!found) return;
    updateItem(idx, { name: found.name, unitPrice: found.price });
  };

  const addItemRow = () => {
    setItems((prev) => [...prev, { name: '', quantity: 1, unitPrice: 0 }]);
  };

  const removeItemRow = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateQuote = () => {
    if (!customerName.trim() || !customerContact.trim()) {
      return 'Please enter customer name and contact number/email.';
    }
    if (!quotationNumber.trim() || !quotationDate.trim()) {
      return 'Quotation number and date are required.';
    }
    const validItems = items.filter((i) => i.name.trim() && i.quantity > 0 && i.unitPrice >= 0);
    if (validItems.length === 0) {
      return 'Add at least one item with a name, quantity, and price.';
    }
    return '';
  };

  const saveAndOptionallyDownload = async (alsoDownload: boolean) => {
    setError('');
    setSuccessMsg('');
    const errMsg = validateQuote();
    if (errMsg) {
      setError(errMsg);
      return;
    }
    if (!business) return;

    const cleanItems = items
      .filter((i) => i.name.trim() && i.quantity > 0 && i.unitPrice >= 0)
      .map((i) => ({
        name: i.name.trim(),
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
      }));

    setSaving(true);
    try {
      const res = await authFetch('/api/quotations', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerContact: customerContact.trim(),
          quotationNumber: quotationNumber.trim(),
          quotationDate,
          items: cleanItems,
          discountPercent: Number(discountPercent) || 0,
          gstPercent: Number(gstPercent) || 0,
          notes: notes.trim(),
          paymentTerms: paymentTerms.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save quotation.');

      if (alsoDownload) {
        downloadQuotationPdf({
          business,
          quotationNumber: quotationNumber.trim(),
          quotationDate,
          customerName: customerName.trim(),
          customerContact: customerContact.trim(),
          items: cleanItems,
          subtotal: totals.subtotal,
          discountPercent: Number(discountPercent) || 0,
          discountAmount: totals.discountAmount,
          gstPercent: Number(gstPercent) || 0,
          gstAmount: totals.gstAmount,
          totalAmount: totals.totalAmount,
          notes: notes.trim(),
          paymentTerms: paymentTerms.trim(),
        });
      }

      await onChanged();
      setSuccessMsg(
        alsoDownload
          ? `Quotation ${quotationNumber} saved and PDF downloaded.`
          : `Quotation ${quotationNumber} saved to history.`
      );
      setCustomerName('');
      setCustomerContact('');
      setQuotationNumber(
        `QT-${new Date().getFullYear()}-${String(quotations.length + 2).padStart(3, '0')}`
      );
      setItems([{ name: '', quantity: 1, unitPrice: 0 }]);
      setNotes('');
    } catch (err: any) {
      setError(err.message || 'Failed to save quotation.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadSaved = (q: Quotation) => {
    if (!business) return;
    let parsedItems: QuotationItem[] = [];
    try {
      parsedItems = JSON.parse(q.itemsJson);
    } catch {
      parsedItems = [];
    }
    downloadQuotationPdf({
      business,
      quotationNumber: q.quotationNumber,
      quotationDate: q.quotationDate,
      customerName: q.customerName,
      customerContact: q.customerContact,
      items: parsedItems,
      subtotal: q.subtotal,
      discountPercent: q.discountPercent,
      discountAmount: q.discountAmount,
      gstPercent: q.gstPercent,
      gstAmount: q.gstAmount,
      totalAmount: q.totalAmount,
      notes: q.notes,
      paymentTerms: q.paymentTerms,
    });
  };

  const handleDeleteSaved = async (id: number) => {
    try {
      await authFetch(`/api/quotations/${id}`, { method: 'DELETE' });
      await onChanged();
    } catch {
      // ignore
    }
  };

  if (!business) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Set up your business profile first</h1>
        <p className="text-sm text-slate-600">
          Your business name, logo, and contact info appear on every quotation PDF you generate.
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quotation Generator</h1>
        <p className="text-sm text-slate-600 mt-1">
          Create itemised quotations with automatic discount and GST calculation, then export as
          PDF.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Form Builder */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Meera Interiors Pvt Ltd"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Customer Phone or Email *
              </label>
              <input
                type="text"
                value={customerContact}
                onChange={(e) => setCustomerContact(e.target.value)}
                placeholder="+91 98765 00000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Quotation Number *
              </label>
              <input
                type="text"
                value={quotationNumber}
                onChange={(e) => setQuotationNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Quotation Date *
              </label>
              <input
                type="date"
                value={quotationDate}
                onChange={(e) => setQuotationDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Products / Services</h2>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Line Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg border border-slate-200 bg-[#F8FAFC] space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(idx, { name: e.target.value })}
                        placeholder="Item or service description"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    {products.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => handleQuickSelectProduct(idx, e.target.value)}
                        className="sm:w-44 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
                      >
                        <option value="">Fill from catalogue...</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({formatINR(p.price)})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-12 gap-2.5 items-center">
                    <div className="col-span-4 sm:col-span-3">
                      <label className="block text-[11px] text-slate-500 mb-1">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-4">
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Unit Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(idx, { unitPrice: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-4 text-right">
                      <p className="text-[11px] text-slate-500 mb-1">Line Total</p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatINR((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0))}
                      </p>
                    </div>
                    <div className="col-span-12 sm:col-span-1 flex justify-end">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Discount, GST, Terms & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Discount (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                GST (%)
              </label>
              <select
                value={gstPercent}
                onChange={(e) => setGstPercent(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white tabular-nums"
              >
                <option value={0}>0% (No GST / Exempt)</option>
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST</option>
                <option value={28}>28% GST</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Payment Terms
              </label>
              <textarea
                rows={2}
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Additional Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Quote validity, delivery timeline, or warranty info..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Live Totals Summary + Actions */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Quotation Summary</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono-tabular font-medium text-slate-900">
                  {formatINR(totals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount ({discountPercent || 0}%)</span>
                <span className="font-mono-tabular text-slate-900">
                  - {formatINR(totals.discountAmount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST ({gstPercent || 0}%)</span>
                <span className="font-mono-tabular text-slate-900">
                  + {formatINR(totals.gstAmount)}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-bold text-slate-900">Final Total</span>
                <span className="text-xl font-extrabold font-mono-tabular text-[#1D4ED8]">
                  {formatINR(totals.totalAmount)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveAndOptionallyDownload(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {saving ? 'Generating...' : 'Save & Download PDF'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveAndOptionallyDownload(false)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                Save Only
              </button>
            </div>
          </div>

          {/* Saved Quotations */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Saved Quotations</h2>
              <span className="text-xs font-mono-tabular text-slate-500">{quotations.length}</span>
            </div>

            {quotations.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Saved quotations will appear here for one-click PDF re-download.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {quotations.map((q) => (
                  <div key={q.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono-tabular text-slate-500">
                        {q.quotationNumber} · {q.quotationDate}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {q.customerName}
                      </p>
                      <p className="text-xs font-bold text-[#1D4ED8] tabular-nums">
                        {formatINR(q.totalAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadSaved(q)}
                        className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                        title="Download PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(q.id)}
                        className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

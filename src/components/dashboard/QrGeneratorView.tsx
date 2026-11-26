import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Printer } from 'lucide-react';
import { formatINR } from '../../lib/i18n.ts';
import { Business, Product } from '../../types/biznest.ts';
import {
  buildGeneralBusinessWhatsAppMessage,
  buildProductWhatsAppMessage,
  buildWhatsAppLink,
} from '../../utils/whatsapp.ts';

type QrTargetType = 'website' | 'product' | 'whatsapp';

export function QrGeneratorView({
  business,
  products,
  onGoToWebsite,
}: {
  business: Business | null;
  products: Product[];
  onGoToWebsite: () => void;
}) {
  const [targetType, setTargetType] = useState<QrTargetType>('website');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0] ? String(products[0].id) : ''
  );
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === selectedProductId) || products[0] || null,
    [products, selectedProductId]
  );

  const targetInfo = useMemo(() => {
    if (!business) return { url: '', title: '', subtitle: '' };
    const origin = window.location.origin;

    if (targetType === 'website') {
      return {
        url: `${origin}/b/${business.slug}`,
        title: business.name,
        subtitle: 'Scan to view our digital storefront & services',
      };
    }

    if (targetType === 'product' && selectedProduct) {
      return {
        url: `${origin}/b/${business.slug}?item=${encodeURIComponent(selectedProduct.name)}`,
        title: selectedProduct.name,
        subtitle: `${business.name} · ${formatINR(selectedProduct.price)} (${selectedProduct.unit})`,
      };
    }

    const waPhone = business.whatsapp || business.phone;
    const waUrl = buildWhatsAppLink(
      waPhone,
      targetType === 'product' && selectedProduct
        ? buildProductWhatsAppMessage(business.name, selectedProduct.name)
        : buildGeneralBusinessWhatsAppMessage(business.name)
    );
    return {
      url: waUrl || `${origin}/b/${business.slug}`,
      title: `WhatsApp ${business.name}`,
      subtitle: waPhone
        ? 'Scan to start an instant WhatsApp enquiry'
        : 'Add a WhatsApp number in My Business Website to enable direct WhatsApp QR',
    };
  }, [business, targetType, selectedProduct]);

  useEffect(() => {
    if (!targetInfo.url) return;
    QRCode.toDataURL(targetInfo.url, {
      width: 640,
      margin: 2,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [targetInfo.url]);

  const handleDownloadPng = () => {
    if (!qrDataUrl || !business) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${business.slug}-${targetType}-qr.png`;
    link.click();
  };

  const handleCopy = () => {
    if (!targetInfo.url) return;
    navigator.clipboard.writeText(targetInfo.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!business) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Create your business profile first</h1>
        <p className="text-sm text-slate-600">
          Save your business name and public URL in My Business Website to generate QR codes.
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
      <div className="no-print">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">QR Code Generator</h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate scannable QR codes for your shop counter, packaging, visiting cards, or WhatsApp.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Configuration Panel */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6 no-print">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              1. Choose QR Code Destination
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setTargetType('website')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  targetType === 'website'
                    ? 'border-[#1D4ED8] bg-blue-50/50 text-slate-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold">Business Website</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Full storefront link</p>
              </button>

              <button
                type="button"
                onClick={() => setTargetType('product')}
                disabled={products.length === 0}
                className={`p-3 rounded-lg border text-left transition-colors disabled:opacity-50 ${
                  targetType === 'product'
                    ? 'border-[#1D4ED8] bg-blue-50/50 text-slate-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold">Specific Product</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {products.length ? `${products.length} items ready` : 'Add products first'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTargetType('whatsapp')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  targetType === 'whatsapp'
                    ? 'border-[#1D4ED8] bg-blue-50/50 text-slate-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold">WhatsApp Enquiry</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Instant chat starter</p>
              </button>
            </div>
          </div>

          {targetType === 'product' && products.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                2. Select Product or Service
              </label>
              <select
                value={selectedProduct?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatINR(p.price)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Target Link</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={targetInfo.url}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono-tabular text-slate-700"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              Print Counter Standee
            </button>
          </div>
        </div>

        {/* Printable Counter Standee Card */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                {business.category}
              </p>
              <h2 className="text-xl font-bold text-slate-900">{targetInfo.title}</h2>
              <p className="text-xs text-slate-600">{targetInfo.subtitle}</p>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl inline-block mx-auto">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${targetInfo.title}`}
                  className="w-56 h-56 mx-auto"
                />
              ) : (
                <div className="w-56 h-56 bg-slate-100 animate-pulse rounded-lg" />
              )}
            </div>

            <div className="space-y-1 pt-1">
              <p className="text-xs font-semibold text-slate-800">
                Point your phone camera to scan
              </p>
              <p className="text-[11px] font-mono-tabular text-slate-500 break-all">
                /b/{business.slug}
              </p>
              {business.phone && (
                <p className="text-xs text-slate-600 pt-1">Call / WhatsApp: {business.phone}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Printer,
  Copy,
  Check,
  MapPin,
  Phone,
  CreditCard,
  Truck,
  Clock,
  Banknote,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";

function formatPaymentLabel(method, provider) {
  if (method === "tunai") return "Tunai (COD)";
  if (method === "ewallet") {
    return provider === "QRIS"
      ? "QRIS Universal"
      : `E-Wallet (${provider || "QRIS"})`;
  }
  if (method === "bank") {
    return provider ? `Virtual Account ${provider}` : "Virtual Account Bank";
  }
  return method || "-";
}

function getStatusBadge(status) {
  const s = String(status || "").toLowerCase().trim();
  switch (s) {
    case "dibayar":
    case "paid":
      return {
        label: "Dibayar",
        className: "bg-[#eef6f1] text-[#2e7d4f] border-[#cde3d5]",
        Icon: Banknote,
      };
    case "dikirim":
    case "shipped":
      return {
        label: "Dikirim",
        className: "bg-indigo-50 text-indigo-700 border-indigo-200",
        Icon: Truck,
      };
    case "selesai":
      return {
        label: "Selesai",
        className: "bg-[#eef6f1] text-[#1f5c39] border-[#cde3d5]",
        Icon: CheckCircle2,
      };
    case "dibatalkan":
    case "batal":
    case "cancelled":
    case "canceled":
    case "ditolak":
      return {
        label: "Dibatalkan",
        className: "bg-red-50 text-red-600 border-red-200",
        Icon: XCircle,
      };
    default:
      return {
        label: "Menunggu Pembayaran",
        className: "bg-amber-50 text-amber-700 border-amber-200",
        Icon: Clock,
      };
  }
}

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Invoice() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef(null);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetch(`${API_BASE}/orders/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((result) => {
        if (result?.success && result.data) {
          setOrder(result.data);
        } else {
          setError(result?.message || "Nota tidak ditemukan.");
        }
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError("Gagal memuat data nota pesanan.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id, token, navigate]);

  const invoiceCode = order
    ? `INV-KK-${String(order.id).padStart(4, "0")}`
    : "";

  useEffect(() => {
    if (!invoiceCode) return;
    const prevTitle = document.title;
    document.title = `${invoiceCode} - KebunKita`;
    return () => {
      document.title = prevTitle;
    };
  }, [invoiceCode]);

  const handleCopyInvoice = () => {
    if (!invoiceCode) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(invoiceCode)
        .then(() => {
          setCopied(true);
          if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
          copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
        })
        .catch(() => {});
    }
  };

  const subtotalItems =
    order?.items?.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    ) || 0;

  const totalQty =
    order?.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) ||
    0;

  const shippingCost = Number(order?.shipping_cost || 0);
  const shippingDiscount = Number(order?.shipping_discount || 0);
  const promoDiscount = Number(order?.promo_discount || 0);
  const serviceFee = Number(order?.service_fee || 0);
  const grandTotal =
    order?.total_price != null && order?.total_price !== ""
      ? Number(order.total_price)
      : subtotalItems;

  const formattedDate = formatDateTime(order?.created_at);
  const statusInfo = getStatusBadge(order?.status);
  const StatusIcon = statusInfo.Icon;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-10 print:bg-white print:pb-0">
      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white print:hidden">
        <div className="max-w-[780px] mx-auto px-3 sm:px-5 min-h-[52px] py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/my-orders"
              className="w-8 h-8 rounded-[4px] hover:bg-white/10 flex items-center justify-center shrink-0 transition-colors"
              title="Kembali ke Pesanan Saya"
              aria-label="Kembali ke Pesanan Saya"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-[15px] sm:text-[16px] font-semibold truncate tabular-nums">
              Nota {invoiceCode || `#${id}`}
            </h1>
          </div>

          {!loading && order && (
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 h-8 text-[12.5px] font-medium border border-white/50 hover:bg-white/15 rounded-[4px] inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-[780px] mx-auto px-2.5 sm:px-5 pt-3.5 sm:pt-5 print:px-0 print:pt-0 print:max-w-none">
        {loading ? (
          <div className="bg-white rounded-[4px] border border-[#e8e8e8] p-5 sm:p-6 space-y-5 animate-pulse">
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-[#efefef]">
              <div className="space-y-2 w-1/2">
                <div className="h-6 bg-[#eaeaea] rounded w-1/2" />
                <div className="h-3.5 bg-[#eaeaea] rounded w-3/4" />
              </div>
              <div className="h-7 bg-[#eaeaea] rounded w-24" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-20 bg-[#eaeaea] rounded-[4px]" />
              <div className="h-20 bg-[#eaeaea] rounded-[4px]" />
            </div>
            <div className="h-36 bg-[#eaeaea] rounded-[4px] w-full" />
          </div>
        ) : error || !order ? (
          <div className="bg-white rounded-[4px] border border-[#e8e8e8] px-5 py-12 text-center space-y-3">
            <div className="w-11 h-11 mx-auto rounded-full bg-red-50 border border-red-200 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-[14px] text-[#333] font-medium">
              {error || "Nota tidak ditemukan."}
            </p>
            <div className="pt-1">
              <Link
                to="/my-orders"
                className="inline-flex items-center justify-center px-5 h-10 bg-[#2e7d4f] hover:bg-[#24663f] text-white text-[13px] font-semibold rounded-[4px] transition-colors"
              >
                Kembali ke Pesanan Saya
              </Link>
            </div>
          </div>
        ) : (
          <article className="bg-white rounded-[4px] border border-[#e8e8e8] overflow-hidden print:border-0 print:rounded-none">
            {/* KEPALA NOTA */}
            <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-[#efefef] print:border-b-2 print:border-[#2e7d4f] flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-[20px] sm:text-[23px] font-bold tracking-tight text-[#2e7d4f] leading-none">
                  KebunKita
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#666] pt-0.5">
                  <span>Nota Pembelian</span>
                  <span className="text-[#ccc]">•</span>
                  <span className="font-mono font-semibold text-[#1f1f1f] tabular-nums">
                    {invoiceCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyInvoice}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#2e7d4f] hover:underline print:hidden"
                    title="Salin nomor nota"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
                {formattedDate && (
                  <div className="text-[11.5px] text-[#888]">
                    {formattedDate}
                  </div>
                )}
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] sm:text-[12px] font-semibold rounded-[3px] border shrink-0 ${statusInfo.className}`}
              >
                <StatusIcon className="w-3.5 h-3.5" />
                <span>{statusInfo.label}</span>
              </span>
            </div>

            {/* INFO PENGIRIMAN & PEMBAYARAN */}
            <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-[#efefef] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#888] font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#2e7d4f]" />
                  <span>Dikirim ke</span>
                </div>
                <div className="font-semibold text-[#1f1f1f] text-[14px]">
                  {order.user?.name || "Pembeli"}
                </div>
                {order.user?.phone && (
                  <div className="inline-flex items-center gap-1.5 text-[#2e7d4f] font-medium text-[12.5px] tabular-nums">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{order.user.phone}</span>
                  </div>
                )}
                <p className="text-[#555] leading-relaxed text-[12.5px] sm:text-[13px]">
                  {order.user?.address || "-"}
                </p>
              </div>

              <div className="pt-3 border-t border-[#f2f2f2] sm:pt-0 sm:border-t-0 sm:border-l sm:border-[#efefef] sm:pl-5 space-y-3">
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#888] font-medium">
                    <CreditCard className="w-3.5 h-3.5 text-[#757575]" />
                    <span>Metode Pembayaran</span>
                  </div>
                  <div className="font-semibold text-[#1f1f1f]">
                    {formatPaymentLabel(
                      order.payment_method,
                      order.payment_provider
                    )}
                  </div>
                  {order.payment_provider &&
                    order.payment_method !== "tunai" && (
                      <div className="text-[12px] text-[#757575]">
                        Channel: {order.payment_provider}
                      </div>
                    )}
                </div>

                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#888] font-medium">
                    <Truck className="w-3.5 h-3.5 text-[#757575]" />
                    <span>Pengiriman</span>
                  </div>
                  <div className="font-semibold text-[#1f1f1f]">
                    {order.shipping_courier || "Kurir Kebun Reguler"}
                  </div>
                </div>
              </div>
            </div>

            {/* RINCIAN PESANAN */}
            <div className="px-4 py-4 sm:px-6 sm:py-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11.5px] uppercase tracking-wider text-[#888] font-medium">
                  Rincian Pesanan
                </h2>
                <span className="text-[12px] text-[#757575] tabular-nums">
                  {totalQty} item
                </span>
              </div>

              <div className="border border-[#e8e8e8] rounded-[4px] overflow-hidden print:border-[#d4d4d4]">
                {/* Header Tabel */}
                <div className="bg-[#f8f8f8] px-3.5 py-2.5 border-b border-[#e8e8e8] grid grid-cols-12 gap-2 text-[12px] font-medium text-[#666]">
                  <div className="col-span-6 sm:col-span-6">Produk</div>
                  <div className="hidden sm:block sm:col-span-2 text-right">
                    Harga
                  </div>
                  <div className="col-span-2 sm:col-span-1 text-center">Qty</div>
                  <div className="col-span-4 sm:col-span-3 text-right">
                    Subtotal
                  </div>
                </div>

                {/* Daftar Item */}
                <div className="divide-y divide-[#f0f0f0]">
                  {order.items?.map((item) => {
                    const unitPrice = Number(item.price || 0);
                    const qty = Number(item.quantity || 0);
                    const lineTotal = unitPrice * qty;

                    return (
                      <div
                        key={item.id}
                        className="px-3.5 py-3 grid grid-cols-12 items-center gap-2 text-[13px]"
                      >
                        <div className="col-span-6 sm:col-span-6 min-w-0">
                          <div className="font-medium text-[#1f1f1f] leading-snug break-words">
                            {item.product?.name || "Produk"}
                          </div>
                          <div className="sm:hidden text-[11.5px] text-[#888] mt-0.5 tabular-nums whitespace-nowrap">
                            @ {formatRupiah(unitPrice)}
                            {item.product?.unit ? ` / ${item.product.unit}` : ""}
                          </div>
                          {item.product?.unit && (
                            <div className="hidden sm:block text-[11.5px] text-[#888] mt-0.5">
                              Satuan: {item.product.unit}
                            </div>
                          )}
                        </div>
                        <div className="hidden sm:block sm:col-span-2 text-right text-[#555] tabular-nums whitespace-nowrap">
                          {formatRupiah(unitPrice)}
                        </div>
                        <div className="col-span-2 sm:col-span-1 text-center text-[#444] font-medium tabular-nums">
                          {qty}
                        </div>
                        <div className="col-span-4 sm:col-span-3 text-right font-semibold text-[#1f1f1f] tabular-nums whitespace-nowrap">
                          {formatRupiah(lineTotal)}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Rincian Subtotal, Diskon, Ongkir & Biaya Layanan */}
                <div className="bg-[#fafafa] px-3.5 py-3.5 border-t border-dashed border-[#dcdcdc] space-y-2 text-[12.5px] sm:text-[13px] tabular-nums">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#666]">
                      Subtotal Produk ({totalQty} item)
                    </span>
                    <span className="font-medium text-[#1f1f1f] shrink-0 whitespace-nowrap">
                      {formatRupiah(subtotalItems)}
                    </span>
                  </div>

                  {promoDiscount > 0 && (
                    <div className="flex items-center justify-between gap-4 text-[#2e7d4f] font-medium">
                      <span>{order.promo_label || "Diskon Promo Pembeli"}</span>
                      <span className="shrink-0 whitespace-nowrap">
                        - {formatRupiah(promoDiscount)}
                      </span>
                    </div>
                  )}

                  {shippingCost > 0 && (
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <span className="text-[#666] block">Ongkos Kirim</span>
                        {order.shipping_courier && (
                          <span className="text-[11px] text-[#888] block leading-tight mt-0.5">
                            {order.shipping_courier}
                          </span>
                        )}
                      </div>
                      <span className="font-medium text-[#1f1f1f] shrink-0 whitespace-nowrap">
                        {formatRupiah(shippingCost)}
                      </span>
                    </div>
                  )}

                  {shippingDiscount > 0 && (
                    <div className="flex items-center justify-between gap-4 text-[#2e7d4f] font-medium">
                      <span>Subsidi Gratis Ongkir</span>
                      <span className="shrink-0 whitespace-nowrap">
                        - {formatRupiah(shippingDiscount)}
                      </span>
                    </div>
                  )}

                  {serviceFee > 0 && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#666]">
                        Biaya Layanan Aplikasi
                      </span>
                      <span className="font-medium text-[#1f1f1f] shrink-0 whitespace-nowrap">
                        {formatRupiah(serviceFee)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* KOTAK TOTAL TAGIHAN */}
              <div className="bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13.5px] sm:text-[14px] font-semibold text-[#1f5c39]">
                    Total Tagihan
                  </div>
                  <div className="text-[11.5px] text-[#2d6a47] mt-0.5 leading-snug">
                    Sudah termasuk ongkos kirim, diskon & biaya layanan
                  </div>
                </div>
                <div className="text-[19px] sm:text-[22px] font-bold text-[#2e7d4f] shrink-0 whitespace-nowrap tabular-nums">
                  {formatRupiah(grandTotal)}
                </div>
              </div>

              {/* TOMBOL AKSI */}
              <div className="pt-1 flex flex-col sm:flex-row gap-2.5 print:hidden">
                <Link
                  to="/my-orders"
                  className="flex-1 h-10 bg-[#2e7d4f] hover:bg-[#24663f] text-white text-[13px] font-semibold rounded-[4px] flex items-center justify-center transition-colors"
                >
                  Lihat Daftar Pesanan Saya
                </Link>
                <Link
                  to="/"
                  className="flex-1 h-10 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] font-medium rounded-[4px] flex items-center justify-center transition-colors"
                >
                  Kembali ke Beranda
                </Link>
              </div>
            </div>

            {/* FOOTER NOTA */}
            <div className="px-4 py-3.5 bg-[#fafafa] border-t border-[#efefef] text-center text-[11.5px] text-[#888] leading-relaxed">
              Terima kasih telah berbelanja langsung dari kebun penjualnya di{" "}
              <span className="font-semibold text-[#2e7d4f]">KebunKita</span>.
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
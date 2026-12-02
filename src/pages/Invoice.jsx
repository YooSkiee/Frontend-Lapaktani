import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";

function formatPaymentLabel(method, provider) {
  if (method === "tunai") return "Tunai (COD)";
  if (method === "ewallet")
    return provider === "QRIS"
      ? "QRIS Universal"
      : `E-Wallet (${provider || "QRIS"})`;
  if (method === "bank")
    return provider ? `Virtual Account ${provider}` : "Virtual Account Bank";
  return method || "-";
}

function getStatusBadge(status) {
  switch (status) {
    case "dibayar":
      return {
        label: "Dibayar",
        className: "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]",
      };
    case "dikirim":
      return {
        label: "Dikirim",
        className: "bg-blue-50 text-blue-700 border-blue-200",
      };
    case "selesai":
      return {
        label: "Selesai",
        className: "bg-[#e6f2ea] text-[#1f5c39] border-[#cde5d6]",
      };
    default:
      return {
        label: "Menunggu Pembayaran",
        className: "bg-amber-50 text-amber-700 border-amber-200",
      };
  }
}

export default function Invoice() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    fetch(`https://lapaktani-backend.wasmer.app/api/orders/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    })
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          setOrder(result.data);
        } else {
          setError(result.message || "Nota tidak ditemukan.");
        }
      })
      .catch(() => setError("Gagal memuat data nota pesanan."))
      .finally(() => setLoading(false));
  }, [id, token, navigate]);

  const invoiceCode = order
    ? `INV-KK-${String(order.id).padStart(4, "0")}`
    : "";

  const subtotalItems =
    order?.items?.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    ) || 0;

  const shippingCost = Number(order?.shipping_cost || 0);
  const shippingDiscount = Number(order?.shipping_discount || 0);
  const promoDiscount = Number(order?.promo_discount || 0);
  const serviceFee = Number(order?.service_fee || 0);
  const grandTotal = Number(order?.total_price || subtotalItems);

  const statusInfo = getStatusBadge(order?.status);

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#222] pb-10 print:bg-white print:pb-0">
      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white print:hidden">
        <div className="max-w-[760px] mx-auto px-3.5 sm:px-5 h-13 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/my-orders"
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-base shrink-0 transition-colors"
              title="Kembali ke Pesanan Saya"
            >
              ←
            </Link>
            <h1 className="text-[15px] sm:text-[17px] font-semibold truncate">
              Nota {invoiceCode || `#${id}`}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-1.5 text-[12px] sm:text-[13px] font-medium border border-white/60 hover:bg-white/15 rounded-[3px] shrink-0 transition-colors"
          >
            Cetak
          </button>
        </div>
      </header>

      <main className="max-w-[760px] mx-auto px-3 sm:px-5 pt-3.5 sm:pt-6">
        {loading ? (
          <div className="bg-white rounded-[4px] border border-[#ececec] p-5 space-y-4 animate-pulse">
            <div className="h-5 bg-[#e9e9e9] rounded w-1/3"></div>
            <div className="h-20 bg-[#e9e9e9] rounded w-full"></div>
            <div className="h-32 bg-[#e9e9e9] rounded w-full"></div>
          </div>
        ) : error || !order ? (
          <div className="bg-white rounded-[4px] border border-[#ececec] p-8 text-center space-y-3">
            <p className="text-[14px] text-red-600">
              {error || "Nota tidak ditemukan."}
            </p>
            <Link
              to="/my-orders"
              className="inline-block px-5 py-2 bg-[#2e7d4f] text-white text-[13px] rounded-[3px]"
            >
              Kembali ke Pesanan Saya
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-[4px] border border-[#ececec] shadow-xs overflow-hidden print:border-0 print:shadow-none">
            {/* KEPALA NOTA */}
            <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-[#efefef] flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[18px] sm:text-[21px] font-bold text-[#2e7d4f] leading-tight">
                  KebunKita
                </div>
                <div className="text-[12px] text-[#777] mt-0.5">
                  Nota Pembelian •{" "}
                  <span className="font-semibold text-[#333]">
                    {invoiceCode}
                  </span>
                </div>
                {order.created_at && (
                  <div className="text-[11px] text-[#999] mt-0.5">
                    {new Date(order.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                )}
              </div>

              <span
                className={`px-2.5 py-1 text-[11px] sm:text-[12px] font-semibold rounded-[3px] border shrink-0 ${statusInfo.className}`}
              >
                {statusInfo.label}
              </span>
            </div>

            {/* INFO PENGIRIMAN & PEMBAYARAN */}
            <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-[#efefef] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <div className="space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-[#888] font-medium">
                  Dikirim ke
                </div>
                <div className="font-semibold text-[#222] text-[14px]">
                  {order.user?.name || "Pembeli"}
                </div>
                {order.user?.phone && (
                  <div className="text-[#2e7d4f] font-medium text-[13px]">
                    {order.user.phone}
                  </div>
                )}
                <p className="text-[#555] leading-relaxed text-[12.5px] sm:text-[13px] pt-0.5">
                  {order.user?.address || "-"}
                </p>
              </div>

              <div className="pt-3 border-t border-[#f2f2f2] sm:pt-0 sm:border-t-0 sm:border-l sm:border-[#f0f0f0] sm:pl-5 space-y-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#888] font-medium">
                    Metode Pembayaran
                  </div>
                  <div className="font-semibold text-[#222] mt-0.5">
                    {formatPaymentLabel(
                      order.payment_method,
                      order.payment_provider
                    )}
                  </div>
                  {order.payment_provider &&
                    order.payment_method !== "tunai" && (
                      <div className="text-[12px] text-[#777]">
                        Channel: {order.payment_provider}
                      </div>
                    )}
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#888] font-medium">
                    Pengiriman
                  </div>
                  <div className="font-semibold text-[#222] mt-0.5">
                    {order.shipping_courier || "Kurir Kebun Reguler"}
                  </div>
                </div>
              </div>
            </div>

            {/* RINCIAN PESANAN */}
            <div className="px-4 py-4 sm:px-6 sm:py-5 space-y-3.5">
              <div className="text-[12px] uppercase tracking-wider text-[#888] font-medium">
                Rincian Pesanan
              </div>

              <div className="border border-[#ececec] rounded-[4px] overflow-hidden">
                {/* Header Tabel */}
                <div className="bg-[#fafafa] px-3.5 py-2.5 border-b border-[#ececec] grid grid-cols-12 text-[12px] font-medium text-[#666]">
                  <div className="col-span-6 sm:col-span-7">Produk</div>
                  <div className="col-span-2 text-center">Qty</div>
                  <div className="col-span-4 sm:col-span-3 text-right">
                    Subtotal
                  </div>
                </div>

                {/* Daftar Item */}
                <div className="divide-y divide-[#f0f0f0]">
                  {order.items?.map((item) => (
                    <div
                      key={item.id}
                      className="px-3.5 py-3 grid grid-cols-12 items-center gap-2 text-[13px]"
                    >
                      <div className="col-span-6 sm:col-span-7 min-w-0">
                        <div className="font-medium text-[#222] leading-snug break-words">
                          {item.product?.name || "Produk"}
                        </div>
                        <div className="text-[11.5px] text-[#888] mt-0.5 whitespace-nowrap">
                          @ Rp {Number(item.price).toLocaleString("id-ID")}
                        </div>
                      </div>
                      <div className="col-span-2 text-center text-[#444] font-medium">
                        {item.quantity}
                      </div>
                      <div className="col-span-4 sm:col-span-3 text-right font-semibold text-[#222] whitespace-nowrap">
                        Rp{" "}
                        {(
                          Number(item.price) * Number(item.quantity)
                        ).toLocaleString("id-ID")}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Rincian Subtotal, Ongkir, Diskon, Biaya Layanan */}
                <div className="bg-[#fafafa] px-3.5 py-3 border-t border-[#ececec] space-y-2 text-[12.5px] sm:text-[13px]">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#666]">Subtotal Produk</span>
                    <span className="font-medium text-[#222] shrink-0 whitespace-nowrap">
                      Rp {subtotalItems.toLocaleString("id-ID")}
                    </span>
                  </div>

                  {promoDiscount > 0 && (
                    <div className="flex items-center justify-between gap-4 text-[#2e7d4f] font-medium">
                      <span>{order.promo_label || "Diskon Promo Pembeli"}</span>
                      <span className="shrink-0 whitespace-nowrap">
                        - Rp {promoDiscount.toLocaleString("id-ID")}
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
                      <span className="font-medium text-[#222] shrink-0 whitespace-nowrap">
                        Rp {shippingCost.toLocaleString("id-ID")}
                      </span>
                    </div>
                  )}

                  {shippingDiscount > 0 && (
                    <div className="flex items-center justify-between gap-4 text-[#2e7d4f] font-medium">
                      <span>Subsidi Gratis Ongkir</span>
                      <span className="shrink-0 whitespace-nowrap">
                        - Rp {shippingDiscount.toLocaleString("id-ID")}
                      </span>
                    </div>
                  )}

                  {serviceFee > 0 && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#666]">
                        Biaya Layanan Aplikasi
                      </span>
                      <span className="font-medium text-[#222] shrink-0 whitespace-nowrap">
                        Rp {serviceFee.toLocaleString("id-ID")}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* KOTAK TOTAL TAGIHAN */}
              <div className="bg-[#e6f2ea]/75 border border-[#cde5d6] rounded-[4px] px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] sm:text-[14px] font-semibold text-[#1f5c39]">
                    Total Tagihan
                  </div>
                  <div className="text-[11px] text-[#2e7d4f] mt-0.5 leading-snug">
                    Sudah termasuk ongkos kirim, diskon & biaya layanan
                  </div>
                </div>
                <div className="text-[18px] sm:text-[22px] font-bold text-[#2e7d4f] shrink-0 whitespace-nowrap">
                  Rp {grandTotal.toLocaleString("id-ID")}
                </div>
              </div>

              {/* TOMBOL AKSI MOBILE */}
              <div className="pt-1 flex flex-col sm:flex-row gap-2.5 print:hidden">
                <Link
                  to="/my-orders"
                  className="flex-1 h-10 bg-[#2e7d4f] hover:bg-[#256640] text-white text-[13px] font-medium rounded-[4px] flex items-center justify-center transition-colors"
                >
                  Lihat Daftar Pesanan Saya
                </Link>
                <Link
                  to="/"
                  className="flex-1 h-10 border border-[#d0d0d0] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] font-medium rounded-[4px] flex items-center justify-center transition-colors"
                >
                  Kembali ke Beranda
                </Link>
              </div>
            </div>

            {/* FOOTER NOTA */}
            <div className="px-4 py-3.5 bg-[#fafafa] border-t border-[#efefef] text-center text-[11.5px] text-[#888] leading-relaxed">
              Terima kasih telah berbelanja langsung dari kebun penjualnya di{" "}
              <span className="font-medium text-[#2e7d4f]">KebunKita</span>.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

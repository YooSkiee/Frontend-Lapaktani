import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchMyOrders = async () => {
      try {
        const response = await fetch(
          "https://lapaktani-backend.wasmer.app/api/my-orders",
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );
        const result = await response.json();
        if (result.success) {
          setOrders(result.data);
        }
      } catch (err) {
        console.error("Gagal memuat riwayat pesanan:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyOrders();
  }, [token]);

  const getStatus = (status) => {
    switch (status) {
      case "pending":
        return {
          label: "Menunggu pembayaran",
          style: "bg-amber-50 text-amber-700 border-amber-200",
        };
      case "dibayar":
        return {
          label: "Dibayar",
          style: "bg-blue-50 text-blue-700 border-blue-200",
        };
      case "dikirim":
        return {
          label: "Dikirim",
          style: "bg-purple-50 text-purple-700 border-purple-200",
        };
      default:
        return {
          label: status,
          style: "bg-[#e3f1e8] text-[#0c7a46] border-[#cfe5d8]",
        };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[14px] text-[#0c7a46]">
        Memuat riwayat pesanan...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
      <main className="flex-1 w-full max-w-[900px] mx-auto py-8 md:py-10 px-3 md:px-4">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-[20px] md:text-[24px] font-semibold mb-1">
              Riwayat Pesanan
            </h1>
            <p className="text-[13px] text-[#777]">
              Pantau status pengiriman belanjaan sayurmu di sini.
            </p>
          </div>
          <Link
            to="/"
            className="px-4 py-2 bg-white border border-[#0c7a46] text-[#0c7a46] hover:bg-[#e3f1e8] text-[13px] rounded-[3px] transition-colors shrink-0"
          >
            Belanja Lagi
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-[3px] border border-[#ececec] text-[13px] text-[#777]">
            Kamu belum pernah belanja nih. Yuk beli sayur segar sekarang!
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const statusInfo = getStatus(order.status);

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-[3px] border border-[#ececec] overflow-hidden"
                >
                  {/* Info pesanan */}
                  <div className="bg-[#fafafa] px-4 md:px-5 py-3 border-b border-[#efefef] flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <div className="text-[13px] text-[#777]">
                        Tanggal:{" "}
                        <span className="text-[#222]">
                          {new Date(order.created_at).toLocaleDateString(
                            "id-ID"
                          )}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#999] mt-0.5">
                        Order ID: #{order.id}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 leading-6 rounded-[2px] border text-[12px] ${statusInfo.style}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>

                  {/* Daftar barang */}
                  <div className="px-4 md:px-5 py-4 divide-y divide-[#f0f0f0]">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 first:pt-0 last:pb-0 flex justify-between items-center gap-3 text-[13px]"
                      >
                        <div className="flex gap-3 items-center min-w-0">
                          <div className="w-12 h-12 bg-[#f0f0ee] border border-[#ececec] rounded-[3px] overflow-hidden shrink-0">
                            {item.product?.image ? (
                              <img
                                src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${item.product.image}`}
                                alt={item.product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[10px] text-[#aaa] flex h-full items-center justify-center">
                                No foto
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[#222] truncate">
                              {item.product?.name || "Produk dihapus"}
                            </div>
                            <div className="text-[12px] text-[#888] mt-0.5">
                              {item.quantity} x Rp{" "}
                              {Number(item.price).toLocaleString("id-ID")}
                            </div>
                          </div>
                        </div>
                        <div className="text-[#222] shrink-0">
                          Rp{" "}
                          {(item.price * item.quantity).toLocaleString("id-ID")}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Total & nota */}
                  <div className="px-4 md:px-5 py-3.5 border-t border-[#efefef] flex justify-between items-center gap-3">
                    <div>
                      <div className="text-[12px] text-[#888]">
                        Total Belanja
                      </div>
                      <div className="text-[18px] font-semibold text-[#0c7a46]">
                        Rp {Number(order.total_price).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <Link
                      to={`/invoice/${order.id}`}
                      className="px-4 py-2 bg-white border border-[#d0d0d0] hover:border-[#0c7a46] text-[#444] hover:text-[#0c7a46] text-[13px] rounded-[3px] transition-colors"
                    >
                      Lihat Nota Digital
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} LapakTani. Hasil panen segar langsung dari
        petani lokal.
      </footer>
    </div>
  );
}

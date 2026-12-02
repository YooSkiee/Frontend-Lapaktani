import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

export default function IncomingOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNotification, setShowNotification] = useState(false);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() =>
    JSON.parse(localStorage.getItem("user"))
  );
  const [shopInfo, setShopInfo] = useState(null);

  const prevOrderCount = useRef(0);
  const isFirstLoad = useRef(true);
  const navigate = useNavigate();

  const showToast = (message, type) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const fetchOrders = async (isSilentRefresh = false) => {
    try {
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/farmer/orders",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await response.json();

      if (result.success && Array.isArray(result.data)) {
        const processedOrders = result.data
          .map((order) => {
            const myItems = order.items.filter(
              (item) => item.product?.farmer_id === currentUser.id
            );
            const myTotal = myItems.reduce(
              (sum, item) => sum + Number(item.price) * item.quantity,
              0
            );

            return {
              ...order,
              items: myItems,
              total_price: myTotal,
            };
          })
          .filter((order) => order.items.length > 0);

        if (
          !isFirstLoad.current &&
          processedOrders.length > prevOrderCount.current
        ) {
          try {
            const audio = new Audio(
              "https://actions.google.com/sounds/v1/alarms/ding_dong.ogg"
            );
            audio.play().catch(() => {});
          } catch (e) {}

          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 6000);
        }

        setOrders(processedOrders);
        prevOrderCount.current = processedOrders.length;
        isFirstLoad.current = false;
      }
    } catch (err) {
      console.error("Gagal mengambil pesanan:", err);
      if (!isSilentRefresh) showToast("Gagal memuat daftar pesanan", "error");
    } finally {
      if (!isSilentRefresh) setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetch("https://lapaktani-backend.wasmer.app/api/user", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((userData) => {
          if (!userData) return;
          const u = userData.data || userData;
          setCurrentUser(u);
          localStorage.setItem("user", JSON.stringify(u));
        })
        .catch(() => {});

      fetch("https://lapaktani-backend.wasmer.app/api/my-shop", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
          if (result?.success && result.data) {
            setShopInfo(result.data);
          }
        })
        .catch(() => {});
    }

    fetchOrders();

    const interval = setInterval(() => {
      fetchOrders(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [token]);

  const handleUpdateStatus = async (id, newStatus) => {
    if (
      !window.confirm(
        `Yakin ingin mengubah status pesanan ini menjadi "${newStatus.toUpperCase()}"?`
      )
    )
      return;

    setUpdatingStatusId(id);
    try {
      const response = await fetch(
        `https://lapaktani-backend.wasmer.app/api/orders/${id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const data = await response.json();
      if (response.ok && data.success) {
        setOrders(
          orders.map((o) => (o.id === id ? { ...o, status: newStatus } : o))
        );
        showToast("Status pesanan berhasil diperbarui!", "success");
        fetchOrders(true);
      } else {
        showToast("Gagal update status: " + data.message, "error");
      }
    } catch (err) {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const isRefundedOrder = (order) =>
    order.dispute?.status === "resolved_refund" || order.status === "refunded";

  const getStatusBadge = (status, isRefunded = false) => {
    if (isRefunded) {
      return "bg-red-50 text-red-700 border-red-200";
    }
    switch (status) {
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "dibayar":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "dikirim":
        return "bg-purple-50 text-purple-700 border-purple-200";
      default:
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
    }
  };

  const getDisputeBadge = (dispute) => {
    if (!dispute) return null;
    if (dispute.status === "open") {
      return {
        label: "Dikomplain Pembeli",
        className: "bg-amber-50 text-amber-800 border-amber-300",
      };
    }
    if (dispute.status === "resolved_seller") {
      return {
        label: "Sengketa Selesai • Dana Diteruskan",
        className: "bg-[#e6f2ea] text-[#1f5c39] border-[#bfe0cc]",
      };
    }
    return {
      label: "Sengketa Selesai • Refund ke Pembeli",
      className: "bg-red-50 text-red-700 border-red-200",
    };
  };

  const filteredOrders = orders.filter((order) => {
    const matchTab =
      activeTab === "all"
        ? true
        : activeTab === "dispute"
        ? Boolean(order.dispute)
        : activeTab === "selesai"
        ? order.status === "selesai" && !isRefundedOrder(order)
        : order.status === activeTab;

    const inv = `INV-KK-${String(order.id).padStart(4, "0")}`.toLowerCase();
    const buyer = (order.user?.name || "").toLowerCase();
    const itemNames = order.items
      .map((i) => i.product?.name || "")
      .join(" ")
      .toLowerCase();
    const q = searchQuery.toLowerCase();
    return (
      matchTab &&
      (inv.includes(q) || buyer.includes(q) || itemNames.includes(q))
    );
  });

  const countByStatus = (st) =>
    orders.filter((o) =>
      st === "selesai"
        ? o.status === "selesai" && !isRefundedOrder(o)
        : o.status === st
    ).length;
  const disputeCount = orders.filter((o) => Boolean(o.dispute)).length;

  const avatarPath = currentUser?.avatar || shopInfo?.user?.avatar;
  const avatarUrl = avatarPath
    ? `https://lapaktani-backend.wasmer.app/storage/${avatarPath}`
    : null;
  const displayShopName =
    shopInfo?.shop_name || currentUser?.name || "Toko Bunga";

  const topLink = "hover:opacity-75 transition-opacity";
  const sideLink =
    "block px-3 py-2 rounded-[3px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";
  const actionBtn =
    "w-full sm:w-auto px-4 py-2 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#b8d9c7] text-white text-[13px] rounded-[3px] transition-colors";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] relative pb-14 md:pb-0">
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md md:w-auto transition-all duration-300 ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`px-5 py-2.5 rounded-[3px] shadow-lg text-[13px] text-center text-white ${
            toast.type === "success" ? "bg-[#222]" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      </div>

      {/* NOTIFIKASI PESANAN BARU */}
      <div
        className={`fixed top-16 md:top-24 right-3 md:right-6 z-50 transition-all duration-500 ${
          showNotification
            ? "translate-x-0 opacity-100"
            : "translate-x-32 opacity-0 pointer-events-none"
        }`}
      >
        <div className="bg-white px-4 md:px-5 py-3 md:py-3.5 rounded-[3px] shadow-xl border-l-4 border-[#2e7d4f]">
          <h4 className="font-semibold text-[14px] text-[#222]">
            Pesanan baru masuk
          </h4>
          <p className="text-[12px] text-[#777] mt-0.5">
            Segera cek daftar pesanan di bawah.
          </p>
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        {/* Mobile: header ringkas */}
        <div className="md:hidden px-3 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-base shrink-0"
              title="Kembali"
            >
              ←
            </Link>
            <span className="text-[16px] font-semibold truncate">
              Pesanan Masuk
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <NotificationBell />
            <Link
              to="/chat"
              className="p-1.5 text-white hover:opacity-85 transition-opacity"
              title="Chat"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </Link>
          </div>
        </div>

        {/* Desktop: menu atas */}
        <div className="hidden md:flex max-w-[1200px] mx-auto px-4 h-8 justify-between items-center text-[12px]">
          <div className="flex items-center gap-4">
            <Link to="/" className={topLink}>
              Beranda Pembeli
            </Link>
            <Link to="/manage-products" className={topLink}>
              Kelola Produk
            </Link>
            <Link to="/analytics" className={topLink}>
              Statistik Toko
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/profile" className={topLink}>
              {currentUser?.name || "Akun Seller"}
            </Link>
            <Link to="/chat" className={topLink}>
              Chat
            </Link>
            <button onClick={handleLogout} className={topLink}>
              Keluar
            </button>
          </div>
        </div>

        {/* Desktop: baris brand */}
        <div className="hidden md:flex max-w-[1200px] mx-auto px-4 py-3 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-[28px] font-bold tracking-tight leading-none"
            >
              KebunKita
            </Link>
            <span className="h-6 w-px bg-white/30"></span>
            <span className="text-[18px] text-white/90">Seller Centre</span>
          </div>

          <Link
            to="/"
            className="text-[13px] border border-white/50 hover:bg-white/10 px-4 py-1.5 rounded-[3px] transition-colors"
          >
            Lihat Toko
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-3 md:px-4 pt-3 md:pt-4">
        {/* MENU SELLER (HP/tablet) */}
        <nav className="lg:hidden bg-white rounded-[3px] border border-[#ececec] flex overflow-x-auto no-scrollbar px-1 mb-3">
          {[
            { to: "/manage-products", label: "Produk Saya" },
            { to: "/incoming-orders", label: "Pesanan Masuk" },
            { to: "/analytics", label: "Statistik Toko" },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors ${
                item.to === "/incoming-orders"
                  ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                  : "border-transparent text-[#555] hover:text-[#2e7d4f]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* SIDEBAR */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-[3px] border border-[#ececec] p-4 space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-[#efefef]">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayShopName}
                  className="w-11 h-11 rounded-full object-cover border border-[#ececec] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#e6f2ea] text-[#2e7d4f] font-semibold text-[16px] flex items-center justify-center shrink-0">
                  {displayShopName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-[14px] truncate">
                  {displayShopName}
                </div>
                <div className="text-[12px] text-[#2e7d4f]">
                  Penjual Terverifikasi
                </div>
              </div>
            </div>

            <div>
              <div className="text-[12px] text-[#999] mb-1.5 px-3">
                Pesanan & Performa
              </div>
              <div className="space-y-0.5">
                <Link
                  to="/incoming-orders"
                  className="px-3 py-2 rounded-[3px] bg-[#e6f2ea] text-[#2e7d4f] font-medium text-[13px] flex items-center justify-between"
                >
                  <span>Pesanan Masuk</span>
                  <span className="text-[11px] bg-[#2e7d4f] text-white px-2 leading-5 rounded-full">
                    {orders.length}
                  </span>
                </Link>
                <Link to="/analytics" className={sideLink}>
                  Data & Statistik Toko
                </Link>
                <Link to="/chat" className={sideLink}>
                  Chat Pembeli
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className="text-[12px] text-[#999] mb-1.5 px-3">Produk</div>
              <Link to="/manage-products" className={sideLink}>
                Produk Saya & Tambah Baru
              </Link>
            </div>
          </aside>

          {/* KONTEN UTAMA */}
          <div className="lg:col-span-9 space-y-3">
            <div className="bg-white rounded-[3px] border border-[#ececec] overflow-hidden">
              <div className="hidden md:block px-5 py-4 border-b border-[#efefef]">
                <h1 className="text-[18px] font-semibold">Pesanan Masuk</h1>
                <p className="text-[12px] text-[#777] mt-0.5">
                  Pantau pembayaran, kirim bunga dan tanaman hias, serta cek
                  bukti penerimaan pembeli
                </p>
              </div>

              <div className="flex border-b border-[#efefef] px-1 md:px-2 overflow-x-auto no-scrollbar">
                {[
                  { id: "all", label: `Semua (${orders.length})` },
                  {
                    id: "pending",
                    label: `Belum Bayar (${countByStatus("pending")})`,
                  },
                  {
                    id: "dibayar",
                    label: `Perlu Dikirim (${countByStatus("dibayar")})`,
                  },
                  {
                    id: "dikirim",
                    label: `Dikirim (${countByStatus("dikirim")})`,
                  },
                  {
                    id: "selesai",
                    label: `Selesai (${countByStatus("selesai")})`,
                  },
                  { id: "dispute", label: `Komplain (${disputeCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                        : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-3 md:p-4 bg-[#fafafa] flex flex-col sm:flex-row sm:items-center justify-between gap-2 md:gap-3">
                <div className="relative w-full sm:w-80">
                  <input
                    type="text"
                    placeholder="Cari No. Invoice, pembeli, atau produk..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] pl-9 pr-3 py-2 text-[13px] focus:outline-none"
                  />
                  <svg
                    className="w-4 h-4 text-[#aaa] absolute left-3 top-2.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>

                <span className="text-[12px] text-[#777] text-right sm:text-left">
                  Menampilkan {filteredOrders.length} pesanan
                </span>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-[3px] p-5 md:p-6 animate-pulse space-y-4"
                  >
                    <div className="h-5 bg-[#e9e9e9] rounded w-1/3"></div>
                    <div className="h-24 bg-[#e9e9e9] rounded w-full"></div>
                  </div>
                ))}
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-white py-14 md:py-16 px-4 text-center rounded-[3px] border border-[#ececec]">
                <h3 className="text-[15px] font-semibold mb-1">
                  {orders.length === 0
                    ? "Belum ada pesanan masuk"
                    : "Tidak ada pesanan pada filter ini"}
                </h3>
                <p className="text-[#777] text-[13px] max-w-sm mx-auto">
                  {orders.length === 0
                    ? "Terus rawat koleksi bungamu, pesanan dari pembeli akan segera muncul di sini."
                    : "Coba pilih tab status lain atau hapus kata kunci pencarian."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const buyerUserId = order.user_id || order.user?.id;
                  const disputeBadge = getDisputeBadge(order.dispute);
                  const isRefunded = isRefundedOrder(order);

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-[3px] border border-[#ececec] overflow-hidden"
                    >
                      <div className="bg-[#fafafa] px-3.5 md:px-5 py-3 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <div className="flex items-center gap-2 md:gap-2.5 flex-wrap min-w-0">
                          <div className="w-7 h-7 rounded-full bg-[#e6f2ea] text-[#2e7d4f] font-semibold text-[12px] flex items-center justify-center shrink-0">
                            {order.user?.name
                              ? order.user.name.charAt(0).toUpperCase()
                              : "P"}
                          </div>
                          <span className="font-medium text-[13px] truncate">
                            {order.user?.name || "Pembeli"}
                          </span>

                          {buyerUserId && (
                            <Link
                              to={`/chat/${buyerUserId}`}
                              className="px-2.5 py-1 border border-[#2e7d4f] text-[#2e7d4f] hover:bg-[#e6f2ea] text-[12px] rounded-[3px] transition-colors"
                            >
                              Chat Pembeli
                            </Link>
                          )}

                          <span className="text-[12px] text-[#888] w-full sm:w-auto">
                            {new Date(order.created_at).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </span>
                        </div>

                        <div className="flex items-center flex-wrap gap-2 ml-auto">
                          <span className="text-[12px] text-[#555]">
                            INV-KK-{String(order.id).padStart(4, "0")}
                          </span>
                          {disputeBadge && (
                            <span
                              className={`px-2.5 leading-5 rounded-[2px] border text-[11.5px] font-medium ${disputeBadge.className}`}
                            >
                              {disputeBadge.label}
                            </span>
                          )}
                          <span
                            className={`px-2.5 leading-5 rounded-[2px] border text-[12px] capitalize ${getStatusBadge(
                              order.status,
                              isRefunded
                            )}`}
                          >
                            {isRefunded ? "Direfund" : order.status}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 md:p-5 grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-5">
                        <div className="lg:col-span-7 divide-y divide-[#f0f0f0]">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={`https://lapaktani-backend.wasmer.app/storage/${item.product?.image}`}
                                  className="w-14 h-14 rounded-[3px] object-cover border border-[#ececec] shrink-0 bg-[#f0f0ee]"
                                  alt={item.product?.name}
                                />
                                <div className="min-w-0">
                                  <div className="text-[13px] truncate">
                                    {item.product?.name}
                                  </div>
                                  <div className="text-[12px] text-[#888] mt-0.5">
                                    {item.quantity} x Rp{" "}
                                    {Number(item.price).toLocaleString("id-ID")}
                                  </div>
                                </div>
                              </div>
                              <div className="text-[13px] shrink-0">
                                Rp{" "}
                                {(item.price * item.quantity).toLocaleString(
                                  "id-ID"
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="lg:col-span-5 bg-[#fafafa] p-3 md:p-3.5 rounded-[3px] border border-[#efefef] text-[12px] space-y-1.5">
                          <div className="flex items-center justify-between gap-2 font-medium text-[#444]">
                            <span>Alamat Pengiriman</span>
                            <span className="text-[#2e7d4f]">
                              {order.user?.phone}
                            </span>
                          </div>
                          <p className="text-[#666] leading-relaxed">
                            {order.user?.address}
                          </p>
                          <div className="pt-1 text-[#888]">
                            Pembayaran:{" "}
                            <span className="text-[#444]">
                              {order.payment_method === "tunai"
                                ? "Tunai (COD)"
                                : order.payment_provider}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* PANEL INFO KOMPLAIN & KEPUTUSAN ADMIN */}
                      {order.dispute && (
                        <div
                          className={`mx-3.5 md:mx-5 mb-3.5 md:mb-4 rounded-[3px] border p-3.5 md:p-4 flex flex-col sm:flex-row items-start justify-between gap-3.5 ${
                            order.dispute.status === "open"
                              ? "bg-amber-50/75 border-amber-200"
                              : order.dispute.status === "resolved_seller"
                              ? "bg-[#f2f8f4] border-[#cfe5d8]"
                              : "bg-red-50/75 border-red-200"
                          }`}
                        >
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-[13px] font-semibold ${
                                  order.dispute.status === "open"
                                    ? "text-amber-900"
                                    : order.dispute.status === "resolved_seller"
                                    ? "text-[#1b4d30]"
                                    : "text-red-800"
                                }`}
                              >
                                {order.dispute.status === "open" &&
                                  "Laporan Komplain Pembeli (Sedang Ditinjau Admin)"}
                                {order.dispute.status === "resolved_seller" &&
                                  "Keputusan Sengketa Admin: Dana Diteruskan ke Penjual"}
                                {order.dispute.status === "resolved_refund" &&
                                  "Keputusan Sengketa Admin: Dana Dikembalikan ke Pembeli"}
                              </span>
                            </div>

                            <div className="text-[12.5px] text-[#333]">
                              <span className="text-[#777]">
                                Alasan Komplain:
                              </span>{" "}
                              <strong className="font-medium">
                                {order.dispute.reason}
                              </strong>
                            </div>

                            {order.dispute.description && (
                              <p className="text-[12px] text-[#555] leading-relaxed">
                                Keterangan Pembeli: "{order.dispute.description}
                                "
                              </p>
                            )}

                            {order.dispute.admin_note && (
                              <div className="mt-1.5 bg-white/85 border border-[#e5e5e5] rounded-[3px] px-3 py-2 text-[12px] text-[#222]">
                                <span className="font-semibold text-[#2e7d4f]">
                                  Catatan Admin:
                                </span>{" "}
                                {order.dispute.admin_note}
                              </div>
                            )}

                            {order.dispute.evidence_image && (
                              <a
                                href={`https://lapaktani-backend.wasmer.app/storage/${order.dispute.evidence_image}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block text-[12px] text-[#2e7d4f] hover:underline pt-0.5"
                              >
                                Lihat foto bukti komplain pembeli
                              </a>
                            )}
                          </div>

                          {order.dispute.evidence_image && (
                            <a
                              href={`https://lapaktani-backend.wasmer.app/storage/${order.dispute.evidence_image}`}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0"
                              title="Klik untuk memperbesar foto bukti komplain"
                            >
                              <img
                                src={`https://lapaktani-backend.wasmer.app/storage/${order.dispute.evidence_image}`}
                                alt="Foto Bukti Komplain"
                                className="w-16 h-16 md:w-20 md:h-20 rounded-[3px] object-cover border border-[#dcdcdc] hover:opacity-90 bg-white"
                              />
                            </a>
                          )}
                        </div>
                      )}

                      {order.delivery_proof && (
                        <div className="mx-3.5 md:mx-5 mb-3.5 md:mb-4 bg-[#f2f8f4] border border-[#cfe5d8] rounded-[3px] p-3 md:p-3.5 flex items-center justify-between gap-3 md:gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="text-[13px] font-medium text-[#1b4d30]">
                              Bukti Tanaman Diterima oleh Pembeli
                            </div>
                            {order.delivery_note && (
                              <p className="text-[12px] text-[#555] italic">
                                "{order.delivery_note}"
                              </p>
                            )}
                            {order.received_at && (
                              <div className="text-[12px] text-[#888]">
                                Dikonfirmasi pada{" "}
                                {new Date(order.received_at).toLocaleString(
                                  "id-ID",
                                  {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </div>
                            )}
                            <a
                              href={`https://lapaktani-backend.wasmer.app/storage/${order.delivery_proof}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block text-[12px] text-[#2e7d4f] hover:underline pt-0.5"
                            >
                              Lihat foto ukuran penuh
                            </a>
                          </div>

                          <a
                            href={`https://lapaktani-backend.wasmer.app/storage/${order.delivery_proof}`}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0"
                            title="Klik untuk memperbesar foto bukti"
                          >
                            <img
                              src={`https://lapaktani-backend.wasmer.app/storage/${order.delivery_proof}`}
                              alt="Bukti Penerimaan Pembeli"
                              className="w-16 h-16 md:w-20 md:h-20 rounded-[3px] object-cover border border-[#cfe5d8] hover:opacity-90"
                            />
                          </a>
                        </div>
                      )}

                      <div className="px-3.5 md:px-5 py-3 md:py-3.5 border-t border-[#efefef] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                        <div className="text-[12px] text-[#777]">
                          {isRefunded ? (
                            "Sengketa selesai dengan pengembalian dana (refund) ke pembeli."
                          ) : (
                            <>
                              {order.status === "pending" &&
                                "Menunggu pembayaran dari pembeli."}
                              {order.status === "dibayar" &&
                                "Pembayaran diterima. Segera kemas & kirim pesanan."}
                              {order.status === "dikirim" &&
                                "Pesanan dalam perjalanan. Menunggu konfirmasi & foto bukti dari pembeli."}
                              {order.status === "selesai" &&
                                "Pesanan telah dikonfirmasi selesai."}
                            </>
                          )}
                        </div>

                        <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                          <div className="flex sm:block items-baseline justify-between sm:text-right">
                            <span className="text-[12px] text-[#888] sm:block">
                              Total Pesanan
                            </span>
                            <span
                              className={`text-[18px] font-semibold ${
                                isRefunded
                                  ? "text-red-600 line-through"
                                  : "text-[#2e7d4f]"
                              }`}
                            >
                              Rp{" "}
                              {Number(order.total_price).toLocaleString(
                                "id-ID"
                              )}
                            </span>
                          </div>

                          {order.status === "pending" && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(order.id, "dibayar")
                              }
                              disabled={updatingStatusId === order.id}
                              className={actionBtn}
                            >
                              {updatingStatusId === order.id
                                ? "Memproses..."
                                : "Konfirmasi Pembayaran"}
                            </button>
                          )}

                          {order.status === "dibayar" && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(order.id, "dikirim")
                              }
                              disabled={updatingStatusId === order.id}
                              className={actionBtn}
                            >
                              {updatingStatusId === order.id
                                ? "Memproses..."
                                : "Kirim Sekarang"}
                            </button>
                          )}

                          {order.status === "dikirim" && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(order.id, "selesai")
                              }
                              disabled={updatingStatusId === order.id}
                              className={actionBtn}
                            >
                              {updatingStatusId === order.id
                                ? "Memproses..."
                                : "Selesaikan Pesanan"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>

      {/* NAVIGASI BAWAH (HP) */}
      <MobileBottomNav />
    </div>
  );
}

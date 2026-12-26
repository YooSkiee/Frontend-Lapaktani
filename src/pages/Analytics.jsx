import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

export default function Analytics() {
  const [stats, setStats] = useState({
    total_revenue: 0,
    total_orders: 0,
    pending_orders: 0,
    recent_orders: [],
  });

  const [shopInfo, setShopInfo] = useState({
    shop_name: "",
    status: "approved",
    rejection_reason: "",
    bank_name: "",
    account_number: "",
    account_holder: "",
  });

  const [wallet, setWallet] = useState({
    commission_rate: 5,
    total_earned_net: 0,
    escrow_held_net: 0,
    total_commission: 0,
    withdrawn_approved: 0,
    withdrawn_pending: 0,
    available_balance: 0,
    min_withdraw: 100001,
    can_withdraw_now: false,
    next_withdraw_date: null,
    days_remaining: null,
    schedule_reason: "",
    payouts: [],
  });

  const [warnings, setWarnings] = useState([]);
  const [adminContactId, setAdminContactId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal & Form Tarik Saldo
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [bankForm, setBankForm] = useState({
    bank_name: "",
    account_number: "",
    account_holder: "",
  });
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const [previewProof, setPreviewProof] = useState(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() =>
    JSON.parse(localStorage.getItem("user"))
  );

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3500);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const fetchAllData = async () => {
    try {
      const [ordersRes, payoutsRes, userRes] = await Promise.all([
        fetch("https://lapaktani-backend.wasmer.app/api/farmer/orders", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch("https://lapaktani-backend.wasmer.app/api/farmer/payouts", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch("https://lapaktani-backend.wasmer.app/api/user", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
      ]);

      let activeUserId = currentUser?.id;
      if (userRes.ok) {
        const userData = await userRes.json();
        const u = userData.data || userData;
        activeUserId = u.id;
        setCurrentUser(u);
        localStorage.setItem("user", JSON.stringify(u));
      }

      const ordersResult = await ordersRes.json();
      if (ordersResult.success && Array.isArray(ordersResult.data)) {
        let calculatedRevenue = 0;
        let calculatedPending = 0;

        const myOrders = ordersResult.data
          .map((order) => {
            const myItems =
              order.items?.filter(
                (item) => item.product?.farmer_id === activeUserId
              ) || [];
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

        myOrders.forEach((order) => {
          if (order.status === "pending") {
            calculatedPending++;
          }
          calculatedRevenue += order.total_price;
        });

        setStats({
          total_revenue: calculatedRevenue,
          total_orders: myOrders.length,
          pending_orders: calculatedPending,
          recent_orders: myOrders.slice(0, 5),
        });
      }

      const payoutsResult = await payoutsRes.json();
      if (payoutsResult.success) {
        setShopInfo(payoutsResult.shop || {});
        setWallet((prev) => ({ ...prev, ...(payoutsResult.wallet || {}) }));
        setWarnings(
          payoutsResult.warnings || payoutsResult.shop_warnings || []
        );
        setAdminContactId(
          payoutsResult.admin_id || payoutsResult.admin?.id || null
        );
        setBankForm({
          bank_name: payoutsResult.shop?.bank_name || "",
          account_number: payoutsResult.shop?.account_number || "",
          account_holder: payoutsResult.shop?.account_holder || "",
        });
      }
    } catch (err) {
      console.error("Gagal memuat statistik & dompet:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [token]);

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    const numericAmount = Number(withdrawAmount);

    if (!numericAmount || numericAmount <= 100000) {
      showToast(
        "Minimal jumlah penarikan dana adalah di atas Rp 100.000.",
        "error"
      );
      return;
    }
    if (numericAmount > Number(wallet.available_balance)) {
      showToast("Nominal melebihi saldo siap ditarik.", "error");
      return;
    }
    if (!wallet.can_withdraw_now) {
      showToast(
        wallet.schedule_reason ||
          "Penarikan hanya dapat dilakukan 1 kali dalam seminggu.",
        "error"
      );
      return;
    }
    if (
      !bankForm.bank_name.trim() ||
      !bankForm.account_number.trim() ||
      !bankForm.account_holder.trim()
    ) {
      showToast("Lengkapi rekening tujuan terlebih dahulu.", "error");
      return;
    }

    setSubmittingPayout(true);
    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/farmer/payouts",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            amount: numericAmount,
            bank_name: bankForm.bank_name.trim(),
            account_number: bankForm.account_number.trim(),
            account_holder: bankForm.account_holder.trim(),
          }),
        }
      );

      const result = await res.json();
      if (res.ok && result.success) {
        showToast(
          result.message || "Pengajuan penarikan berhasil dikirim!",
          "success"
        );
        setWithdrawModal(false);
        setWithdrawAmount("");
        fetchAllData();
      } else {
        const firstErr = result.errors
          ? Object.values(result.errors)[0][0]
          : null;
        showToast(
          firstErr || result.message || "Gagal mengajukan penarikan dana.",
          "error"
        );
      }
    } catch (err) {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setSubmittingPayout(false);
    }
  };

  const getStatusBadge = (status) => {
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

  const formatDate = (d) =>
    new Date(d).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const avatarPath = currentUser?.avatar || shopInfo?.user?.avatar;
  const avatarUrl = avatarPath
    ? `https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${avatarPath}`
    : null;
  const displayShopName =
    shopInfo?.shop_name || currentUser?.name || "Toko Bunga";

  const activeWarnings = warnings.filter((w) => !w.is_resolved);
  const highestWarning =
    activeWarnings.find((w) => w.level === "blocked") ||
    activeWarnings.find((w) => w.level === "sp2") ||
    activeWarnings.find((w) => w.level === "sp1") ||
    null;

  const isSuspended =
    shopInfo?.status === "suspended" || highestWarning?.level === "blocked";
  const adminChatPath = adminContactId ? `/chat/${adminContactId}` : "/chat";
  const hasBankAccount = Boolean(
    shopInfo?.bank_name && shopInfo?.account_number && shopInfo?.account_holder
  );
  const hasEnoughBalance = Number(wallet.available_balance) > 100000;
  const canOpenWithdraw =
    !isSuspended &&
    hasBankAccount &&
    hasEnoughBalance &&
    Boolean(wallet.can_withdraw_now);

  const topLink = "hover:opacity-75 transition-opacity";
  const sideLink =
    "block px-3 py-2 rounded-[3px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-14 md:pb-0">
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md transition-all duration-300 ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`px-4 py-2.5 rounded-[3px] shadow-lg text-[13px] text-center text-white ${
            toast.type === "success" ? "bg-[#222]" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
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
              Statistik & Saldo Toko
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

        <div className="hidden md:flex max-w-[1200px] mx-auto px-4 h-8 justify-between items-center text-[12px]">
          <div className="flex items-center gap-4">
            <Link to="/" className={topLink}>
              Beranda Pembeli
            </Link>
            <Link to="/manage-products" className={topLink}>
              Kelola Produk
            </Link>
            <Link to="/incoming-orders" className={topLink}>
              Pesanan Masuk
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
        <nav className="lg:hidden bg-white rounded-[3px] border border-[#ececec] flex overflow-x-auto no-scrollbar px-1 mb-3">
          {[
            { to: "/manage-products", label: "Produk Saya" },
            { to: "/incoming-orders", label: "Pesanan Masuk" },
            { to: "/analytics", label: "Statistik & Saldo" },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors ${
                item.to === "/analytics"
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
                {isSuspended ? (
                  <div className="text-[12px] text-red-600 font-semibold">
                    Toko Diblokir Sementara
                  </div>
                ) : highestWarning ? (
                  <div className="text-[12px] text-amber-600 font-semibold">
                    Peringatan Aktif ({highestWarning.level?.toUpperCase()})
                  </div>
                ) : (
                  <div className="text-[12px] text-[#2e7d4f]">
                    Penjual Terverifikasi
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="text-[12px] text-[#999] mb-1.5 px-3">
                Pesanan & Performa
              </div>
              <div className="space-y-0.5">
                <Link to="/incoming-orders" className={sideLink}>
                  Pesanan Masuk
                </Link>
                <Link
                  to="/analytics"
                  className="block px-3 py-2 rounded-[3px] bg-[#e6f2ea] text-[#2e7d4f] font-medium text-[13px]"
                >
                  Statistik & Saldo Toko
                </Link>
                <Link to="/chat" className={sideLink}>
                  Chat Pembeli
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className="text-[12px] text-[#999] mb-1.5 px-3">
                Produk & Rekening
              </div>
              <div className="space-y-0.5">
                <Link to="/manage-products" className={sideLink}>
                  Produk Saya & Rekening Toko
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className="text-[12px] text-[#999] mb-1.5 px-3">
                Bantuan Platform
              </div>
              <Link
                to={adminChatPath}
                className="flex items-center justify-between px-3 py-2 rounded-[3px] text-[13px] text-[#444] hover:bg-[#f4f9f6] hover:text-[#2e7d4f] transition-colors"
              >
                <span>Hubungi Admin KebunKita</span>
                <span className="text-[11px] text-[#2e7d4f] font-medium">
                  Chat →
                </span>
              </Link>
            </div>
          </aside>

          {/* KONTEN UTAMA */}
          <div className="lg:col-span-9 space-y-4 min-w-0">
            <div className="hidden md:block bg-white rounded-[3px] border border-[#ececec] px-5 py-4">
              <h1 className="text-[18px] font-semibold">
                Statistik & Pencairan Saldo Toko
              </h1>
              <p className="text-[12px] text-[#777] mt-0.5">
                Kelola pendapatan bersih penjualan (setelah potongan komisi{" "}
                {wallet.commission_rate}%) dan tarik dana ke rekeningmu
              </p>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className="bg-white rounded-[3px] border border-[#ececec] h-40 animate-pulse"></div>
                <div className="grid grid-cols-3 gap-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="bg-white rounded-[3px] border border-[#ececec] h-28 animate-pulse"
                    ></div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* BANNER STATUS PERINGATAN SP1 / SP2 / PEMBLOKIRAN TOKO */}
                {(isSuspended || highestWarning) && (
                  <div
                    className={`rounded-[3px] border p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isSuspended
                        ? "bg-red-50 border-red-300 text-red-950"
                        : highestWarning?.level === "sp2"
                        ? "bg-amber-50 border-amber-400 text-amber-950"
                        : "bg-amber-50/80 border-amber-300 text-amber-950"
                    }`}
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 text-[11px] font-bold uppercase rounded-[3px] ${
                            isSuspended
                              ? "bg-red-600 text-white"
                              : highestWarning?.level === "sp2"
                              ? "bg-amber-600 text-white"
                              : "bg-amber-500 text-white"
                          }`}
                        >
                          {isSuspended
                            ? "TOKO DIBLOKIR SEMENTARA"
                            : highestWarning?.level === "sp2"
                            ? "SURAT PERINGATAN 2 (SP2)"
                            : "SURAT PERINGATAN 1 (SP1)"}
                        </span>

                        {highestWarning?.product?.name && (
                          <span className="text-[12px] font-medium opacity-85">
                            Produk:{" "}
                            <strong>{highestWarning.product.name}</strong> (
                            {highestWarning.average_rating} ★ /{" "}
                            {highestWarning.transaction_count} transaksi)
                          </span>
                        )}
                      </div>

                      <p className="text-[13px] leading-relaxed">
                        {highestWarning?.message ||
                          shopInfo?.rejection_reason ||
                          "Toko Anda dinonaktifkan sementara oleh sistem karena rata-rata rating produk berada di bawah standar kualitas KebunKita."}
                      </p>
                    </div>

                    <Link
                      to={adminChatPath}
                      className={`px-4 py-2.5 text-[13px] font-semibold rounded-[3px] text-white text-center shrink-0 transition-colors ${
                        isSuspended
                          ? "bg-red-600 hover:bg-red-700"
                          : "bg-amber-600 hover:bg-amber-700"
                      }`}
                    >
                      Hubungi Admin Sekarang
                    </Link>
                  </div>
                )}

                {/* KARTU UTAMA: DOMPET TOKO & PENARIKAN SALDO */}
                <div className="bg-white rounded-[3px] border border-[#ececec] p-4 md:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#efefef]">
                    <div className="space-y-1">
                      <div className="text-[12.5px] text-[#777] font-medium">
                        Saldo Aktif Siap Ditarik
                      </div>
                      <div className="text-[28px] font-bold text-[#2e7d4f] leading-none">
                        Rp{" "}
                        {Math.floor(
                          Number(wallet.available_balance || 0)
                        ).toLocaleString("id-ID")}
                      </div>
                      <p className="text-[12px] text-[#888]">
                        Dana dari pesanan berstatus <strong>Selesai</strong>{" "}
                        setelah dipotong komisi platform{" "}
                        {wallet.commission_rate}%
                      </p>
                      <p className="text-[11.5px] text-[#2e7d4f] font-medium">
                        Ketentuan penarikan: Nominal di atas{" "}
                        <strong>Rp 100.000</strong> & maksimal{" "}
                        <strong>1 kali dalam seminggu</strong> (7 hari setelah
                        pendaftaran rekening / penarikan terakhir).
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!canOpenWithdraw}
                      onClick={() => {
                        setWithdrawAmount(
                          String(
                            Math.floor(Number(wallet.available_balance || 0))
                          )
                        );
                        setWithdrawModal(true);
                      }}
                      className="px-5 py-2.5 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13.5px] font-medium rounded-[3px] transition-colors shrink-0"
                    >
                      {isSuspended
                        ? "Penarikan Ditangguhkan"
                        : "Tarik Dana ke Rekening"}
                    </button>
                  </div>

                  {/* INFO STATUS JADWAL / SYARAT PENARIKAN JIKA BELUM BISA TARIK */}
                  {!isSuspended &&
                    (!hasBankAccount ||
                      !wallet.can_withdraw_now ||
                      !hasEnoughBalance) && (
                      <div className="bg-[#f8faf9] border border-[#dcebe2] rounded-[3px] px-4 py-3 text-[12.5px] text-[#333] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          {!hasBankAccount ? (
                            <span>
                              Rekening tujuan belum diatur. Silakan daftarkan
                              rekening terlebih dahulu di menu{" "}
                              <strong>Rekening Toko</strong>.
                            </span>
                          ) : !wallet.can_withdraw_now ? (
                            <span>
                              <strong>Jadwal Penarikan Mingguan:</strong>{" "}
                              {wallet.schedule_reason}
                            </span>
                          ) : (
                            <span>
                              Saldo aktif harus{" "}
                              <strong>di atas Rp 100.000</strong> untuk dapat
                              mengajukan penarikan dana.
                            </span>
                          )}
                        </div>

                        {!hasBankAccount && (
                          <Link
                            to="/manage-products"
                            className="text-[#2e7d4f] font-semibold hover:underline shrink-0"
                          >
                            Atur Rekening Toko →
                          </Link>
                        )}
                      </div>
                    )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[3px] p-3">
                      <div className="text-[11.5px] text-[#777]">
                        Dana Tertahan (Escrow)
                      </div>
                      <div className="font-semibold text-[#222] mt-1">
                        Rp{" "}
                        {Math.floor(
                          Number(wallet.escrow_held_net || 0)
                        ).toLocaleString("id-ID")}
                      </div>
                      <div className="text-[11px] text-[#999] mt-0.5">
                        Pesanan berjalan / sengketa
                      </div>
                    </div>

                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[3px] p-3">
                      <div className="text-[11.5px] text-[#777]">
                        Sedang Diproses Admin
                      </div>
                      <div className="font-semibold text-amber-700 mt-1">
                        Rp{" "}
                        {Math.floor(
                          Number(wallet.withdrawn_pending || 0)
                        ).toLocaleString("id-ID")}
                      </div>
                      <div className="text-[11px] text-[#999] mt-0.5">
                        Menunggu transfer
                      </div>
                    </div>

                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[3px] p-3">
                      <div className="text-[11.5px] text-[#777]">
                        Sudah Dicairkan
                      </div>
                      <div className="font-semibold text-[#2e7d4f] mt-1">
                        Rp{" "}
                        {Math.floor(
                          Number(wallet.withdrawn_approved || 0)
                        ).toLocaleString("id-ID")}
                      </div>
                      <div className="text-[11px] text-[#999] mt-0.5">
                        Total diterima toko
                      </div>
                    </div>

                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[3px] p-3">
                      <div className="text-[11.5px] text-[#777]">
                        Rekening Tujuan
                      </div>
                      <div className="font-semibold text-[#222] mt-1 truncate">
                        {shopInfo.bank_name
                          ? `${shopInfo.bank_name} • ${shopInfo.account_number}`
                          : "Belum diatur"}
                      </div>
                      <div className="text-[11px] text-[#999] mt-0.5 truncate">
                        {shopInfo.account_holder || (
                          <Link
                            to="/manage-products"
                            className="text-[#2e7d4f] hover:underline"
                          >
                            Atur di Rekening Toko
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* KARTU STATISTIK PERFORMA */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="col-span-2 md:col-span-1 bg-white rounded-[3px] border border-[#ececec] p-4 md:p-5">
                    <div className="text-[13px] text-[#777]">
                      Omzet Kotor Toko
                    </div>
                    <div className="text-[22px] font-semibold text-[#c2336f] mt-1.5">
                      Rp{" "}
                      {Math.floor(
                        Number(stats.total_revenue || 0)
                      ).toLocaleString("id-ID")}
                    </div>
                    <div className="text-[12px] text-[#999] mt-1">
                      Sebelum potongan komisi
                    </div>
                  </div>

                  <div className="bg-white rounded-[3px] border border-[#ececec] p-4 md:p-5">
                    <div className="text-[13px] text-[#777]">Total Pesanan</div>
                    <div className="text-[22px] font-semibold mt-1.5">
                      {stats.total_orders}{" "}
                      <span className="text-[13px] font-normal text-[#999]">
                        transaksi
                      </span>
                    </div>
                    <div className="text-[12px] text-[#999] mt-1">
                      Seluruh pesanan masuk
                    </div>
                  </div>

                  <div className="bg-white rounded-[3px] border border-[#ececec] p-4 md:p-5">
                    <div className="text-[13px] text-[#777]">Belum Dibayar</div>
                    <div className="text-[22px] font-semibold mt-1.5">
                      {stats.pending_orders}{" "}
                      <span className="text-[13px] font-normal text-[#999]">
                        pesanan
                      </span>
                    </div>
                    <div className="text-[12px] text-[#999] mt-1">
                      Menunggu pembayaran
                    </div>
                  </div>
                </div>

                {/* RIWAYAT SURAT PERINGATAN & PEMULIHAN */}
                {warnings.length > 0 && (
                  <div className="bg-white rounded-[3px] border border-[#ececec] overflow-hidden">
                    <div className="px-4 md:px-5 py-3.5 md:py-4 border-b border-[#efefef] flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-[15px] font-semibold">
                          Riwayat Evaluasi Rating & Peringatan Toko
                        </h2>
                        <p className="text-[12px] text-[#777] mt-0.5">
                          Catatan SP1, SP2, atau pemblokiran otomatis
                          berdasarkan ulasan pembeli
                        </p>
                      </div>
                      <Link
                        to={adminChatPath}
                        className="text-[12.5px] font-medium text-[#2e7d4f] hover:underline shrink-0"
                      >
                        Chat Admin →
                      </Link>
                    </div>

                    <div className="divide-y divide-[#f0f0f0]">
                      {warnings.map((w) => (
                        <div key={w.id} className="p-4 md:px-5 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 text-[10.5px] font-bold uppercase rounded-[2px] ${
                                w.level === "blocked"
                                  ? "bg-red-600 text-white"
                                  : w.level === "sp2"
                                  ? "bg-amber-600 text-white"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {w.level === "blocked"
                                ? "Diblokir"
                                : w.level?.toUpperCase()}
                            </span>
                            <span className="text-[13px] font-semibold text-[#222]">
                              {w.product?.name || "Produk Toko"} (
                              {w.average_rating} ★ • {w.transaction_count} trx)
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[10.5px] rounded-[2px] border font-medium ${
                                w.is_resolved
                                  ? "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                                  : "bg-red-50 text-red-600 border-red-200"
                              }`}
                            >
                              {w.is_resolved ? "Sudah Dipulihkan" : "Aktif"}
                            </span>
                          </div>
                          <p className="text-[12.5px] text-[#444] leading-relaxed">
                            {w.message}
                          </p>
                          {w.admin_note && (
                            <div className="text-[12px] text-[#2e7d4f] bg-[#f4f9f6] border border-[#cde5d6] rounded-[3px] px-3 py-1.5">
                              Catatan Admin: {w.admin_note}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RIWAYAT PENARIKAN DANA */}
                <div className="bg-white rounded-[3px] border border-[#ececec] overflow-hidden">
                  <div className="px-4 md:px-5 py-3.5 md:py-4 border-b border-[#efefef]">
                    <h2 className="text-[15px] font-semibold">
                      Riwayat Pencairan Dana
                    </h2>
                    <p className="text-[12px] text-[#777] mt-0.5">
                      Status transfer pendapatan dari Admin KebunKita ke
                      rekeningmu
                    </p>
                  </div>

                  {!wallet.payouts || wallet.payouts.length === 0 ? (
                    <div className="py-10 px-4 text-center text-[13px] text-[#777]">
                      Belum ada riwayat penarikan dana.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#f0f0f0]">
                      {wallet.payouts.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 md:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[14px] text-[#222]">
                                Rp{" "}
                                {Math.floor(Number(p.amount)).toLocaleString(
                                  "id-ID"
                                )}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[11px] rounded-[2px] border font-medium ${
                                  p.status === "approved"
                                    ? "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                                    : p.status === "pending"
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-red-50 text-red-600 border-red-200"
                                }`}
                              >
                                {p.status === "approved"
                                  ? "Sudah Ditransfer"
                                  : p.status === "pending"
                                  ? "Menunggu Transfer Admin"
                                  : "Ditolak"}
                              </span>
                            </div>
                            <div className="text-[12.5px] text-[#555]">
                              Tujuan: <strong>{p.bank_name}</strong> •{" "}
                              {p.account_number} (a.n {p.account_holder})
                            </div>
                            <div className="text-[11.5px] text-[#888]">
                              Diajukan pada {formatDate(p.created_at)}
                            </div>
                            {p.admin_note && (
                              <div className="text-[12px] text-[#2e7d4f]">
                                Catatan Admin: {p.admin_note}
                              </div>
                            )}
                          </div>

                          {p.transfer_proof && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewProof(
                                  `https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${p.transfer_proof}`
                                )
                              }
                              className="px-3.5 py-1.5 border border-[#d0d0d0] hover:border-[#2e7d4f] text-[12px] text-[#2e7d4f] rounded-[3px] shrink-0"
                            >
                              Lihat Bukti Transfer
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 5 TRANSAKSI TERAKHIR */}
                <div className="bg-white rounded-[3px] border border-[#ececec] overflow-hidden">
                  <div className="px-4 md:px-5 py-3.5 md:py-4 border-b border-[#efefef] flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold">
                        5 Transaksi Terakhir
                      </h2>
                      <p className="text-[12px] text-[#777] mt-0.5">
                        Pesanan terbaru dari pembeli
                      </p>
                    </div>
                    <Link
                      to="/incoming-orders"
                      className="text-[13px] text-[#2e7d4f] hover:underline shrink-0"
                    >
                      Lihat semua
                    </Link>
                  </div>

                  {stats.recent_orders.length === 0 ? (
                    <div className="py-14 md:py-16 px-4 text-center text-[13px] text-[#777]">
                      Belum ada transaksi.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse whitespace-nowrap">
                        <thead>
                          <tr className="bg-[#fafafa] text-[#777] text-[12px] border-b border-[#efefef]">
                            <th className="px-5 py-3 font-medium">
                              No. Invoice
                            </th>
                            <th className="px-5 py-3 font-medium">Pembeli</th>
                            <th className="px-5 py-3 font-medium">Tanggal</th>
                            <th className="px-5 py-3 font-medium">Status</th>
                            <th className="px-5 py-3 font-medium text-right">
                              Tagihan Anda
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f0f0] text-[13px]">
                          {stats.recent_orders.map((order) => (
                            <tr key={order.id} className="hover:bg-[#fafafa]">
                              <td className="px-5 py-3.5 font-medium">
                                INV-KK-{String(order.id).padStart(4, "0")}
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-7 h-7 rounded-full bg-[#e6f2ea] text-[#2e7d4f] font-semibold text-[12px] flex items-center justify-center shrink-0">
                                    {order.user?.name
                                      ? order.user.name.charAt(0).toUpperCase()
                                      : "?"}
                                  </div>
                                  <span>{order.user?.name || "Pembeli"}</span>
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-[#777]">
                                {formatDate(order.created_at)}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`px-2.5 leading-5 inline-block rounded-[2px] border text-[12px] capitalize ${getStatusBadge(
                                    order.status
                                  )}`}
                                >
                                  {order.status}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right font-medium">
                                Rp{" "}
                                {Math.floor(
                                  Number(order.total_price || 0)
                                ).toLocaleString("id-ID")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* MODAL AJUKAN PENARIKAN DANA */}
      {withdrawModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRequestPayout}
            className="bg-white rounded-[4px] max-w-md w-full p-5 md:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#efefef] pb-3">
              <h3 className="text-[16px] font-semibold">
                Ajukan Penarikan Saldo
              </h3>
              <span className="text-[12px] text-[#2e7d4f] font-medium">
                Maks: Rp{" "}
                {Math.floor(
                  Number(wallet.available_balance || 0)
                ).toLocaleString("id-ID")}
              </span>
            </div>

            <div className="bg-[#f8faf9] border border-[#dcebe2] rounded-[3px] p-3 text-[12.5px] space-y-1">
              <div className="text-[#666]">Rekening Pencairan Terdaftar:</div>
              <div className="font-semibold text-[#222]">
                {bankForm.bank_name} •{" "}
                <span className="font-mono">{bankForm.account_number}</span>
              </div>
              <div className="text-[#555]">
                a.n. <strong>{bankForm.account_holder}</strong>
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] text-[#555] mb-1">
                Nominal Penarikan (Wajib di atas Rp 100.000)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="100001"
                  max={Math.floor(Number(wallet.available_balance || 0))}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Contoh: 150000"
                  className="w-full px-3.5 py-2 border border-[#d0d0d0] focus:border-[#2e7d4f] rounded-[3px] text-[13.5px] font-semibold focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setWithdrawAmount(
                      String(Math.floor(Number(wallet.available_balance || 0)))
                    )
                  }
                  className="px-3 py-2 bg-[#e6f2ea] text-[#2e7d4f] text-[12px] font-medium rounded-[3px] shrink-0"
                >
                  Tarik Semua
                </button>
              </div>
              <p className="text-[11px] text-[#888] mt-1">
                Penarikan hanya dapat dilakukan 1 kali dalam seminggu (7 hari).
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWithdrawModal(false)}
                className="px-4 py-2 border border-[#d0d0d0] text-[13px] text-[#555] rounded-[3px]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingPayout}
                className="px-4 py-2 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13px] font-medium rounded-[3px]"
              >
                {submittingPayout ? "Mengirim..." : "Ajukan Pencairan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL BUKTI TRANSFER */}
      {previewProof && (
        <div
          onClick={() => setPreviewProof(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            className="max-w-lg w-full bg-white p-3 rounded-[4px]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewProof}
              alt="Bukti Transfer Admin"
              className="w-full max-h-[75vh] object-contain"
            />
            <div className="pt-2.5 text-right">
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="px-4 py-1.5 border border-[#d0d0d0] text-[13px] rounded-[3px]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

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

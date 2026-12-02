import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const [activeTab, setActiveTab] = useState("shops");
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    total_users: 0,
    active_shops: 0,
    pending_shops: 0,
    total_products: 0,
    total_orders: 0,
    gross_gmv: 0,
    refunded_gmv: 0,
    held_dispute_gmv: 0,
    total_gmv: 0,
    commission_rate: 5,
    gross_commission: 0,
    refunded_commission: 0,
    held_dispute_commission: 0,
    total_commission: 0,
    open_disputes: 0,
    refund_count: 0,
    pending_payouts: 0,
    total_paid_out: 0,
  });

  const [shops, setShops] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [commissionOrders, setCommissionOrders] = useState([]);
  const [financialLogs, setFinancialLogs] = useState([]);
  const [productHealth, setProductHealth] = useState([]);

  // Filter & Pencarian pada Tab Daftar & Verifikasi Toko
  const [shopFilter, setShopFilter] = useState("all");
  const [shopSearch, setShopSearch] = useState("");

  // State tampilan per toko -> rincian invoice pembeli pada toko terpilih
  const [selectedCommissionShop, setSelectedCommissionShop] = useState(null);
  const [reportFilter, setReportFilter] = useState("all");
  const [expandedRatingShop, setExpandedRatingShop] = useState(null);

  // Form Komisi Platform
  const [commissionInput, setCommissionInput] = useState("5");
  const [savingCommission, setSavingCommission] = useState(false);

  // Modal Tolak Toko
  const [rejectModal, setRejectModal] = useState({ show: false, shop: null });
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingAction, setProcessingAction] = useState(false);

  // Modal Selesaikan Laporan Komplain Pembeli
  const [disputeModal, setDisputeModal] = useState({
    show: false,
    dispute: null,
  });
  const [disputeDecision, setDisputeDecision] = useState("resolved_refund");
  const [adminNote, setAdminNote] = useState("");

  // Modal Proses Pencairan Dana Penjual
  const [payoutModal, setPayoutModal] = useState({
    show: false,
    payout: null,
    action: "approve",
  });
  const [payoutNote, setPayoutNote] = useState("");
  const [payoutProofFile, setPayoutProofFile] = useState(null);

  // Modal Pratinjau Dokumen
  const [previewImage, setPreviewImage] = useState(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3200);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const fetchDashboard = async () => {
    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/admin/dashboard",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (res.status === 403 || res.status === 401) {
        showToast(
          "Akses ditolak. Halaman ini khusus Admin KebunKita.",
          "error"
        );
        setTimeout(() => navigate("/"), 1500);
        return;
      }

      const result = await res.json();
      if (result.success) {
        setStats((prev) => ({ ...prev, ...(result.stats || {}) }));
        setShops(result.shops || []);
        setUsers(result.users || []);
        setProducts(result.products || []);
        setDisputes(result.disputes || []);
        setPayouts(result.payouts || []);
        setCommissionOrders(result.commission_orders || []);
        setFinancialLogs(result.financial_logs || []);
        setProductHealth(result.product_health || []);
        setCommissionInput(String(result.stats?.commission_rate ?? 5));
      }
    } catch (err) {
      console.error("Gagal memuat dashboard admin:", err);
      showToast("Gagal memuat data dashboard admin.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (user && user.role !== "admin") {
      navigate("/");
      return;
    }
    fetchDashboard();
  }, [token]);

  // 1. Setujui / Aktifkan Toko
  const handleApproveShop = async (shop) => {
    if (!window.confirm(`Setujui / aktifkan toko "${shop.shop_name}"?`)) return;
    setProcessingAction(true);
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/admin/shops/${shop.id}/approve`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(result.message || "Toko berhasil diaktifkan!", "success");
        fetchDashboard();
      } else {
        showToast(result.message || "Gagal mengaktifkan toko.", "error");
      }
    } catch (err) {
      showToast("Kesalahan jaringan saat mengaktifkan toko.", "error");
    } finally {
      setProcessingAction(false);
    }
  };

  // 2. Tolak Toko
  const handleRejectShop = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      showToast("Alasan penolakan wajib diisi!", "error");
      return;
    }
    setProcessingAction(true);
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/admin/shops/${rejectModal.shop.id}/reject`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ rejection_reason: rejectionReason.trim() }),
        }
      );
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(result.message || "Pengajuan toko ditolak.", "success");
        setRejectModal({ show: false, shop: null });
        setRejectionReason("");
        fetchDashboard();
      } else {
        showToast(result.message || "Gagal menolak toko.", "error");
      }
    } catch (err) {
      showToast("Kesalahan jaringan saat menolak toko.", "error");
    } finally {
      setProcessingAction(false);
    }
  };

  // 3. Moderasi: Hapus Produk
  const handleDeleteProduct = async (product) => {
    if (
      !window.confirm(
        `Hapus produk "${product.name}" secara permanen karena melanggar ketentuan?`
      )
    )
      return;
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/admin/products/${product.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(result.message || "Produk berhasil dihapus.", "success");
        fetchDashboard();
      } else {
        showToast(result.message || "Gagal menghapus produk.", "error");
      }
    } catch (err) {
      showToast("Kesalahan koneksi saat menghapus produk.", "error");
    }
  };

  // 4. Ubah Persentase Komisi
  const handleUpdateCommission = async (e) => {
    e.preventDefault();
    setSavingCommission(true);
    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/admin/commission",
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ commission_rate: Number(commissionInput) }),
        }
      );
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(result.message || "Tarif komisi diperbarui!", "success");
        fetchDashboard();
      } else {
        showToast(result.message || "Gagal memperbarui komisi.", "error");
      }
    } catch (err) {
      showToast("Kesalahan koneksi ke server.", "error");
    } finally {
      setSavingCommission(false);
    }
  };

  // 5. Selesaikan Laporan Komplain Pembeli
  const handleResolveDispute = async (e) => {
    e.preventDefault();
    if (!adminNote.trim()) {
      showToast("Catatan keputusan Admin wajib diisi!", "error");
      return;
    }
    setProcessingAction(true);
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/admin/disputes/${disputeModal.dispute.id}/resolve`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            decision: disputeDecision,
            admin_note: adminNote.trim(),
          }),
        }
      );
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(
          result.message || "Laporan komplain pembeli berhasil diselesaikan!",
          "success"
        );
        setDisputeModal({ show: false, dispute: null });
        setAdminNote("");
        fetchDashboard();
      } else {
        showToast(
          result.message || "Gagal menyelesaikan laporan komplain pembeli.",
          "error"
        );
      }
    } catch (err) {
      showToast(
        "Kesalahan koneksi saat memproses laporan komplain pembeli.",
        "error"
      );
    } finally {
      setProcessingAction(false);
    }
  };

  // 6. Proses Pencairan Dana Penjual (Setujui Transfer / Tolak)
  const handleProcessPayout = async (e) => {
    e.preventDefault();
    if (payoutModal.action === "reject" && !payoutNote.trim()) {
      showToast("Alasan penolakan wajib diisi!", "error");
      return;
    }

    setProcessingAction(true);
    try {
      if (payoutModal.action === "approve") {
        const formData = new FormData();
        if (payoutProofFile) formData.append("transfer_proof", payoutProofFile);
        if (payoutNote.trim()) formData.append("admin_note", payoutNote.trim());

        const res = await fetch(
          `https://lapaktani-backend.wasmer.app/api/admin/payouts/${payoutModal.payout.id}/approve`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
            body: formData,
          }
        );
        const result = await res.json();
        if (res.ok && result.success) {
          showToast(
            result.message || "Transfer pencairan dikonfirmasi!",
            "success"
          );
          setPayoutModal({ show: false, payout: null, action: "approve" });
          setPayoutNote("");
          setPayoutProofFile(null);
          fetchDashboard();
        } else {
          showToast(result.message || "Gagal memproses pencairan.", "error");
        }
      } else {
        const res = await fetch(
          `https://lapaktani-backend.wasmer.app/api/admin/payouts/${payoutModal.payout.id}/reject`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({ admin_note: payoutNote.trim() }),
          }
        );
        const result = await res.json();
        if (res.ok && result.success) {
          showToast(
            result.message || "Pengajuan penarikan ditolak.",
            "success"
          );
          setPayoutModal({ show: false, payout: null, action: "approve" });
          setPayoutNote("");
          fetchDashboard();
        } else {
          showToast(result.message || "Gagal menolak pengajuan.", "error");
        }
      }
    } catch (err) {
      showToast("Kesalahan jaringan saat memproses pencairan.", "error");
    } finally {
      setProcessingAction(false);
    }
  };

  // Hitung jumlah produk per toko untuk ditampilkan di kartu toko
  const shopProductCounts = products.reduce((acc, p) => {
    if (p.shop_id) {
      const key = String(p.shop_id);
      acc[key] = (acc[key] || 0) + 1;
    }
    return acc;
  }, {});

  // Filter daftar toko
  const filteredShops = shops.filter((shop) => {
    const matchStatus = shopFilter === "all" || shop.status === shopFilter;
    const keyword = shopSearch.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      (shop.shop_name || "").toLowerCase().includes(keyword) ||
      (shop.user?.name || "").toLowerCase().includes(keyword) ||
      (shop.address || "").toLowerCase().includes(keyword);
    return matchStatus && matchKeyword;
  });

  // Rekap Jumlah Rating & Ulasan Semua Produk per Toko
  const shopRatingsSummary = (() => {
    const healthByProductId = new Map();
    for (const h of productHealth) {
      healthByProductId.set(Number(h.product_id), h);
    }

    const shopMap = new Map();

    for (const s of shops) {
      const key = String(s.id);
      shopMap.set(key, {
        shopKey: key,
        shopName: s.shop_name,
        ownerName: s.user?.name || "-",
        sellerId: s.user_id,
        status: s.status,
        totalProducts: 0,
        ratedProductsCount: 0,
        totalReviews: 0,
        weightedRatingSum: 0,
        averageRating: 0,
        productsList: [],
      });
    }

    for (const p of products) {
      const shopIdKey = p.shop_id ? String(p.shop_id) : null;
      const shopNameFallback =
        p.shop?.shop_name || p.farmer?.name || "Toko KebunKita";
      const key = shopIdKey || shopNameFallback;

      if (!shopMap.has(key)) {
        shopMap.set(key, {
          shopKey: key,
          shopName: shopNameFallback,
          ownerName: p.farmer?.name || "-",
          sellerId: p.farmer_id || p.user_id || null,
          status: "approved",
          totalProducts: 0,
          ratedProductsCount: 0,
          totalReviews: 0,
          weightedRatingSum: 0,
          averageRating: 0,
          productsList: [],
        });
      }

      const entry = shopMap.get(key);
      const h = healthByProductId.get(Number(p.id));
      const revCount = Number(h?.review_count ?? p.reviews_count ?? 0);
      const avgRate = Number(h?.average_rating ?? p.average_rating ?? 0);

      entry.totalProducts += 1;
      if (revCount > 0) {
        entry.ratedProductsCount += 1;
        entry.totalReviews += revCount;
        entry.weightedRatingSum += avgRate * revCount;
      }

      entry.productsList.push({
        id: p.id,
        name: p.name,
        price: p.price,
        reviewCount: revCount,
        averageRating: avgRate,
      });
    }

    return Array.from(shopMap.values())
      .map((item) => ({
        ...item,
        averageRating:
          item.totalReviews > 0
            ? Number((item.weightedRatingSum / item.totalReviews).toFixed(2))
            : 0,
        productsList: item.productsList.sort(
          (a, b) => b.reviewCount - a.reviewCount
        ),
      }))
      .sort(
        (a, b) =>
          b.totalReviews - a.totalReviews || b.averageRating - a.averageRating
      );
  })();

  const totalPlatformReviews = shopRatingsSummary.reduce(
    (sum, s) => sum + s.totalReviews,
    0
  );

  // Kelompokkan commissionOrders per Toko (Master View)
  const shopCommissionGroups = (() => {
    const map = new Map();
    for (const item of commissionOrders) {
      const shopKey = String(
        item.shop_id ?? item.seller_id ?? item.shop_name ?? "unknown"
      );
      const shopLabel = item.shop_name || "Toko KebunKita";

      if (!map.has(shopKey)) {
        map.set(shopKey, {
          shopKey,
          shopName: shopLabel,
          orders: [],
          validCount: 0,
          refundedCount: 0,
          totalTransactionAmount: 0,
          totalCommissionAmount: 0,
        });
      }

      const group = map.get(shopKey);
      group.orders.push(item);

      if (item.is_refunded) {
        group.refundedCount += 1;
      } else {
        group.validCount += 1;
        group.totalTransactionAmount += Number(item.gross_amount || 0);
        group.totalCommissionAmount += Number(item.admin_fee || 0);
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.totalTransactionAmount - a.totalTransactionAmount
    );
  })();

  const activeShopGroup = selectedCommissionShop
    ? shopCommissionGroups.find(
        (g) => g.shopKey === selectedCommissionShop.shopKey
      ) || null
    : null;

  const filteredShopOrders = (activeShopGroup?.orders || []).filter((item) => {
    if (reportFilter === "valid") return !item.is_refunded;
    if (reportFilter === "refunded") return item.is_refunded;
    return true;
  });

  // Ringkasan Keuangan Dana Penjual (Seller Payouts) untuk Laporan Keuangan
  const totalSellerNetEntitlement = Math.max(
    0,
    Number(stats.total_gmv || 0) - Number(stats.total_commission || 0)
  );
  const totalPayoutApproved = payouts
    .filter((p) => p.status === "approved")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalPayoutPending = payouts
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const remainingSellerEscrow = Math.max(
    0,
    totalSellerNetEntitlement - totalPayoutApproved
  );

  const card =
    "bg-white rounded-[8px] border border-[#e5e8e6] shadow-[0_1px_3px_rgba(0,0,0,0.03)]";
  const btnPrimary =
    "px-4 py-2 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13px] font-medium rounded-[5px] transition-colors cursor-pointer";
  const btnDanger =
    "px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-[#cfcfcf] text-white text-[13px] font-medium rounded-[5px] transition-colors cursor-pointer";
  const btnOutline =
    "px-3.5 py-2 bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[12.5px] font-medium rounded-[5px] transition-colors cursor-pointer";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d4d8d6] focus:border-[#2e7d4f] rounded-[5px] text-[13px] text-[#222] focus:outline-none";

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f5] text-[#222]">
      {/* TOAST */}
      <div
        className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md transition-all duration-300 print:hidden ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`px-5 py-3 rounded-[6px] shadow-lg text-[13px] text-center text-white ${
            toast.type === "success" ? "bg-[#222]" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white shadow-sm print:hidden">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-[23px] md:text-[25px] font-bold tracking-tight leading-none"
            >
              KebunKita
            </Link>
            <span className="h-5 w-px bg-white/30"></span>
            <span className="text-[14px] md:text-[16px] text-white/95 font-medium">
              Admin Centre
            </span>
          </div>

          <div className="flex items-center gap-3 text-[13px]">
            <Link
              to="/"
              className="hidden sm:inline-block border border-white/50 hover:bg-white/15 px-3.5 py-1.5 rounded-[5px] transition-colors"
            >
              Lihat Marketplace
            </Link>
            <button
              onClick={handleLogout}
              className="px-2.5 py-1.5 hover:opacity-80 transition-opacity font-medium cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-5">
        {/* KARTU STATISTIK RINGKAS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`${card} p-5 flex flex-col justify-between`}>
            <div className="text-[12.5px] text-[#666] font-medium">
              Toko Aktif / Menunggu
            </div>
            <div className="my-2 flex flex-wrap items-baseline gap-2">
              <span className="text-[26px] font-bold text-[#2e7d4f] leading-none">
                {stats.active_shops}
              </span>
              <span className="text-[12.5px] text-amber-600 font-medium">
                ({stats.pending_shops} pending)
              </span>
            </div>
            <div className="text-[11.5px] text-[#999]">
              Mitra penjual terverifikasi
            </div>
          </div>

          <div className={`${card} p-5 flex flex-col justify-between`}>
            <div className="text-[12.5px] text-[#666] font-medium">
              Total Produk & Pengguna
            </div>
            <div className="my-2 flex items-baseline gap-2">
              <span className="text-[26px] font-bold text-[#222] leading-none">
                {stats.total_products}
              </span>
              <span className="text-[12.5px] text-[#777]">
                produk / {stats.total_users} user
              </span>
            </div>
            <div className="text-[11.5px] text-[#999]">
              Katalog aktif & akun terdaftar
            </div>
          </div>

          <div className={`${card} p-5 flex flex-col justify-between`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] text-[#666] font-medium">
                Transaksi Bersih (GMV)
              </span>
              {Number(stats.refunded_gmv) > 0 && (
                <span className="px-2 py-0.5 text-[10.5px] bg-red-50 text-red-600 border border-red-200 rounded-[4px] font-medium">
                  -{stats.refund_count} Refund
                </span>
              )}
            </div>
            <div className="my-2 text-[22px] font-bold text-[#222] leading-tight">
              Rp {Number(stats.total_gmv || 0).toLocaleString("id-ID")}
            </div>
            <div className="text-[11.5px] text-[#888]">
              {Number(stats.refunded_gmv) > 0 ? (
                <span className="text-red-600 font-medium">
                  Terpotong refund Rp{" "}
                  {Number(stats.refunded_gmv).toLocaleString("id-ID")}
                </span>
              ) : (
                "Tidak ada potongan refund"
              )}
            </div>
          </div>

          <div className={`${card} p-5 flex flex-col justify-between`}>
            <div className="text-[12.5px] text-[#666] font-medium">
              Komisi Bersih ({stats.commission_rate}%)
            </div>
            <div className="my-2 text-[22px] font-bold text-[#c2336f] leading-tight">
              Rp {Number(stats.total_commission || 0).toLocaleString("id-ID")}
            </div>
            <div className="text-[11.5px] text-[#888]">
              {Number(stats.refunded_commission) > 0 ? (
                <span className="text-red-600 font-medium">
                  Berkurang Rp{" "}
                  {Number(stats.refunded_commission).toLocaleString("id-ID")}{" "}
                  (refund)
                </span>
              ) : (
                "Pendapatan bersih platform"
              )}
            </div>
          </div>
        </div>

        {/* NAVIGASI TAB */}
        <div
          className={`${card} p-1.5 flex flex-wrap items-center gap-1 print:hidden`}
        >
          {[
            {
              id: "shops",
              label: `Daftar & Verifikasi Toko (${shops.length})`,
              badge: stats.pending_shops,
            },
            {
              id: "ratings",
              label: `Rating Produk Toko (${totalPlatformReviews})`,
            },
            { id: "products", label: `Moderasi Produk (${products.length})` },
            {
              id: "disputes",
              label: `Komplain Pembeli (${disputes.length})`,
              badge: stats.open_disputes,
            },
            {
              id: "payouts",
              label: `Pencairan Dana (${payouts.length})`,
              badge: stats.pending_payouts,
            },
            {
              id: "commission",
              label: "Laporan & Komisi",
              badge: financialLogs.length + payouts.length,
              badgeColor: "bg-[#c2336f]",
            },
            { id: "users", label: `Pengguna (${users.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id !== "commission") {
                  setSelectedCommissionShop(null);
                  setReportFilter("all");
                }
              }}
              className={`px-3.5 py-2 text-[13px] rounded-[6px] transition-colors flex items-center gap-2 cursor-pointer ${
                activeTab === tab.id
                  ? "bg-[#e6f2ea] text-[#2e7d4f] font-semibold"
                  : "text-[#555] hover:bg-[#f6f8f7] hover:text-[#2e7d4f]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10.5px] leading-none text-white rounded-full ${
                    tab.badgeColor || "bg-amber-500"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className={`${card} p-8 space-y-4 animate-pulse`}>
            <div className="h-5 bg-[#e9e9e9] rounded w-1/4"></div>
            <div className="h-24 bg-[#e9e9e9] rounded w-full"></div>
            <div className="h-24 bg-[#e9e9e9] rounded w-full"></div>
          </div>
        ) : (
          <>
            {/* ===== TAB 1: DAFTAR & VERIFIKASI TOKO / NURSERY ===== */}
            {activeTab === "shops" && (
              <div className="space-y-4">
                {/* Header & Filter Khusus Bagian Toko */}
                <div className={`${card} p-5 md:px-6 space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#222]">
                        Direktori & Verifikasi Mitra Toko KebunKita
                      </h2>
                      <p className="text-[12.5px] text-[#777] mt-0.5">
                        Kelola verifikasi mitra penjual, periksa deskripsi
                        usaha, lokasi kebun/nursery, serta kunjungi etalase
                        publik toko
                      </p>
                    </div>
                    <span className="text-[12.5px] font-medium text-[#2e7d4f] bg-[#e6f2ea] border border-[#cde5d6] px-3.5 py-1.5 rounded-[5px]">
                      Total {shops.length} Mitra Toko
                    </span>
                  </div>

                  <div className="pt-3 border-t border-[#efefef] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: "all", label: `Semua (${shops.length})` },
                        {
                          id: "approved",
                          label: `Terverifikasi (${
                            shops.filter((s) => s.status === "approved").length
                          })`,
                        },
                        {
                          id: "pending",
                          label: `Menunggu (${
                            shops.filter((s) => s.status === "pending").length
                          })`,
                        },
                        {
                          id: "rejected",
                          label: `Ditolak (${
                            shops.filter((s) => s.status === "rejected").length
                          })`,
                        },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setShopFilter(item.id)}
                          className={`px-3 py-1.5 text-[12px] rounded-[5px] border transition-colors cursor-pointer ${
                            shopFilter === item.id
                              ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f] font-semibold"
                              : "border-[#e2e5e3] bg-white text-[#555] hover:border-[#2e7d4f]"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full sm:w-72">
                      <input
                        type="text"
                        value={shopSearch}
                        onChange={(e) => setShopSearch(e.target.value)}
                        placeholder="Cari nama toko, pemilik, atau lokasi..."
                        className="w-full pl-9 pr-3 py-2 text-[12.5px] border border-[#d4d8d6] focus:border-[#2e7d4f] rounded-[5px] focus:outline-none"
                      />
                      <svg
                        className="w-4 h-4 text-[#999] absolute left-3 top-2.5"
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
                  </div>
                </div>

                {filteredShops.length === 0 ? (
                  <div
                    className={`${card} p-14 text-center text-[13.5px] text-[#777]`}
                  >
                    {shops.length === 0
                      ? "Belum ada pengajuan toko yang masuk."
                      : "Tidak ada toko yang sesuai dengan filter atau pencarian."}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredShops.map((shop) => {
                      const productCount =
                        shopProductCounts[String(shop.id)] || 0;
                      return (
                        <div
                          key={shop.id}
                          className={`${card} p-5 flex flex-col justify-between gap-4 hover:border-[#cde5d6] transition-colors`}
                        >
                          <div className="space-y-3.5">
                            {/* Baris Atas: Avatar Inisial, Nama Toko, Status & Route Kunjungi Toko */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-11 h-11 rounded-[8px] bg-[#e6f2ea] border border-[#cde5d6] text-[#2e7d4f] font-bold text-[17px] flex items-center justify-center shrink-0">
                                  {(shop.shop_name || "T")
                                    .charAt(0)
                                    .toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                      to={`/shop/${shop.id}`}
                                      className="font-semibold text-[15.5px] text-[#222] hover:text-[#2e7d4f] truncate transition-colors"
                                    >
                                      {shop.shop_name}
                                    </Link>
                                    <span
                                      className={`px-2 py-0.5 text-[11px] rounded-[4px] border font-medium shrink-0 ${
                                        shop.status === "approved"
                                          ? "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                                          : shop.status === "pending"
                                          ? "bg-amber-50 text-amber-700 border-amber-200"
                                          : "bg-red-50 text-red-600 border-red-200"
                                      }`}
                                    >
                                      {shop.status === "approved"
                                        ? "Terverifikasi"
                                        : shop.status === "pending"
                                        ? "Menunggu Verifikasi"
                                        : "Ditolak"}
                                    </span>
                                  </div>
                                  <div className="text-[12px] text-[#666] mt-0.5 truncate">
                                    Pemilik:{" "}
                                    <strong className="text-[#333]">
                                      {shop.user?.name || "-"}
                                    </strong>{" "}
                                    • {productCount} produk tayang
                                  </div>
                                </div>
                              </div>

                              <Link
                                to={`/shop/${shop.id}`}
                                className="px-3 py-1.5 bg-[#2e7d4f] hover:bg-[#276b43] text-white text-[12px] font-medium rounded-[5px] inline-flex items-center gap-1.5 shrink-0 transition-colors"
                              >
                                <span>Kunjungi Toko</span>
                                <svg
                                  className="w-3.5 h-3.5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                                  />
                                </svg>
                              </Link>
                            </div>

                            {/* Blok Deskripsi Toko */}
                            <div className="bg-[#f8faf9] border border-[#e7eeea] rounded-[6px] p-3">
                              <div className="text-[10.5px] uppercase tracking-wider font-semibold text-[#2e7d4f] mb-1">
                                Deskripsi Toko
                              </div>
                              <p className="text-[12.5px] text-[#333] leading-relaxed">
                                {shop.description?.trim()
                                  ? shop.description
                                  : "Penjual belum menambahkan deskripsi toko."}
                              </p>
                            </div>

                            {/* Blok Lokasi Kebun & Kontak */}
                            <div className="bg-[#fafafa] border border-[#ededed] rounded-[6px] p-3 space-y-2">
                              <div className="flex items-start gap-2">
                                <svg
                                  className="w-4 h-4 text-[#2e7d4f] mt-0.5 shrink-0"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                  />
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                  />
                                </svg>
                                <div className="min-w-0">
                                  <div className="text-[10.5px] uppercase tracking-wider font-semibold text-[#777]">
                                    Lokasi Kebun / Nursery
                                  </div>
                                  <div className="text-[12.5px] text-[#333] leading-snug mt-0.5">
                                    {shop.address ||
                                      "Alamat lokasi belum diisi"}
                                  </div>
                                </div>
                              </div>

                              <div className="pt-2 border-t border-[#ececec] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#666]">
                                <span className="truncate">
                                  {shop.user?.email || "-"}
                                </span>
                                <span className="font-mono text-[#333]">
                                  WA: {shop.phone || "-"}
                                </span>
                              </div>
                            </div>

                            {shop.rejection_reason && (
                              <div className="bg-red-50 border border-red-200 rounded-[5px] px-3 py-2 text-[12px] text-red-700">
                                <strong>Alasan Penolakan:</strong>{" "}
                                {shop.rejection_reason}
                              </div>
                            )}
                          </div>

                          {/* Baris Bawah: Dokumen, Chat Seller & Aksi Verifikasi */}
                          <div className="pt-3 border-t border-[#efefef] flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {shop.ktp_image && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewImage(
                                      `https://lapaktani-backend.wasmer.app/storage/${shop.ktp_image}`
                                    )
                                  }
                                  className="px-3 py-1.5 bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[12px] font-medium rounded-[5px] transition-colors cursor-pointer"
                                >
                                  Foto KTP
                                </button>
                              )}
                              {shop.farm_image && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewImage(
                                      `https://lapaktani-backend.wasmer.app/storage/${shop.farm_image}`
                                    )
                                  }
                                  className="px-3 py-1.5 bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[12px] font-medium rounded-[5px] transition-colors cursor-pointer"
                                >
                                  Foto Kebun
                                </button>
                              )}
                              {shop.user_id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigate(`/chat/${shop.user_id}`)
                                  }
                                  className="px-3 py-1.5 bg-[#f4f9f6] border border-[#cde5d6] hover:border-[#2e7d4f] text-[#2e7d4f] text-[12px] font-medium rounded-[5px] transition-colors cursor-pointer"
                                >
                                  Chat Seller
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {shop.status === "pending" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={processingAction}
                                    onClick={() => handleApproveShop(shop)}
                                    className="px-3.5 py-1.5 bg-[#2e7d4f] hover:bg-[#276b43] text-white text-[12px] font-medium rounded-[5px] transition-colors cursor-pointer"
                                  >
                                    Setujui Toko
                                  </button>
                                  <button
                                    type="button"
                                    disabled={processingAction}
                                    onClick={() => {
                                      setRejectModal({ show: true, shop });
                                      setRejectionReason("");
                                    }}
                                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[12px] font-medium rounded-[5px] transition-colors cursor-pointer"
                                  >
                                    Tolak
                                  </button>
                                </>
                              )}

                              {shop.status === "rejected" && (
                                <button
                                  type="button"
                                  disabled={processingAction}
                                  onClick={() => handleApproveShop(shop)}
                                  className="px-3.5 py-1.5 bg-[#2e7d4f] hover:bg-[#276b43] text-white text-[12px] font-medium rounded-[5px] transition-colors cursor-pointer"
                                >
                                  Aktifkan Kembali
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
            )}

            {/* ===== TAB 2: JUMLAH RATING SEMUA PRODUK DARI TOKO ===== */}
            {activeTab === "ratings" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-6 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15.5px] font-semibold text-[#222]">
                      Akumulasi Rating & Ulasan Produk per Toko
                    </h2>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Rekap total rating dan jumlah ulasan dari seluruh produk
                      yang dimiliki masing-masing toko
                    </p>
                  </div>
                  <span className="px-3 py-1.5 text-[12px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[5px]">
                    Total {totalPlatformReviews} Ulasan Masuk
                  </span>
                </div>

                {shopRatingsSummary.length === 0 ? (
                  <div className="p-12 text-center text-[13.5px] text-[#777]">
                    Belum ada data toko atau produk untuk ditampilkan.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13.5px]">
                      <thead>
                        <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11.5px] text-[#666] uppercase tracking-wider">
                          <th className="py-3.5 px-6 font-semibold">
                            Nama Toko
                          </th>
                          <th className="py-3.5 px-4 font-semibold text-center">
                            Jumlah Produk
                          </th>
                          <th className="py-3.5 px-4 font-semibold text-center">
                            Total Rating / Ulasan
                          </th>
                          <th className="py-3.5 px-4 font-semibold text-center">
                            Rata-rata Rating Toko
                          </th>
                          <th className="py-3.5 px-6 font-semibold text-right">
                            Rincian
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#efefef]">
                        {shopRatingsSummary.map((shop) => {
                          const isExpanded =
                            expandedRatingShop === shop.shopKey;
                          return (
                            <>
                              <tr
                                key={shop.shopKey}
                                className="hover:bg-[#fafafa] transition-colors"
                              >
                                <td className="py-4 px-6">
                                  <div className="font-semibold text-[#222]">
                                    {shop.shopName}
                                  </div>
                                  <div className="text-[12px] text-[#777]">
                                    Pemilik: {shop.ownerName}
                                  </div>
                                </td>
                                <td className="py-4 px-4 text-center">
                                  <span className="font-semibold text-[#222]">
                                    {shop.totalProducts}
                                  </span>
                                  <span className="text-[12px] text-[#777] ml-1">
                                    produk ({shop.ratedProductsCount} berulasan)
                                  </span>
                                </td>
                                <td className="py-4 px-4 text-center">
                                  <span className="px-2.5 py-1 text-[12px] font-semibold bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[4px]">
                                    {shop.totalReviews} Rating
                                  </span>
                                </td>
                                <td className="py-4 px-4 text-center">
                                  {shop.totalReviews > 0 ? (
                                    <span className="inline-flex items-center gap-1 font-bold text-[14px] text-amber-600">
                                      {shop.averageRating} ★
                                    </span>
                                  ) : (
                                    <span className="text-[12.5px] text-[#999]">
                                      Belum ada rating
                                    </span>
                                  )}
                                </td>
                                <td className="py-4 px-6 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedRatingShop(
                                          isExpanded ? null : shop.shopKey
                                        )
                                      }
                                      className={btnOutline}
                                    >
                                      {isExpanded
                                        ? "Tutup Rincian"
                                        : "Lihat Produk"}
                                    </button>
                                    {shop.sellerId && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          navigate(`/chat/${shop.sellerId}`)
                                        }
                                        className="px-3 py-2 bg-[#f4f9f6] border border-[#cde5d6] hover:border-[#2e7d4f] text-[#2e7d4f] text-[12.5px] font-medium rounded-[5px] cursor-pointer"
                                      >
                                        Chat
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr
                                  key={`${shop.shopKey}-detail`}
                                  className="bg-[#f8faf9]"
                                >
                                  <td colSpan="5" className="px-6 py-4">
                                    <div className="text-[12px] font-semibold text-[#555] mb-2.5">
                                      Rincian Rating per Produk —{" "}
                                      {shop.shopName}
                                    </div>
                                    {shop.productsList.length === 0 ? (
                                      <div className="text-[12.5px] text-[#888]">
                                        Toko ini belum memiliki produk.
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                        {shop.productsList.map((prod) => (
                                          <div
                                            key={prod.id}
                                            className="bg-white border border-[#e3e7e5] rounded-[5px] px-3.5 py-2.5 flex items-center justify-between gap-3"
                                          >
                                            <div className="min-w-0">
                                              <div className="text-[13px] font-medium text-[#222] truncate">
                                                {prod.name}
                                              </div>
                                              <div className="text-[11.5px] text-[#777]">
                                                {prod.reviewCount} ulasan
                                              </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                              {prod.reviewCount > 0 ? (
                                                <span className="text-[13px] font-bold text-amber-600">
                                                  {prod.averageRating} ★
                                                </span>
                                              ) : (
                                                <span className="text-[11.5px] text-[#aaa]">
                                                  0 ★
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ===== TAB 3: MODERASI PRODUK ===== */}
            {activeTab === "products" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-6 py-4 border-b border-[#efefef]">
                  <h2 className="text-[15.5px] font-semibold text-[#222]">
                    Moderasi Etalase Produk
                  </h2>
                  <p className="text-[12.5px] text-[#777] mt-0.5">
                    Awasi produk bunga, tanaman hias, dan bibit buah yang tayang
                    di KebunKita
                  </p>
                </div>

                <div className="divide-y divide-[#efefef]">
                  {products.map((prod) => (
                    <div
                      key={prod.id}
                      className="p-4 md:px-6 flex items-center justify-between gap-4 hover:bg-[#fcfdfc]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-14 h-14 rounded-[5px] bg-[#f0f0ee] border border-[#ececec] overflow-hidden shrink-0">
                          {prod.image ? (
                            <img
                              src={`https://lapaktani-backend.wasmer.app/storage/${prod.image}`}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-[#999]">
                              No Foto
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-medium text-[14px] text-[#222] truncate">
                            {prod.name}
                          </div>
                          <div className="text-[12px] text-[#777]">
                            Toko:{" "}
                            {prod.shop?.shop_name || prod.farmer?.name || "-"} •
                            Kategori: {prod.category?.name || "-"}
                          </div>
                          <div className="text-[13px] font-semibold text-[#c2336f]">
                            Rp {Number(prod.price).toLocaleString("id-ID")} /{" "}
                            {prod.unit || "pot"}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod)}
                        className="px-3.5 py-1.5 border border-[#e5b4b4] hover:bg-red-50 text-red-600 text-[12px] font-medium rounded-[5px] shrink-0 transition-colors cursor-pointer"
                      >
                        Hapus Produk
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== TAB 4: LAPORAN KOMPLAIN PEMBELI ===== */}
            {activeTab === "disputes" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-6 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15.5px] font-semibold text-[#222]">
                      Laporan Komplain Pembeli
                    </h2>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Tinjau bukti keluhan pesanan dari pembeli dan tentukan
                      keputusan pengembalian dana atau penerusan ke penjual
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[12px]">
                    <span className="px-3 py-1 rounded-[5px] bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                      Perlu Tinjauan: {stats.open_disputes}
                    </span>
                    <span className="px-3 py-1 rounded-[5px] bg-[#f4f6f5] text-[#555] border border-[#e2e6e4] font-medium">
                      Total Laporan: {disputes.length}
                    </span>
                  </div>
                </div>

                {disputes.length === 0 ? (
                  <div className="p-14 text-center text-[13.5px] text-[#777]">
                    Tidak ada laporan komplain pembeli saat ini.
                  </div>
                ) : (
                  <div className="p-5 space-y-4 bg-[#fafcfb]">
                    {disputes.map((d) => (
                      <div
                        key={d.id}
                        className="bg-white rounded-[6px] border border-[#e4e7e5] overflow-hidden"
                      >
                        <div className="px-5 py-3 bg-[#fafafa] border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono font-bold text-[13px] text-[#222] bg-white px-2.5 py-0.5 rounded-[4px] border border-[#e0e0e0]">
                              #INV-KK-{String(d.order_id).padStart(4, "0")}
                            </span>
                            {d.created_at && (
                              <span className="text-[12px] text-[#888]">
                                Dilaporkan{" "}
                                {new Date(d.created_at).toLocaleDateString(
                                  "id-ID",
                                  {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                  }
                                )}
                              </span>
                            )}
                          </div>

                          <span
                            className={`px-2.5 py-0.5 text-[11px] rounded-[4px] border font-medium ${
                              d.status === "open"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : d.status === "resolved_refund"
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                            }`}
                          >
                            {d.status === "open"
                              ? "Menunggu Keputusan Admin"
                              : d.status === "resolved_refund"
                              ? "Selesai • Dana Dikembalikan (Refund)"
                              : "Selesai • Dana Diteruskan ke Penjual"}
                          </span>
                        </div>

                        <div className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                          <div className="flex-1 space-y-3 min-w-0">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f8faf9] border border-[#e6ede9] rounded-[5px] p-3">
                              <div>
                                <div className="text-[10.5px] uppercase tracking-wider text-[#888] font-medium">
                                  Nama Pembeli
                                </div>
                                <div className="text-[13px] font-semibold text-[#222] mt-0.5">
                                  {d.buyer?.name || "-"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10.5px] uppercase tracking-wider text-[#888] font-medium">
                                  Kategori Keluhan
                                </div>
                                <div className="text-[13px] font-semibold text-[#222] mt-0.5">
                                  {d.reason}
                                </div>
                              </div>
                            </div>

                            <div>
                              <div className="text-[11.5px] text-[#777] font-medium mb-1">
                                Kronologi / Detail Keluhan Pembeli:
                              </div>
                              <p className="text-[13px] text-[#333] leading-relaxed bg-[#fcfcfc] border border-[#efefef] rounded-[5px] px-3.5 py-2.5">
                                {d.description}
                              </p>
                            </div>

                            {d.admin_note && (
                              <div className="bg-[#f1f8f3] border border-[#cde5d6] rounded-[5px] px-3.5 py-2 text-[12.5px] text-[#1f5c39]">
                                <span className="font-semibold">
                                  Catatan Keputusan Admin:
                                </span>{" "}
                                {d.admin_note}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-2 shrink-0 lg:min-w-[185px]">
                            {d.evidence_image && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewImage(
                                    `https://lapaktani-backend.wasmer.app/storage/${d.evidence_image}`
                                  )
                                }
                                className={`${btnOutline} w-full sm:w-auto lg:w-full text-center`}
                              >
                                Lihat Foto Bukti
                              </button>
                            )}

                            {d.status === "open" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDisputeModal({ show: true, dispute: d });
                                  setDisputeDecision("resolved_refund");
                                  setAdminNote("");
                                }}
                                className={`${btnPrimary} w-full sm:w-auto lg:w-full text-center`}
                              >
                                Tentukan Keputusan
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===== TAB 5: PENCAIRAN DANA PENJUAL ===== */}
            {activeTab === "payouts" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-6 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15.5px] font-semibold text-[#222]">
                      Pencairan Dana ke Rekening Penjual
                    </h2>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Transfer pendapatan bersih penjual ke rekening tujuan dan
                      unggah bukti transfer
                    </p>
                  </div>
                  <div className="text-[12.5px] text-[#555] bg-[#f8faf9] border border-[#dcebe2] px-3.5 py-1.5 rounded-[5px]">
                    Total Sudah Dicairkan:{" "}
                    <strong className="text-[#2e7d4f]">
                      Rp{" "}
                      {Number(stats.total_paid_out || 0).toLocaleString(
                        "id-ID"
                      )}
                    </strong>
                  </div>
                </div>

                {payouts.length === 0 ? (
                  <div className="p-14 text-center text-[13.5px] text-[#777]">
                    Belum ada pengajuan penarikan dana dari penjual.
                  </div>
                ) : (
                  <div className="divide-y divide-[#efefef]">
                    {payouts.map((p) => (
                      <div
                        key={p.id}
                        className="p-5 md:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[15px] text-[#222]">
                              {p.shop?.shop_name || "Toko"}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[11px] rounded-[4px] border font-medium ${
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
                                ? "Menunggu Transfer"
                                : "Ditolak"}
                            </span>
                          </div>

                          <div className="text-[17px] font-bold text-[#2e7d4f]">
                            Rp {Number(p.amount).toLocaleString("id-ID")}
                          </div>

                          <div className="text-[13px] text-[#444]">
                            Rekening Tujuan: <strong>{p.bank_name}</strong> •{" "}
                            <span className="font-mono">
                              {p.account_number}
                            </span>{" "}
                            (a.n <strong>{p.account_holder}</strong>)
                          </div>

                          {p.admin_note && (
                            <div className="text-[12.5px] text-[#666]">
                              Catatan Admin: {p.admin_note}
                            </div>
                          )}

                          {p.transfer_proof && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImage(
                                  `https://lapaktani-backend.wasmer.app/storage/${p.transfer_proof}`
                                )
                              }
                              className={`mt-1 ${btnOutline}`}
                            >
                              Lihat Bukti Transfer
                            </button>
                          )}
                        </div>

                        {p.status === "pending" && (
                          <div className="flex items-center gap-2.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setPayoutModal({
                                  show: true,
                                  payout: p,
                                  action: "approve",
                                });
                                setPayoutNote("");
                                setPayoutProofFile(null);
                              }}
                              className={btnPrimary}
                            >
                              Konfirmasi Sudah Transfer
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPayoutModal({
                                  show: true,
                                  payout: p,
                                  action: "reject",
                                });
                                setPayoutNote("");
                              }}
                              className={btnDanger}
                            >
                              Tolak
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===== TAB 6: LAPORAN KEUANGAN & KOMISI PLATFORM ===== */}
            {activeTab === "commission" && (
              <div className="space-y-5">
                {/* BARIS 1: PENGATURAN TARIF KOMISI & TOMBOL CETAK LAPORAN */}
                <form
                  onSubmit={handleUpdateCommission}
                  className={`${card} p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
                >
                  <div className="space-y-1">
                    <h2 className="text-[15.5px] font-semibold text-[#222]">
                      Pengaturan Tarif & Laporan Keuangan Platform
                    </h2>
                    <p className="text-[12.5px] text-[#777]">
                      Mencakup rekonsiliasi GMV, potongan refund laporan
                      komplain pembeli, komisi platform, dan arus pencairan dana
                      ke penjual.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
                    <div className="flex items-center border border-[#d4d8d6] rounded-[5px] overflow-hidden bg-white">
                      <span className="px-3 py-2 text-[12.5px] text-[#666] bg-[#fafafa] border-r border-[#e5e5e5]">
                        Tarif Komisi
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="50"
                        value={commissionInput}
                        onChange={(e) => setCommissionInput(e.target.value)}
                        className="w-16 px-2 py-2 text-[13px] font-semibold text-center focus:outline-none"
                        required
                      />
                      <span className="pr-3 text-[12.5px] text-[#666]">%</span>
                    </div>

                    <button
                      type="submit"
                      disabled={savingCommission}
                      className={btnPrimary}
                    >
                      {savingCommission ? "Menyimpan..." : "Simpan Tarif"}
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className={btnOutline}
                    >
                      Cetak Laporan
                    </button>
                  </div>
                </form>

                {/* BARIS 2: KARTU REKONSILIASI GMV, KOMISI & DANA PENJUAL */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div
                    className={`${card} p-5 space-y-3.5 flex flex-col justify-between`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efefef] pb-3">
                        <h3 className="text-[14px] font-semibold text-[#222]">
                          Rekonsiliasi GMV
                        </h3>
                        <span className="text-[11px] text-[#888]">
                          Pesanan terbayar
                        </span>
                      </div>

                      <div className="space-y-2.5 text-[13px]">
                        <div className="flex justify-between items-center">
                          <span className="text-[#555]">
                            Transaksi Masuk (Kotor)
                          </span>
                          <span className="font-medium text-[#222]">
                            Rp{" "}
                            {Number(stats.gross_gmv || 0).toLocaleString(
                              "id-ID"
                            )}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-red-600">
                          <span>
                            Refund Komplain ({stats.refund_count || 0} kasus)
                          </span>
                          <span className="font-medium">
                            - Rp{" "}
                            {Number(stats.refunded_gmv || 0).toLocaleString(
                              "id-ID"
                            )}
                          </span>
                        </div>

                        {Number(stats.held_dispute_gmv) > 0 && (
                          <div className="flex justify-between items-center text-amber-700 text-[12px]">
                            <span>Dana Komplain Aktif</span>
                            <span>
                              Rp{" "}
                              {Number(stats.held_dispute_gmv).toLocaleString(
                                "id-ID"
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#efefef] flex justify-between items-baseline">
                      <span className="font-semibold text-[13px] text-[#222]">
                        Total GMV Bersih
                      </span>
                      <span className="text-[17px] font-bold text-[#2e7d4f]">
                        Rp{" "}
                        {Number(stats.total_gmv || 0).toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`${card} p-5 space-y-3.5 flex flex-col justify-between`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efefef] pb-3">
                        <h3 className="text-[14px] font-semibold text-[#222]">
                          Komisi Platform ({stats.commission_rate}%)
                        </h3>
                        <span className="text-[11px] text-[#888]">
                          Hak KebunKita
                        </span>
                      </div>

                      <div className="space-y-2.5 text-[13px]">
                        <div className="flex justify-between items-center">
                          <span className="text-[#555]">
                            Estimasi Komisi Awal
                          </span>
                          <span className="font-medium text-[#222]">
                            Rp{" "}
                            {Number(stats.gross_commission || 0).toLocaleString(
                              "id-ID"
                            )}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-red-600">
                          <span>Komisi Batal (Refund)</span>
                          <span className="font-medium">
                            - Rp{" "}
                            {Number(
                              stats.refunded_commission || 0
                            ).toLocaleString("id-ID")}
                          </span>
                        </div>

                        {Number(stats.held_dispute_commission) > 0 && (
                          <div className="flex justify-between items-center text-amber-700 text-[12px]">
                            <span>Komisi Tertahan Komplain</span>
                            <span>
                              Rp{" "}
                              {Number(
                                stats.held_dispute_commission
                              ).toLocaleString("id-ID")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#efefef] flex justify-between items-baseline">
                      <span className="font-semibold text-[13px] text-[#222]">
                        Komisi Bersih
                      </span>
                      <span className="text-[17px] font-bold text-[#c2336f]">
                        Rp{" "}
                        {Number(stats.total_commission || 0).toLocaleString(
                          "id-ID"
                        )}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`${card} p-5 space-y-3.5 flex flex-col justify-between`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efefef] pb-3">
                        <h3 className="text-[14px] font-semibold text-[#222]">
                          Dana & Pencairan Penjual
                        </h3>
                        <span className="text-[11px] text-[#888]">
                          Arus kas keluar
                        </span>
                      </div>

                      <div className="space-y-2.5 text-[13px]">
                        <div className="flex justify-between items-center">
                          <span className="text-[#555]">
                            Total Hak Bersih Penjual
                          </span>
                          <span className="font-medium text-[#222]">
                            Rp{" "}
                            {totalSellerNetEntitlement.toLocaleString("id-ID")}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-[#2e7d4f]">
                          <span>Sudah Dicairkan ke Seller</span>
                          <span className="font-medium">
                            - Rp {totalPayoutApproved.toLocaleString("id-ID")}
                          </span>
                        </div>

                        {totalPayoutPending > 0 && (
                          <div className="flex justify-between items-center text-amber-700 text-[12px]">
                            <span>Pengajuan Pending Transfer</span>
                            <span>
                              Rp {totalPayoutPending.toLocaleString("id-ID")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#efefef] flex justify-between items-baseline">
                      <span className="font-semibold text-[13px] text-[#222]">
                        Sisa Saldo di Platform
                      </span>
                      <span className="text-[17px] font-bold text-[#222]">
                        Rp {remainingSellerEscrow.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* BARIS 3: LAPORAN AKTIVITAS PENARIKAN DANA PENJUAL */}
                <div className={`${card} overflow-hidden`}>
                  <div className="px-6 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3 bg-[#f8fbf9]">
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#222]">
                        Laporan Aktivitas Penarikan Dana Penjual (Seller
                        Payouts)
                      </h3>
                      <p className="text-[12.5px] text-[#666] mt-0.5">
                        Mencatat seluruh pengajuan pencairan saldo dari mitra
                        penjual beserta status transfer Admin
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {stats.pending_payouts > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("payouts")}
                          className="px-3 py-1 text-[11.5px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 rounded-[4px] print:hidden cursor-pointer"
                        >
                          {stats.pending_payouts} Menunggu Transfer →
                        </button>
                      )}
                      <span className="px-3 py-1 text-[11.5px] font-semibold bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[4px]">
                        {payouts.length} Aktivitas
                      </span>
                    </div>
                  </div>

                  {payouts.length === 0 ? (
                    <div className="p-10 text-center text-[13.5px] text-[#777]">
                      Belum ada aktivitas penarikan dana dari penjual.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11.5px] text-[#666] uppercase tracking-wider">
                            <th className="py-3 px-6 font-semibold">
                              Tanggal & Toko
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              Rekening Tujuan
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              Status Pencairan
                            </th>
                            <th className="py-3 px-6 font-semibold text-right">
                              Nominal Penarikan
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#efefef]">
                          {payouts.map((p) => (
                            <tr key={p.id} className="hover:bg-[#fafafa]">
                              <td className="py-3.5 px-6 space-y-0.5">
                                <div className="font-semibold text-[#222]">
                                  {p.shop?.shop_name || "Toko"}
                                </div>
                                <div className="text-[11.5px] text-[#888]">
                                  {new Date(p.created_at).toLocaleDateString(
                                    "id-ID",
                                    {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    }
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-medium text-[#222]">
                                  {p.bank_name} •{" "}
                                  <span className="font-mono">
                                    {p.account_number}
                                  </span>
                                </div>
                                <div className="text-[11.5px] text-[#777]">
                                  a.n {p.account_holder}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                {p.status === "approved" ? (
                                  <span className="px-2.5 py-0.5 text-[11px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[4px]">
                                    Sudah Ditransfer
                                  </span>
                                ) : p.status === "pending" ? (
                                  <span className="px-2.5 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 rounded-[4px]">
                                    Menunggu Transfer
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 text-[11px] font-medium bg-red-50 text-red-700 border border-red-200 rounded-[4px]">
                                    Ditolak
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-6 text-right whitespace-nowrap font-bold text-[#2e7d4f]">
                                Rp {Number(p.amount).toLocaleString("id-ID")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* BARIS 4: RINGKASAN PER TOKO -> DETAIL INVOICE PEMBELI PER TOKO */}
                <div className={`${card} overflow-hidden`}>
                  {!activeShopGroup ? (
                    <>
                      <div className="px-6 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h3 className="font-semibold text-[15px] text-[#222]">
                            Rincian Transaksi & Komisi per Toko
                          </h3>
                          <p className="text-[12.5px] text-[#777] mt-0.5">
                            Klik nama toko untuk melihat daftar lengkap invoice
                            dan pembeli dari toko tersebut
                          </p>
                        </div>
                        <span className="px-3 py-1 text-[12px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[4px]">
                          {shopCommissionGroups.length} Toko Bertransaksi
                        </span>
                      </div>

                      {shopCommissionGroups.length === 0 ? (
                        <div className="p-12 text-center text-[13.5px] text-[#777]">
                          Belum ada toko yang memiliki riwayat transaksi.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-[13px]">
                            <thead>
                              <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11.5px] text-[#666] uppercase tracking-wider">
                                <th className="py-3 px-6 font-semibold">
                                  Nama Toko
                                </th>
                                <th className="py-3 px-4 font-semibold">
                                  Jumlah Transaksi
                                </th>
                                <th className="py-3 px-4 font-semibold text-right">
                                  Total Transaksi
                                </th>
                                <th className="py-3 px-6 font-semibold text-right">
                                  Komisi ({stats.commission_rate}%)
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#efefef]">
                              {shopCommissionGroups.map((group) => (
                                <tr
                                  key={group.shopKey}
                                  onClick={() => {
                                    setSelectedCommissionShop(group);
                                    setReportFilter("all");
                                  }}
                                  className="hover:bg-[#f4f9f6] cursor-pointer transition-colors group"
                                >
                                  <td className="py-3.5 px-6">
                                    <div className="flex items-center gap-2">
                                      <span className="font-semibold text-[14px] text-[#222] group-hover:text-[#2e7d4f]">
                                        {group.shopName}
                                      </span>
                                      <span className="text-[11.5px] text-[#2e7d4f] font-medium">
                                        Lihat Invoice →
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span className="px-2 py-0.5 text-[11px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[4px]">
                                      {group.validCount} Sah
                                    </span>
                                    {group.refundedCount > 0 && (
                                      <span className="ml-1.5 px-2 py-0.5 text-[11px] font-medium bg-red-50 text-red-600 border border-red-200 rounded-[4px]">
                                        {group.refundedCount} Refund
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap font-semibold text-[#222]">
                                    Rp{" "}
                                    {group.totalTransactionAmount.toLocaleString(
                                      "id-ID"
                                    )}
                                  </td>
                                  <td className="py-3.5 px-6 text-right whitespace-nowrap font-bold text-[#c2336f]">
                                    Rp{" "}
                                    {group.totalCommissionAmount.toLocaleString(
                                      "id-ID"
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="px-6 py-4 border-b border-[#efefef] bg-[#f8fbf9] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCommissionShop(null);
                              setReportFilter("all");
                            }}
                            className={`${btnOutline} print:hidden`}
                          >
                            ← Kembali
                          </button>
                          <div>
                            <h3 className="font-semibold text-[15px] text-[#222]">
                              Invoice Transaksi — {activeShopGroup.shopName}
                            </h3>
                            <p className="text-[12px] text-[#666]">
                              Total:{" "}
                              <strong>
                                Rp{" "}
                                {activeShopGroup.totalTransactionAmount.toLocaleString(
                                  "id-ID"
                                )}
                              </strong>{" "}
                              • Komisi:{" "}
                              <strong className="text-[#c2336f]">
                                Rp{" "}
                                {activeShopGroup.totalCommissionAmount.toLocaleString(
                                  "id-ID"
                                )}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                          {[
                            {
                              id: "all",
                              label: `Semua (${activeShopGroup.orders.length})`,
                            },
                            {
                              id: "valid",
                              label: `Sah (${activeShopGroup.validCount})`,
                            },
                            {
                              id: "refunded",
                              label: `Refund (${activeShopGroup.refundedCount})`,
                            },
                          ].map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setReportFilter(f.id)}
                              className={`px-3 py-1.5 text-[12px] rounded-[4px] border transition-colors cursor-pointer ${
                                reportFilter === f.id
                                  ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f] font-medium"
                                  : "border-[#e0e0e0] bg-white text-[#555] hover:border-[#2e7d4f]"
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[13px]">
                          <thead>
                            <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11.5px] text-[#666] uppercase tracking-wider">
                              <th className="py-3 px-6 font-semibold">
                                Invoice & Pembeli
                              </th>
                              <th className="py-3 px-4 font-semibold">
                                Status
                              </th>
                              <th className="py-3 px-4 font-semibold text-right">
                                Nilai Transaksi
                              </th>
                              <th className="py-3 px-6 font-semibold text-right">
                                Komisi ({stats.commission_rate}%)
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#efefef]">
                            {filteredShopOrders.map((item) => (
                              <tr
                                key={item.id}
                                className={
                                  item.is_refunded
                                    ? "bg-red-50/35"
                                    : "hover:bg-[#fafafa]"
                                }
                              >
                                <td className="py-3.5 px-6">
                                  <span className="font-mono font-semibold text-[#222]">
                                    #
                                    {item.invoice_code ||
                                      `INV-KK-${String(item.id).padStart(
                                        4,
                                        "0"
                                      )}`}
                                  </span>
                                  <span className="ml-2 text-[#555]">
                                    ({item.buyer_name})
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  {item.is_refunded ? (
                                    <span className="px-2 py-0.5 text-[11px] font-medium bg-red-50 text-red-700 border border-red-200 rounded-[4px]">
                                      Refund
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 text-[11px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[4px]">
                                      Transaksi Sah
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap font-medium text-[#222]">
                                  {item.is_refunded
                                    ? "Rp 0"
                                    : `Rp ${Number(
                                        item.gross_amount
                                      ).toLocaleString("id-ID")}`}
                                </td>
                                <td className="py-3.5 px-6 text-right whitespace-nowrap font-semibold text-[#c2336f]">
                                  {item.is_refunded
                                    ? "Rp 0"
                                    : `Rp ${Number(
                                        item.admin_fee
                                      ).toLocaleString("id-ID")}`}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ===== TAB 7: DAFTAR PENGGUNA ===== */}
            {activeTab === "users" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-6 py-4 border-b border-[#efefef]">
                  <h2 className="text-[15.5px] font-semibold text-[#222]">
                    Daftar Pengguna Terdaftar
                  </h2>
                  <p className="text-[12.5px] text-[#777] mt-0.5">
                    Seluruh akun pembeli, penjual, dan administrator KebunKita
                  </p>
                </div>
                <div className="divide-y divide-[#efefef]">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-4 text-[13px] hover:bg-[#fcfdfc]"
                    >
                      <div className="space-y-0.5">
                        <div className="font-medium text-[#222]">{u.name}</div>
                        <div className="text-[12px] text-[#777]">
                          {u.email} • {u.phone || "No HP belum diisi"}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-medium rounded-[4px] border ${
                          u.role === "admin"
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : u.role === "petani"
                            ? "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                            : "bg-[#f5f5f5] text-[#666] border-[#e0e0e0]"
                        }`}
                      >
                        {u.role === "admin"
                          ? "Admin"
                          : u.role === "petani"
                          ? "Penjual"
                          : "Pembeli"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAL TOLAK TOKO */}
      {rejectModal.show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectShop}
            className="bg-white rounded-[8px] max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-[15.5px] font-semibold">
              Tolak Pengajuan "{rejectModal.shop?.shop_name}"
            </h3>
            <div>
              <label className="block text-[13px] text-[#555] mb-1.5">
                Alasan Penolakan
              </label>
              <textarea
                rows="3"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Contoh: Foto KTP buram atau foto area kebun/nursery kurang jelas..."
                className={inputBase}
                required
              ></textarea>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModal({ show: false, shop: null })}
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingAction}
                className={btnDanger}
              >
                {processingAction ? "Memproses..." : "Kirim Penolakan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL SELESAIKAN LAPORAN KOMPLAIN PEMBELI */}
      {disputeModal.show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleResolveDispute}
            className="bg-white rounded-[8px] max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-[15.5px] font-semibold">
              Keputusan Komplain #INV-KK-
              {String(disputeModal.dispute?.order_id).padStart(4, "0")}
            </h3>
            <div>
              <label className="block text-[13px] text-[#555] mb-1.5">
                Keputusan Akhir
              </label>
              <select
                value={disputeDecision}
                onChange={(e) => setDisputeDecision(e.target.value)}
                className={`${inputBase} bg-white`}
              >
                <option value="resolved_refund">
                  Kembalikan Dana (Refund) ke Pembeli — GMV & Komisi Berkurang
                </option>
                <option value="resolved_seller">
                  Teruskan Dana ke Penjual (Seller)
                </option>
              </select>
            </div>
            <div>
              <label className="block text-[13px] text-[#555] mb-1.5">
                Catatan Keputusan Admin
              </label>
              <textarea
                rows="3"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Tuliskan dasar keputusan penyelesaian laporan komplain pembeli..."
                className={inputBase}
                required
              ></textarea>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeModal({ show: false, dispute: null })}
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingAction}
                className={btnPrimary}
              >
                {processingAction ? "Menyimpan..." : "Simpan Keputusan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PROSES PENCAIRAN DANA PENJUAL */}
      {payoutModal.show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleProcessPayout}
            className="bg-white rounded-[8px] max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-[15.5px] font-semibold">
              {payoutModal.action === "approve"
                ? `Konfirmasi Transfer Rp ${Number(
                    payoutModal.payout?.amount || 0
                  ).toLocaleString("id-ID")}`
                : "Tolak Pengajuan Pencairan Dana"}
            </h3>

            <div className="bg-[#f8faf9] border border-[#e0ece5] p-3.5 rounded-[5px] text-[12.5px] space-y-1">
              <div>
                Toko: <strong>{payoutModal.payout?.shop?.shop_name}</strong>
              </div>
              <div>
                Bank: <strong>{payoutModal.payout?.bank_name}</strong> •{" "}
                {payoutModal.payout?.account_number}
              </div>
              <div>
                Atas Nama: <strong>{payoutModal.payout?.account_holder}</strong>
              </div>
            </div>

            {payoutModal.action === "approve" && (
              <div>
                <label className="block text-[13px] text-[#555] mb-1.5">
                  Unggah Bukti Transfer (Opsional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setPayoutProofFile(e.target.files?.[0] || null)
                  }
                  className="w-full text-[12.5px] border border-[#d4d8d6] rounded-[5px] p-2"
                />
              </div>
            )}

            <div>
              <label className="block text-[13px] text-[#555] mb-1.5">
                {payoutModal.action === "approve"
                  ? "Catatan Transfer (Opsional)"
                  : "Alasan Penolakan (Wajib)"}
              </label>
              <textarea
                rows="3"
                value={payoutNote}
                onChange={(e) => setPayoutNote(e.target.value)}
                placeholder={
                  payoutModal.action === "approve"
                    ? "Contoh: Dana sudah ditransfer via BCA."
                    : "Contoh: Nomor rekening tidak valid / nama pemilik berbeda."
                }
                className={inputBase}
                required={payoutModal.action === "reject"}
              ></textarea>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  setPayoutModal({
                    show: false,
                    payout: null,
                    action: "approve",
                  })
                }
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingAction}
                className={
                  payoutModal.action === "approve" ? btnPrimary : btnDanger
                }
              >
                {processingAction
                  ? "Memproses..."
                  : payoutModal.action === "approve"
                  ? "Konfirmasi Transfer"
                  : "Tolak Pengajuan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PRATINJAU GAMBAR */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            className="max-w-2xl w-full bg-white p-3 rounded-[8px]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewImage}
              alt="Pratinjau Dokumen"
              className="w-full max-h-[80vh] object-contain"
            />
            <div className="pt-3 text-right">
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className={btnOutline}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#e5e8e6] mt-8 py-4 px-4 text-center text-[12px] text-[#999] print:hidden">
        © {new Date().getFullYear()} KebunKita. Panel Administrasi Platform.
      </footer>
    </div>
  );
}

import { useState, useEffect, useRef, Fragment } from "react";
import { Link, useNavigate } from "react-router-dom";

const SUPABASE_PUBLIC_BASE =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";
const ACTIVE_COURIER_HOST =
  "https://manufacturers-cfr-containers-event.trycloudflare.com";

const getStorageUrl = (path) => {
  if (!path) return "";
  const raw = String(path).trim();
  if (!raw) return "";

  // Biarkan URL Supabase Storage apa adanya
  if (raw.toLowerCase().includes("/storage/v1/object/")) {
    return raw;
  }

  // Jika URL berasal dari backend kurir (trycloudflare.com lama/aktif atau localhost:8000)
  const tunnelMatch = raw.match(
    /^https?:\/\/[^/]+(?:\/api)?(\/(?:storage\/(?:app\/public\/)?)?(?:courier-photos|delivery-proofs|delivery_proofs|proofs)\/.+)$/i
  );
  if (tunnelMatch) {
    const subPath = tunnelMatch[1];
    const normalized = subPath.replace(/^\/storage\/(?:app\/public\/)?/i, "/");
    if (/^\/courier-photos\//i.test(normalized)) {
      return `${ACTIVE_COURIER_HOST}/api${normalized}`;
    }
    if (/^\/(?:delivery-proofs|delivery_proofs|proofs)\//i.test(normalized)) {
      const fileName = normalized.replace(
        /^\/(?:delivery-proofs|delivery_proofs|proofs)\//i,
        ""
      );
      return `${ACTIVE_COURIER_HOST}/api/delivery-proofs/${fileName}`;
    }
    return `${ACTIVE_COURIER_HOST}${subPath}`;
  }

  if (/^https?:\/\//i.test(raw)) return raw;

  // Path relatif milik foto/bukti kurir
  const clean = raw.replace(/^\/+/, "");
  const cleanNoStorage = clean.replace(
    /^(?:storage\/(?:app\/public\/)?|api\/)+/i,
    ""
  );
  if (/^courier-photos\//i.test(cleanNoStorage)) {
    return `${ACTIVE_COURIER_HOST}/api/${cleanNoStorage}`;
  }
  if (/^(?:delivery-proofs|delivery_proofs|proofs)\//i.test(cleanNoStorage)) {
    const fileName = cleanNoStorage.replace(
      /^(?:delivery-proofs|delivery_proofs|proofs)\//i,
      ""
    );
    return `${ACTIVE_COURIER_HOST}/api/delivery-proofs/${fileName}`;
  }

  return `${SUPABASE_PUBLIC_BASE}/${clean.replace(/^storage\//i, "")}`;
};

const formatRupiah = (val) => Number(val || 0).toLocaleString("id-ID");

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
    pending_couriers: 0,
    verified_couriers: 0,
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
  const [couriers, setCouriers] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [commissionOrders, setCommissionOrders] = useState([]);
  const [financialLogs, setFinancialLogs] = useState([]);
  const [productHealth, setProductHealth] = useState([]);

  // Track gambar gagal muat supaya fallback inisial/placeholder rapi
  const [failedCourierPhotos, setFailedCourierPhotos] = useState({});
  const [failedShopLogos, setFailedShopLogos] = useState({});
  const [failedProductImages, setFailedProductImages] = useState({});

  // Filter & Pencarian pada Tab Daftar & Verifikasi Toko
  const [shopFilter, setShopFilter] = useState("all");
  const [shopSearch, setShopSearch] = useState("");

  // Filter & Pencarian pada Tab Verifikasi Mitra Kurir
  const [courierFilter, setCourierFilter] = useState("all");
  const [courierSearch, setCourierSearch] = useState("");
  const [verifyingCourierId, setVerifyingCourierId] = useState(null);

  // Modal Tolak Mitra Kurir
  const [rejectCourierModal, setRejectCourierModal] = useState({
    show: false,
    courier: null,
  });
  const [courierRejectionReason, setCourierRejectionReason] = useState("");

  // State tampilan per toko -> rincian invoice pembeli pada toko terpilih
  const [selectedCommissionShop, setSelectedCommissionShop] = useState(null);
  const [reportFilter, setReportFilter] = useState("all");
  const [expandedRatingShop, setExpandedRatingShop] = useState(null);

  // Simpan daftar toko yang sudah ditegur Admin (persist di localStorage)
  const [warnedShopKeys, setWarnedShopKeys] = useState(() => {
    try {
      const saved = localStorage.getItem("kebunkita_warned_shops");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Form Komisi Platform
  const [commissionInput, setCommissionInput] = useState("5");
  const [savingCommission, setSavingCommission] = useState(false);

  // Modal Tolak Toko
  const [rejectModal, setRejectModal] = useState({ show: false, shop: null });
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingAction, setProcessingAction] = useState(false);

  // Modal Hapus Toko beserta Alasan
  const [deleteShopModal, setDeleteShopModal] = useState({
    show: false,
    shop: null,
  });
  const [deletionReason, setDeletionReason] = useState("");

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

  // Modal Pratinjau Dokumen / Foto
  const [previewImage, setPreviewImage] = useState(null);
  const [previewTitle, setPreviewTitle] = useState("Pratinjau Dokumen");
  const [previewError, setPreviewError] = useState(false);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const openPreview = (url, title = "Pratinjau Dokumen") => {
    setPreviewError(false);
    setPreviewTitle(title);
    setPreviewImage(url);
  };

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3800);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleWarnOrChatSeller = (shop, isRatingWarning) => {
    if (isRatingWarning && !warnedShopKeys.includes(shop.shopKey)) {
      const updated = [...warnedShopKeys, shop.shopKey];
      setWarnedShopKeys(updated);
      try {
        localStorage.setItem(
          "kebunkita_warned_shops",
          JSON.stringify(updated)
        );
      } catch (err) {
        console.error("Gagal menyimpan status teguran:", err);
      }
    }
    if (shop.sellerId) {
      navigate(`/chat/${shop.sellerId}`);
    }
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
        setCouriers(result.couriers || []);
        setUsers(result.users || []);
        setProducts(result.products || []);
        setDisputes(result.disputes || []);
        setPayouts(result.payouts || []);
        setCommissionOrders(result.commission_orders || []);
        setFinancialLogs(result.financial_logs || []);
        setProductHealth(result.product_health || []);
        setCommissionInput(String(result.stats?.commission_rate ?? 5));
        setFailedCourierPhotos({});
        setFailedShopLogos({});
        setFailedProductImages({});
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

  // 1b. Setujui / Verifikasi Mitra Kurir
  const handleApproveCourier = async (courier) => {
    setVerifyingCourierId(courier.id);
    setProcessingAction(true);
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/admin/couriers/${courier.id}/approve`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        }
      );

      const rawText = await res.text();
      let result = {};
      try {
        result = JSON.parse(rawText);
      } catch {
        result = { message: rawText || `HTTP Error ${res.status}` };
      }

      if (res.ok && result.success !== false) {
        setCouriers((prev) =>
          prev.map((item) =>
            String(item.id) === String(courier.id)
              ? {
                  ...item,
                  verification_status: "approved",
                  rejection_reason: null,
                }
              : item
          )
        );
        showToast(
          result.message ||
            `Mitra kurir "${courier.name}" berhasil diverifikasi!`,
          "success"
        );
        await fetchDashboard();
      } else {
        const courierTargetId = courier.courier_id ?? courier.id;
        const fallbackRes = await fetch(
          `${ACTIVE_COURIER_HOST}/api/admin/couriers/${courierTargetId}/verify`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              "X-Webhook-Secret": "kebunkita-courier-secret-2026",
            },
            body: JSON.stringify({ status: "approved" }),
          }
        ).catch(() => null);

        if (fallbackRes && fallbackRes.ok) {
          setCouriers((prev) =>
            prev.map((item) =>
              String(item.id) === String(courier.id)
                ? {
                    ...item,
                    verification_status: "approved",
                    rejection_reason: null,
                  }
                : item
            )
          );
          showToast(
            `Mitra kurir "${courier.name}" berhasil diverifikasi!`,
            "success"
          );
          await fetchDashboard();
        } else {
          showToast(
            result.message ||
              `Gagal memverifikasi kurir (Status ${res.status}).`,
            "error"
          );
        }
      }
    } catch (err) {
      showToast("Kesalahan jaringan saat memverifikasi kurir.", "error");
    } finally {
      setProcessingAction(false);
      setVerifyingCourierId(null);
    }
  };

  // 1c. Tolak / Cabut Verifikasi Mitra Kurir
  const handleRejectCourier = async (e) => {
    e.preventDefault();
    if (!courierRejectionReason.trim()) {
      showToast("Alasan penolakan wajib diisi!", "error");
      return;
    }
    setProcessingAction(true);
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/admin/couriers/${rejectCourierModal.courier.id}/reject`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            rejection_reason: courierRejectionReason.trim(),
          }),
        }
      );

      const rawText = await res.text();
      let result = {};
      try {
        result = JSON.parse(rawText);
      } catch {
        result = { message: rawText || `HTTP Error ${res.status}` };
      }

      if (res.ok && result.success !== false) {
        setCouriers((prev) =>
          prev.map((item) =>
            String(item.id) === String(rejectCourierModal.courier.id)
              ? {
                  ...item,
                  verification_status: "rejected",
                  is_online: false,
                  rejection_reason: courierRejectionReason.trim(),
                }
              : item
          )
        );
        showToast(
          result.message || "Pengajuan mitra kurir ditolak.",
          "success"
        );
        setRejectCourierModal({ show: false, courier: null });
        setCourierRejectionReason("");
        await fetchDashboard();
      } else {
        showToast(
          result.message ||
            `Gagal menolak pengajuan kurir (Status ${res.status}).`,
          "error"
        );
      }
    } catch (err) {
      showToast("Kesalahan jaringan saat menolak kurir.", "error");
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

  // 2b. Hapus Toko beserta Alasan
  const handleDeleteShop = async (e) => {
    e.preventDefault();
    if (!deletionReason.trim()) {
      showToast("Alasan penghapusan toko wajib diisi!", "error");
      return;
    }
    setProcessingAction(true);
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/admin/shops/${deleteShopModal.shop.id}/delete`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ deletion_reason: deletionReason.trim() }),
        }
      );
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(result.message || "Toko berhasil dihapus!", "success");
        setDeleteShopModal({ show: false, shop: null });
        setDeletionReason("");
        fetchDashboard();
      } else {
        showToast(result.message || "Gagal menghapus toko.", "error");
      }
    } catch (err) {
      showToast("Kesalahan jaringan saat menghapus toko.", "error");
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

  // 6. Proses Pencairan Dana Penjual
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

  // Hitung jumlah produk per toko
  const shopProductCounts = products.reduce(
    (acc, p) => {
      if (p.shop_id) {
        const key = String(p.shop_id);
        acc.byShopId[key] = (acc.byShopId[key] || 0) + 1;
      }
      const ownerId = p.farmer_id ?? p.user_id;
      if (ownerId) {
        const uKey = String(ownerId);
        acc.byUserId[uKey] = (acc.byUserId[uKey] || 0) + 1;
      }
      return acc;
    },
    { byShopId: {}, byUserId: {} }
  );

  // Peta avatar user pemilik toko
  const userAvatarById = users.reduce((acc, u) => {
    if (u.id && u.avatar) {
      acc[String(u.id)] = u.avatar;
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
      (shop.user?.email || "").toLowerCase().includes(keyword) ||
      (shop.address || "").toLowerCase().includes(keyword);
    return matchStatus && matchKeyword;
  });

  const approvedShopsCount = shops.filter((s) => s.status === "approved").length;
  const pendingShopsCount = shops.filter((s) => s.status === "pending").length;
  const rejectedShopsCount = shops.filter((s) => s.status === "rejected").length;

  // Filter daftar mitra kurir
  const filteredCouriers = couriers.filter((c) => {
    const st = c.verification_status || "pending";
    const matchStatus = courierFilter === "all" || st === courierFilter;
    const keyword = courierSearch.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      (c.name || "").toLowerCase().includes(keyword) ||
      (c.email || "").toLowerCase().includes(keyword) ||
      (c.phone || "").toLowerCase().includes(keyword) ||
      (c.plate_number || "").toLowerCase().includes(keyword) ||
      (c.vehicle_type || "").toLowerCase().includes(keyword);
    return matchStatus && matchKeyword;
  });

  const pendingCouriersCount = couriers.filter(
    (c) => (c.verification_status || "pending") === "pending"
  ).length;
  const approvedCouriersCount = couriers.filter(
    (c) => c.verification_status === "approved"
  ).length;
  const rejectedCouriersCount = couriers.filter(
    (c) => c.verification_status === "rejected"
  ).length;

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

  const lowRatedWarningShops = shopRatingsSummary.filter(
    (s) =>
      s.totalReviews >= 10 &&
      s.averageRating > 0 &&
      s.averageRating < 3 &&
      !warnedShopKeys.includes(s.shopKey)
  );

  // Kelompokkan commissionOrders per Toko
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

  // Ringkasan Keuangan Dana Penjual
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

  // Utility classes terpusat biar konsisten
  const card =
    "bg-white rounded-[10px] border border-[#e3e7e5] shadow-[0_1px_2px_rgba(16,24,40,0.03)]";
  const btnPrimary =
    "h-9 px-4 inline-flex items-center justify-center bg-[#2e7d4f] hover:bg-[#256640] disabled:bg-[#cfcfcf] text-white text-[12.5px] font-medium rounded-[7px] transition-colors cursor-pointer whitespace-nowrap";
  const btnDanger =
    "h-9 px-4 inline-flex items-center justify-center bg-red-600 hover:bg-red-700 disabled:bg-[#cfcfcf] text-white text-[12.5px] font-medium rounded-[7px] transition-colors cursor-pointer whitespace-nowrap";
  const btnOutline =
    "h-9 px-3.5 inline-flex items-center justify-center bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[12.5px] font-medium rounded-[7px] transition-colors cursor-pointer whitespace-nowrap";
  const btnSm =
    "h-8 px-3 inline-flex items-center justify-center text-[12px] font-medium rounded-[6px] transition-colors cursor-pointer whitespace-nowrap";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d4d8d6] focus:border-[#2e7d4f] rounded-[7px] text-[13px] text-[#222] focus:outline-none";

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
          className={`px-5 py-3 rounded-[8px] shadow-lg text-[13px] text-center text-white ${
            toast.type === "success" ? "bg-[#222]" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white shadow-sm print:hidden">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-[22px] font-bold tracking-tight leading-none"
            >
              KebunKita
            </Link>
            <span className="h-5 w-px bg-white/30"></span>
            <span className="text-[14px] text-white/95 font-medium">
              Admin Centre
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[13px]">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center h-8 border border-white/45 hover:bg-white/15 px-3.5 rounded-[7px] transition-colors font-medium"
            >
              Lihat Marketplace
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="h-8 px-3 rounded-[7px] hover:bg-white/15 transition-colors font-medium cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 pt-5 pb-12 space-y-4">
        {/* KARTU STATISTIK RINGKAS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-stretch">
          <div
            onClick={() => setActiveTab("shops")}
            className={`${card} p-4 sm:p-5 flex flex-col justify-between gap-2.5 cursor-pointer hover:border-[#b7d6c3] transition-colors ${
              activeTab === "shops" ? "border-[#2e7d4f]/50" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 min-h-[20px]">
              <span className="text-[12px] text-[#666] font-medium truncate">
                Toko Aktif / Menunggu
              </span>
              {stats.pending_shops > 0 && (
                <span className="px-2 py-0.5 text-[10.5px] bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-semibold shrink-0">
                  {stats.pending_shops} baru
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[26px] font-bold text-[#2e7d4f] leading-none">
                {stats.active_shops}
              </span>
              <span className="text-[12px] text-[#777]">
                ({stats.pending_shops} pending)
              </span>
            </div>
            <div className="text-[11.5px] text-[#888]">
              Mitra penjual terverifikasi
            </div>
          </div>

          <div
            onClick={() => setActiveTab("couriers")}
            className={`${card} p-4 sm:p-5 flex flex-col justify-between gap-2.5 cursor-pointer hover:border-[#b7d6c3] transition-colors ${
              activeTab === "couriers" ? "border-[#2e7d4f]/50" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 min-h-[20px]">
              <span className="text-[12px] text-[#666] font-medium truncate">
                Mitra Kurir / Menunggu
              </span>
              {pendingCouriersCount > 0 && (
                <span className="px-2 py-0.5 text-[10.5px] bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-semibold shrink-0">
                  {pendingCouriersCount} baru
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[26px] font-bold text-[#2e7d4f] leading-none">
                {approvedCouriersCount}
              </span>
              <span className="text-[12px] text-[#777]">
                ({pendingCouriersCount} pending)
              </span>
            </div>
            <div className="text-[11.5px] text-[#888]">
              Armada resmi pengantar tanaman
            </div>
          </div>

          <div
            onClick={() => setActiveTab("products")}
            className={`${card} p-4 sm:p-5 flex flex-col justify-between gap-2.5 cursor-pointer hover:border-[#b7d6c3] transition-colors ${
              activeTab === "products" ? "border-[#2e7d4f]/50" : ""
            }`}
          >
            <div className="flex items-center min-h-[20px]">
              <span className="text-[12px] text-[#666] font-medium truncate">
                Produk & Pengguna
              </span>
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[26px] font-bold text-[#222] leading-none">
                {stats.total_products}
              </span>
              <span className="text-[12px] text-[#777]">
                item / {stats.total_users} user
              </span>
            </div>
            <div className="text-[11.5px] text-[#888]">
              Katalog aktif & akun terdaftar
            </div>
          </div>

          <div
            onClick={() => setActiveTab("commission")}
            className={`${card} p-4 sm:p-5 flex flex-col justify-between gap-2.5 cursor-pointer hover:border-[#b7d6c3] transition-colors ${
              activeTab === "commission" ? "border-[#2e7d4f]/50" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 min-h-[20px]">
              <span className="text-[12px] text-[#666] font-medium truncate">
                Transaksi Bersih (GMV)
              </span>
              {Number(stats.refunded_gmv) > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] bg-red-50 text-red-600 border border-red-200 rounded-[4px] font-medium shrink-0">
                  -{stats.refund_count} Refund
                </span>
              )}
            </div>
            <div className="text-[20px] xl:text-[21px] font-bold text-[#222] leading-tight tabular-nums">
              Rp {formatRupiah(stats.total_gmv)}
            </div>
            <div className="text-[11.5px] text-[#888] tabular-nums">
              {Number(stats.refunded_gmv) > 0 ? (
                <span className="text-red-600 font-medium">
                  Terpotong refund Rp {formatRupiah(stats.refunded_gmv)}
                </span>
              ) : (
                "Tidak ada potongan refund"
              )}
            </div>
          </div>

          <div
            onClick={() => setActiveTab("commission")}
            className={`${card} p-4 sm:p-5 flex flex-col justify-between gap-2.5 cursor-pointer hover:border-[#b7d6c3] transition-colors ${
              activeTab === "commission" ? "border-[#2e7d4f]/50" : ""
            }`}
          >
            <div className="flex items-center min-h-[20px]">
              <span className="text-[12px] text-[#666] font-medium truncate">
                Komisi Bersih ({stats.commission_rate}%)
              </span>
            </div>
            <div className="text-[20px] xl:text-[21px] font-bold text-[#c2336f] leading-tight tabular-nums">
              Rp {formatRupiah(stats.total_commission)}
            </div>
            <div className="text-[11.5px] text-[#888] tabular-nums">
              {Number(stats.refunded_commission) > 0 ? (
                <span className="text-red-600 font-medium">
                  Berkurang Rp {formatRupiah(stats.refunded_commission)}
                </span>
              ) : (
                "Pendapatan bersih platform"
              )}
            </div>
          </div>
        </div>

        {/* NAVIGASI TAB */}
        <div className={`${card} px-3 sm:px-5 overflow-x-auto print:hidden`}>
          <nav className="flex items-center gap-1 sm:gap-2 min-w-max">
            {[
              {
                id: "shops",
                label: "Verifikasi Toko",
                count: shops.length,
                badge: stats.pending_shops,
              },
              {
                id: "couriers",
                label: "Mitra Kurir",
                count: couriers.length,
                badge: pendingCouriersCount,
              },
              {
                id: "ratings",
                label: "Rating Toko",
                count: totalPlatformReviews,
                badge: lowRatedWarningShops.length,
                badgeColor: "bg-red-600",
              },
              {
                id: "products",
                label: "Produk",
                count: products.length,
              },
              {
                id: "disputes",
                label: "Komplain",
                count: disputes.length,
                badge: stats.open_disputes,
              },
              {
                id: "payouts",
                label: "Pencairan",
                count: payouts.length,
                badge: stats.pending_payouts,
              },
              {
                id: "commission",
                label: "Laporan & Komisi",
              },
              {
                id: "users",
                label: "Pengguna",
                count: users.length,
              },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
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
                  className={`px-3 py-3 border-b-2 text-[13px] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                      : "border-transparent text-[#666] hover:text-[#222]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={`text-[11.5px] tabular-nums ${
                        isActive ? "text-[#2e7d4f]/80" : "text-[#999]"
                      }`}
                    >
                      ({tab.count})
                    </span>
                  )}
                  {tab.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] leading-none text-white rounded-full font-semibold ${
                        tab.badgeColor || "bg-amber-500"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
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
                <div className={`${card} overflow-hidden`}>
                  <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-[16px] font-semibold text-[#222]">
                          Direktori & Verifikasi Mitra Toko
                        </h2>
                        <span className="text-[11.5px] font-semibold text-[#2e7d4f] bg-[#e6f2ea] px-2.5 py-0.5 rounded-full">
                          {shops.length} Mitra
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[#777] mt-0.5">
                        Kelola verifikasi penjual, deskripsi usaha, lokasi
                        kebun/nursery, serta penghapusan toko.
                      </p>
                    </div>
                    <div className="text-[12px] text-[#666] tabular-nums shrink-0">
                      <span className="font-semibold text-[#2e7d4f]">
                        {approvedShopsCount}
                      </span>{" "}
                      aktif
                      <span className="mx-1.5 text-[#ccc]">•</span>
                      <span className="font-semibold text-amber-700">
                        {pendingShopsCount}
                      </span>{" "}
                      menunggu
                      <span className="mx-1.5 text-[#ccc]">•</span>
                      <span className="font-semibold text-red-600">
                        {rejectedShopsCount}
                      </span>{" "}
                      ditolak
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-[#fafbfb] border-t border-[#edf0ee] flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="inline-flex p-1 bg-[#eef1ef] rounded-[8px] text-[12px] overflow-x-auto w-fit max-w-full">
                      {[
                        { id: "all", label: `Semua (${shops.length})` },
                        {
                          id: "approved",
                          label: `Terverifikasi (${approvedShopsCount})`,
                        },
                        {
                          id: "pending",
                          label: `Menunggu (${pendingShopsCount})`,
                        },
                        {
                          id: "rejected",
                          label: `Ditolak (${rejectedShopsCount})`,
                        },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setShopFilter(item.id)}
                          className={`px-3 py-1.5 rounded-[6px] transition-all cursor-pointer whitespace-nowrap ${
                            shopFilter === item.id
                              ? "bg-white text-[#2e7d4f] font-semibold shadow-sm"
                              : "text-[#666] hover:text-[#222]"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full md:w-72">
                      <input
                        type="text"
                        value={shopSearch}
                        onChange={(e) => setShopSearch(e.target.value)}
                        placeholder="Cari toko, pemilik, lokasi..."
                        className="w-full h-9 pl-9 pr-3 text-[12.5px] bg-white border border-[#d8ddda] focus:border-[#2e7d4f] rounded-[8px] focus:outline-none transition-colors"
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
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                    {filteredShops.map((shop) => {
                      const productCount =
                        shopProductCounts.byShopId[String(shop.id)] ??
                        shopProductCounts.byUserId[String(shop.user_id)] ??
                        0;
                      const sellerRouteId = shop.user_id ?? shop.id;
                      const ownerAvatar =
                        shop.user?.avatar ||
                        userAvatarById[String(shop.user_id)] ||
                        "";
                      const logoUrl = getStorageUrl(shop.logo || ownerAvatar);
                      const hasValidLogo =
                        Boolean(logoUrl) && !failedShopLogos[shop.id];

                      return (
                        <div
                          key={shop.id}
                          className={`${card} p-5 flex flex-col gap-3.5 hover:border-[#b7d6c3] transition-colors h-full`}
                        >
                          {/* Baris Identitas */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-[9px] bg-[#e6f2ea] border border-[#cde5d6] text-[#2e7d4f] font-bold text-[16px] flex items-center justify-center shrink-0 overflow-hidden">
                                {hasValidLogo ? (
                                  <img
                                    src={logoUrl}
                                    alt={shop.shop_name || "Logo Toko"}
                                    className="w-full h-full object-cover"
                                    onError={() =>
                                      setFailedShopLogos((prev) => ({
                                        ...prev,
                                        [shop.id]: true,
                                      }))
                                    }
                                  />
                                ) : (
                                  (shop.shop_name || "T")
                                    .charAt(0)
                                    .toUpperCase()
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    to={`/shop/${sellerRouteId}`}
                                    className="font-semibold text-[15px] text-[#222] hover:text-[#2e7d4f] truncate transition-colors"
                                  >
                                    {shop.shop_name}
                                  </Link>
                                  <span
                                    className={`px-2 py-0.5 text-[10.5px] rounded-full font-medium shrink-0 ${
                                      shop.status === "approved"
                                        ? "bg-[#e6f2ea] text-[#2e7d4f]"
                                        : shop.status === "pending"
                                        ? "bg-amber-50 text-amber-700"
                                        : "bg-red-50 text-red-600"
                                    }`}
                                  >
                                    {shop.status === "approved"
                                      ? "Terverifikasi"
                                      : shop.status === "pending"
                                      ? "Menunggu"
                                      : "Ditolak"}
                                  </span>
                                </div>
                                <div className="text-[12px] text-[#777] mt-0.5 truncate">
                                  Pemilik:{" "}
                                  <span className="font-medium text-[#333]">
                                    {shop.user?.name || "-"}
                                  </span>
                                  <span className="mx-1.5 text-[#ccc]">•</span>
                                  <span>{productCount} produk tayang</span>
                                </div>
                              </div>
                            </div>

                            <Link
                              to={`/shop/${sellerRouteId}`}
                              className={`${btnSm} bg-white border border-[#2e7d4f] text-[#2e7d4f] hover:bg-[#2e7d4f] hover:text-white gap-1.5 shrink-0`}
                            >
                              <span>Kunjungi</span>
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

                          {/* Deskripsi & Alamat */}
                          <div className="flex-1 pt-3 border-t border-[#f0f2f1] space-y-2">
                            <p className="text-[13px] text-[#444] leading-relaxed line-clamp-2">
                              {shop.description?.trim()
                                ? shop.description
                                : "Penjual belum menambahkan deskripsi toko."}
                            </p>

                            <div className="flex items-start gap-2 text-[12px] text-[#666]">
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
                              <span className="leading-snug line-clamp-2">
                                {shop.address || "Alamat lokasi belum diisi"}
                              </span>
                            </div>

                            {shop.rejection_reason && (
                              <div className="bg-red-50 border border-red-200 rounded-[7px] px-3 py-2 text-[12px] text-red-700">
                                <strong>Alasan Penolakan:</strong>{" "}
                                {shop.rejection_reason}
                              </div>
                            )}
                          </div>

                          {/* Footer Kontak & Aksi */}
                          <div className="mt-auto pt-3 border-t border-[#f0f2f1] flex flex-wrap items-center justify-between gap-2.5 text-[12px]">
                            <div
                              className="text-[#777] truncate min-w-0 max-w-full"
                              title={`${shop.user?.email || "-"} | WA: ${
                                shop.phone || "-"
                              }`}
                            >
                              <span>{shop.user?.email || "-"}</span>
                              <span className="mx-2 text-[#ddd]">|</span>
                              <span className="text-[#444] font-medium tabular-nums">
                                WA: {shop.phone || "-"}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {shop.farm_image && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openPreview(
                                      getStorageUrl(shop.farm_image),
                                      `Foto Kebun — ${shop.shop_name}`
                                    )
                                  }
                                  className={`${btnSm} bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f]`}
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
                                  className={`${btnSm} bg-[#f4f9f6] border border-[#cde5d6] hover:border-[#2e7d4f] text-[#2e7d4f]`}
                                >
                                  Chat
                                </button>
                              )}
                              {shop.status === "pending" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={processingAction}
                                    onClick={() => handleApproveShop(shop)}
                                    className={`${btnSm} bg-[#2e7d4f] hover:bg-[#276b43] text-white`}
                                  >
                                    Setujui
                                  </button>
                                  <button
                                    type="button"
                                    disabled={processingAction}
                                    onClick={() => {
                                      setRejectModal({ show: true, shop });
                                      setRejectionReason("");
                                    }}
                                    className={`${btnSm} bg-red-600 hover:bg-red-700 text-white`}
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
                                  className={`${btnSm} bg-[#2e7d4f] hover:bg-[#276b43] text-white`}
                                >
                                  Aktifkan
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={processingAction}
                                onClick={() => {
                                  setDeleteShopModal({ show: true, shop });
                                  setDeletionReason("");
                                }}
                                className={`${btnSm} bg-white border border-red-200 hover:bg-red-600 hover:border-red-600 text-red-600 hover:text-white`}
                              >
                                Hapus Toko
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ===== TAB 2: VERIFIKASI MITRA KURIR (DENGAN FOTO PENDAFTAR) ===== */}
            {activeTab === "couriers" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-[16px] font-semibold text-[#222]">
                        Verifikasi & Manajemen Mitra Kurir
                      </h2>
                      <span className="text-[11.5px] font-semibold text-[#2e7d4f] bg-[#e6f2ea] px-2.5 py-0.5 rounded-full">
                        {couriers.length} Kurir
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Periksa foto pendaftar, armada, dan plat nomor sebelum
                      menyetujui. Kurir terverifikasi & Online otomatis tampil
                      di Seller Centre.
                    </p>
                  </div>
                  <div className="text-[12px] text-[#666] tabular-nums shrink-0">
                    <span className="font-semibold text-[#2e7d4f]">
                      {approvedCouriersCount}
                    </span>{" "}
                    aktif
                    <span className="mx-1.5 text-[#ccc]">•</span>
                    <span className="font-semibold text-amber-700">
                      {pendingCouriersCount}
                    </span>{" "}
                    menunggu
                    <span className="mx-1.5 text-[#ccc]">•</span>
                    <span className="font-semibold text-red-600">
                      {rejectedCouriersCount}
                    </span>{" "}
                    ditolak
                  </div>
                </div>

                <div className="px-5 py-3 bg-[#fafbfb] border-y border-[#edf0ee] flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="inline-flex p-1 bg-[#eef1ef] rounded-[8px] text-[12px] overflow-x-auto w-fit max-w-full">
                    {[
                      { id: "all", label: `Semua (${couriers.length})` },
                      {
                        id: "pending",
                        label: `Menunggu (${pendingCouriersCount})`,
                      },
                      {
                        id: "approved",
                        label: `Terverifikasi (${approvedCouriersCount})`,
                      },
                      {
                        id: "rejected",
                        label: `Ditolak (${rejectedCouriersCount})`,
                      },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCourierFilter(item.id)}
                        className={`px-3 py-1.5 rounded-[6px] transition-all cursor-pointer whitespace-nowrap ${
                          courierFilter === item.id
                            ? "bg-white text-[#2e7d4f] font-semibold shadow-sm"
                            : "text-[#666] hover:text-[#222]"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full md:w-72">
                    <input
                      type="text"
                      value={courierSearch}
                      onChange={(e) => setCourierSearch(e.target.value)}
                      placeholder="Cari kurir, plat, WA..."
                      className="w-full h-9 pl-9 pr-3 text-[12.5px] bg-white border border-[#d8ddda] focus:border-[#2e7d4f] rounded-[8px] focus:outline-none transition-colors"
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

                {filteredCouriers.length === 0 ? (
                  <div className="p-14 text-center text-[13.5px] text-[#777]">
                    {couriers.length === 0
                      ? "Belum ada pendaftar mitra kurir di aplikasi KebunKita Kurir."
                      : "Tidak ada mitra kurir yang sesuai dengan filter atau pencarian."}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[860px] text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11px] text-[#666] uppercase tracking-wider">
                          <th className="py-3 px-5 font-semibold">
                            Mitra Kurir & Foto
                          </th>
                          <th className="py-3 px-4 font-semibold">
                            Armada & Plat Nomor
                          </th>
                          <th className="py-3 px-4 font-semibold">
                            Status Akun
                          </th>
                          <th className="py-3 px-4 font-semibold">
                            Ketersediaan
                          </th>
                          <th className="py-3 px-5 font-semibold text-right">
                            Tindakan
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#efefef]">
                        {filteredCouriers.map((courier) => {
                          const vStatus =
                            courier.verification_status || "pending";
                          const isOnline =
                            courier.is_online === true ||
                            courier.is_online === 1;
                          const isVerifyingThis =
                            String(verifyingCourierId) === String(courier.id);
                          const courierPhoto = courier.photo_url
                            ? getStorageUrl(courier.photo_url)
                            : "";
                          const hasValidPhoto =
                            Boolean(courierPhoto) &&
                            !failedCourierPhotos[courier.id];

                          return (
                            <tr
                              key={courier.id}
                              className={`align-middle transition-colors ${
                                vStatus === "pending"
                                  ? "bg-amber-50/35 hover:bg-amber-50/60"
                                  : "hover:bg-[#fafcfb]"
                              }`}
                            >
                              {/* Kolom 1: Foto & Identitas Kurir */}
                              <td className="py-3.5 px-5">
                                <div className="flex items-center gap-3 min-w-[250px]">
                                  <button
                                    type="button"
                                    disabled={!hasValidPhoto}
                                    onClick={() =>
                                      hasValidPhoto &&
                                      openPreview(
                                        courierPhoto,
                                        `Foto Mitra Kurir — ${courier.name}`
                                      )
                                    }
                                    title={
                                      hasValidPhoto
                                        ? "Klik untuk memperbesar foto"
                                        : "Belum ada foto"
                                    }
                                    className={`w-12 h-12 rounded-[9px] bg-[#e6f2ea] border border-[#cde5d6] text-[#2e7d4f] font-bold text-[15px] flex items-center justify-center shrink-0 overflow-hidden ${
                                      hasValidPhoto
                                        ? "cursor-pointer hover:ring-2 hover:ring-[#2e7d4f]/40"
                                        : "cursor-default"
                                    }`}
                                  >
                                    {hasValidPhoto ? (
                                      <img
                                        src={courierPhoto}
                                        alt={courier.name}
                                        className="w-full h-full object-cover"
                                        onError={() =>
                                          setFailedCourierPhotos((prev) => ({
                                            ...prev,
                                            [courier.id]: true,
                                          }))
                                        }
                                      />
                                    ) : (
                                      (courier.name || "K")
                                        .charAt(0)
                                        .toUpperCase()
                                    )}
                                  </button>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-[14px] text-[#222] truncate">
                                      {courier.name}
                                    </div>
                                    <div className="text-[12px] text-[#666] truncate">
                                      {courier.email}
                                    </div>
                                    <div className="text-[11.5px] text-[#888] tabular-nums">
                                      WA:{" "}
                                      <span className="font-medium text-[#444]">
                                        {courier.phone || "-"}
                                      </span>
                                      {courier.created_at && (
                                        <>
                                          <span className="mx-1.5 text-[#ccc]">
                                            •
                                          </span>
                                          <span>
                                            Daftar{" "}
                                            {new Date(
                                              courier.created_at
                                            ).toLocaleDateString("id-ID", {
                                              day: "numeric",
                                              month: "short",
                                              year: "numeric",
                                            })}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Kolom 2: Armada & Plat */}
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-medium text-[#222]">
                                  {courier.vehicle_type || "Motor Box Tanaman"}
                                </div>
                                <span className="inline-block mt-1 px-2 py-0.5 font-mono text-[11.5px] font-semibold bg-[#f4f6f5] border border-[#dfe3e1] text-[#333] rounded-[5px]">
                                  {courier.plate_number || "-"}
                                </span>
                              </td>

                              {/* Kolom 3: Status Verifikasi */}
                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 text-[11.5px] rounded-full font-medium whitespace-nowrap ${
                                    vStatus === "approved"
                                      ? "bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6]"
                                      : vStatus === "pending"
                                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                                      : "bg-red-50 text-red-600 border border-red-200"
                                  }`}
                                >
                                  {vStatus === "approved"
                                    ? "Terverifikasi"
                                    : vStatus === "pending"
                                    ? "Menunggu"
                                    : "Ditolak"}
                                </span>
                                {courier.rejection_reason && (
                                  <div className="text-[11.5px] text-red-600 mt-1 max-w-[200px] leading-snug">
                                    Alasan: {courier.rejection_reason}
                                  </div>
                                )}
                              </td>

                              {/* Kolom 4: Status Online / Offline */}
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                {vStatus === "approved" ? (
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium rounded-[6px] border ${
                                      isOnline
                                        ? "bg-[#f4f9f6] text-[#2e7d4f] border-[#cde5d6]"
                                        : "bg-[#f5f5f5] text-[#777] border-[#e2e2e2]"
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isOnline
                                          ? "bg-[#2e7d4f]"
                                          : "bg-[#999]"
                                      }`}
                                    ></span>
                                    {isOnline ? "Online" : "Offline"}
                                  </span>
                                ) : (
                                  <span className="text-[12px] text-[#999]">
                                    Belum aktif
                                  </span>
                                )}
                              </td>

                              {/* Kolom 5: Tombol Aksi + Lihat Foto */}
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {courierPhoto && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openPreview(
                                          courierPhoto,
                                          `Foto Mitra Kurir — ${courier.name}`
                                        )
                                      }
                                      className={`${btnSm} bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f]`}
                                    >
                                      Lihat Foto
                                    </button>
                                  )}

                                  {vStatus === "pending" && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={
                                          processingAction || isVerifyingThis
                                        }
                                        onClick={() =>
                                          handleApproveCourier(courier)
                                        }
                                        className={`${btnSm} bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#9ec5ae] text-white`}
                                      >
                                        {isVerifyingThis
                                          ? "Memverifikasi..."
                                          : "Verifikasi"}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={processingAction}
                                        onClick={() => {
                                          setRejectCourierModal({
                                            show: true,
                                            courier,
                                          });
                                          setCourierRejectionReason("");
                                        }}
                                        className={`${btnSm} bg-white border border-red-200 hover:bg-red-600 hover:border-red-600 text-red-600 hover:text-white`}
                                      >
                                        Tolak
                                      </button>
                                    </>
                                  )}

                                  {vStatus === "rejected" && (
                                    <button
                                      type="button"
                                      disabled={
                                        processingAction || isVerifyingThis
                                      }
                                      onClick={() =>
                                        handleApproveCourier(courier)
                                      }
                                      className={`${btnSm} bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#9ec5ae] text-white`}
                                    >
                                      {isVerifyingThis
                                        ? "Memverifikasi..."
                                        : "Setujui Kembali"}
                                    </button>
                                  )}

                                  {vStatus === "approved" && (
                                    <button
                                      type="button"
                                      disabled={processingAction}
                                      onClick={() => {
                                        setRejectCourierModal({
                                          show: true,
                                          courier,
                                        });
                                        setCourierRejectionReason("");
                                      }}
                                      className={`${btnSm} bg-white border border-[#d4d8d6] hover:border-red-600 hover:bg-red-600 text-[#555] hover:text-white`}
                                    >
                                      Nonaktifkan
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ===== TAB 3: JUMLAH RATING SEMUA PRODUK DARI TOKO ===== */}
            {activeTab === "ratings" && (
              <div className="space-y-4">
                {lowRatedWarningShops.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-[10px] p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-[7px] bg-red-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                          />
                        </svg>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[13.5px] font-bold text-red-800">
                          Peringatan Performa Toko:{" "}
                          {lowRatedWarningShops.length} Toko Memiliki Rating di
                          Bawah 3.0 ★ (Minimal 10 Ulasan)
                        </div>
                        <p className="text-[12.5px] text-red-700 leading-relaxed">
                          Toko berikut telah mencapai minimal 10 ulasan pembeli
                          dengan rata-rata rating di bawah 3.0:{" "}
                          <strong>
                            {lowRatedWarningShops
                              .map(
                                (s) =>
                                  `${s.shopName} (${s.averageRating}★ / ${s.totalReviews} ulasan)`
                              )
                              .join(", ")}
                          </strong>
                          . Segera tinjau produk bermasalah atau kirimkan
                          teguran ke penjual.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {lowRatedWarningShops.map((s) => (
                        <button
                          key={s.shopKey}
                          type="button"
                          onClick={() => setExpandedRatingShop(s.shopKey)}
                          className={`${btnSm} bg-white border border-red-300 hover:bg-red-100 text-red-700`}
                        >
                          Cek {s.shopName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className={`${card} overflow-hidden`}>
                  <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#222]">
                        Akumulasi Rating & Ulasan Produk per Toko
                      </h2>
                      <p className="text-[12.5px] text-[#777] mt-0.5">
                        Rekap total rating dan jumlah ulasan seluruh produk tiap
                        toko (peringatan aktif jika ≥ 10 ulasan & rating {"<"}{" "}
                        3.0 ★)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {lowRatedWarningShops.length > 0 && (
                        <span className="px-2.5 py-1 text-[11.5px] font-semibold bg-red-50 text-red-700 border border-red-200 rounded-[6px]">
                          {lowRatedWarningShops.length} Kena Peringatan
                        </span>
                      )}
                      <span className="px-2.5 py-1 text-[11.5px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[6px] tabular-nums">
                        Total {totalPlatformReviews} Ulasan
                      </span>
                    </div>
                  </div>

                  {shopRatingsSummary.length === 0 ? (
                    <div className="p-12 text-center text-[13.5px] text-[#777]">
                      Belum ada data toko atau produk untuk ditampilkan.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[780px] text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11px] text-[#666] uppercase tracking-wider">
                            <th className="py-3 px-5 font-semibold">
                              Nama Toko
                            </th>
                            <th className="py-3 px-4 font-semibold text-center">
                              Jumlah Produk
                            </th>
                            <th className="py-3 px-4 font-semibold text-center">
                              Total Rating
                            </th>
                            <th className="py-3 px-4 font-semibold text-center">
                              Rata-rata Rating
                            </th>
                            <th className="py-3 px-5 font-semibold text-right">
                              Rincian
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#efefef]">
                          {shopRatingsSummary.map((shop) => {
                            const isExpanded =
                              expandedRatingShop === shop.shopKey;
                            const isLowRated =
                              shop.totalReviews >= 10 &&
                              shop.averageRating > 0 &&
                              shop.averageRating < 3;
                            const isAlreadyWarned =
                              isLowRated &&
                              warnedShopKeys.includes(shop.shopKey);
                            const needsWarningAction =
                              isLowRated && !isAlreadyWarned;

                            return (
                              <Fragment key={shop.shopKey}>
                                <tr
                                  className={`transition-colors ${
                                    needsWarningAction
                                      ? "bg-red-50/45 hover:bg-red-50/80"
                                      : "hover:bg-[#fafafa]"
                                  }`}
                                >
                                  <td className="py-3.5 px-5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-semibold text-[#222]">
                                        {shop.shopName}
                                      </span>
                                      {needsWarningAction && (
                                        <span className="inline-flex items-center px-2 py-0.5 text-[10.5px] font-semibold bg-red-100 text-red-700 border border-red-200 rounded-full">
                                          Peringatan Rating
                                        </span>
                                      )}
                                      {isAlreadyWarned && (
                                        <span className="inline-flex items-center px-2 py-0.5 text-[10.5px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-full">
                                          Sudah Ditegur
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[12px] text-[#777] mt-0.5">
                                      Pemilik: {shop.ownerName}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-center tabular-nums">
                                    <span className="font-semibold text-[#222]">
                                      {shop.totalProducts}
                                    </span>
                                    <span className="text-[12px] text-[#777] ml-1">
                                      ({shop.ratedProductsCount} berulasan)
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 text-center tabular-nums">
                                    <span
                                      className={`px-2.5 py-0.5 text-[11.5px] font-semibold rounded-[5px] border ${
                                        needsWarningAction
                                          ? "bg-red-100 text-red-700 border-red-200"
                                          : "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                                      }`}
                                    >
                                      {shop.totalReviews} Rating
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 text-center tabular-nums">
                                    {shop.totalReviews > 0 ? (
                                      <span
                                        className={`font-bold text-[14px] ${
                                          isLowRated
                                            ? "text-red-600"
                                            : "text-amber-600"
                                        }`}
                                      >
                                        {shop.averageRating} ★
                                      </span>
                                    ) : (
                                      <span className="text-[12px] text-[#999]">
                                        Belum ada
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedRatingShop(
                                            isExpanded ? null : shop.shopKey
                                          )
                                        }
                                        className={`${btnSm} bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f]`}
                                      >
                                        {isExpanded
                                          ? "Tutup"
                                          : "Lihat Produk"}
                                      </button>
                                      {shop.sellerId && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleWarnOrChatSeller(
                                              shop,
                                              needsWarningAction
                                            )
                                          }
                                          className={`${btnSm} border ${
                                            needsWarningAction
                                              ? "bg-red-600 hover:bg-red-700 border-red-600 text-white"
                                              : "bg-[#f4f9f6] border-[#cde5d6] hover:border-[#2e7d4f] text-[#2e7d4f]"
                                          }`}
                                        >
                                          {needsWarningAction
                                            ? "Tegur Seller"
                                            : "Chat"}
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>

                                {isExpanded && (
                                  <tr className="bg-[#f8faf9]">
                                    <td colSpan="5" className="px-5 py-4">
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
                                          {shop.productsList.map((prod) => {
                                            const isLowProd =
                                              prod.reviewCount > 0 &&
                                              prod.averageRating < 3;
                                            return (
                                              <div
                                                key={prod.id}
                                                className={`rounded-[7px] px-3.5 py-2.5 flex items-center justify-between gap-3 border ${
                                                  isLowProd
                                                    ? "bg-red-50/70 border-red-200"
                                                    : "bg-white border-[#e3e7e5]"
                                                }`}
                                              >
                                                <div className="min-w-0">
                                                  <div className="text-[13px] font-medium text-[#222] truncate">
                                                    {prod.name}
                                                  </div>
                                                  <div className="text-[11.5px] text-[#777] tabular-nums">
                                                    {prod.reviewCount} ulasan
                                                  </div>
                                                </div>
                                                <div className="shrink-0 text-right tabular-nums">
                                                  {prod.reviewCount > 0 ? (
                                                    <span
                                                      className={`text-[13px] font-bold ${
                                                        isLowProd
                                                          ? "text-red-600"
                                                          : "text-amber-600"
                                                      }`}
                                                    >
                                                      {prod.averageRating} ★
                                                    </span>
                                                  ) : (
                                                    <span className="text-[11.5px] text-[#aaa]">
                                                      0 ★
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===== TAB 4: MODERASI PRODUK ===== */}
            {activeTab === "products" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#222]">
                      Moderasi Etalase Produk
                    </h2>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Awasi produk bunga, tanaman hias, dan bibit buah yang
                      tayang di KebunKita
                    </p>
                  </div>
                  <span className="px-2.5 py-1 text-[11.5px] font-medium bg-[#f4f6f5] text-[#555] border border-[#e2e6e4] rounded-[6px] tabular-nums">
                    {products.length} Produk
                  </span>
                </div>

                <div className="divide-y divide-[#efefef]">
                  {products.map((prod) => {
                    const prodImgUrl = getStorageUrl(prod.image);
                    const hasValidProdImg =
                      Boolean(prodImgUrl) && !failedProductImages[prod.id];

                    return (
                      <div
                        key={prod.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#fcfdfc]"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-13 h-13 w-[52px] h-[52px] rounded-[8px] bg-[#f0f0ee] border border-[#e8ebe9] overflow-hidden shrink-0">
                            {hasValidProdImg ? (
                              <img
                                src={prodImgUrl}
                                alt={prod.name}
                                className="w-full h-full object-cover"
                                onError={() =>
                                  setFailedProductImages((prev) => ({
                                    ...prev,
                                    [prod.id]: true,
                                  }))
                                }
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
                            <div className="text-[12px] text-[#777] truncate">
                              Toko:{" "}
                              {prod.shop?.shop_name || prod.farmer?.name || "-"}
                              <span className="mx-1.5 text-[#ccc]">•</span>
                              Kategori: {prod.category?.name || "-"}
                            </div>
                            <div className="text-[13px] font-semibold text-[#c2336f] tabular-nums">
                              Rp {formatRupiah(prod.price)} /{" "}
                              {prod.unit || "pot"}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod)}
                          className={`${btnSm} border border-[#e5b4b4] hover:bg-red-50 text-red-600 shrink-0`}
                        >
                          Hapus Produk
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ===== TAB 5: LAPORAN KOMPLAIN PEMBELI ===== */}
            {activeTab === "disputes" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#222]">
                      Laporan Komplain Pembeli
                    </h2>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Tinjau bukti keluhan pesanan dari pembeli dan tentukan
                      keputusan pengembalian dana atau penerusan ke penjual
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11.5px]">
                    <span className="px-2.5 py-1 rounded-[6px] bg-amber-50 text-amber-700 border border-amber-200 font-medium tabular-nums">
                      Perlu Tinjauan: {stats.open_disputes}
                    </span>
                    <span className="px-2.5 py-1 rounded-[6px] bg-[#f4f6f5] text-[#555] border border-[#e2e6e4] font-medium tabular-nums">
                      Total: {disputes.length}
                    </span>
                  </div>
                </div>

                {disputes.length === 0 ? (
                  <div className="p-14 text-center text-[13.5px] text-[#777]">
                    Tidak ada laporan komplain pembeli saat ini.
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 space-y-3.5 bg-[#fafcfb]">
                    {disputes.map((d) => (
                      <div
                        key={d.id}
                        className="bg-white rounded-[9px] border border-[#e3e7e5] overflow-hidden"
                      >
                        <div className="px-5 py-3 bg-[#fafafa] border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono font-bold text-[12.5px] text-[#222] bg-white px-2.5 py-0.5 rounded-[5px] border border-[#e0e0e0]">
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
                            className={`px-2.5 py-0.5 text-[11px] rounded-[5px] border font-medium ${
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f8faf9] border border-[#e6ede9] rounded-[8px] p-3">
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
                              <p className="text-[13px] text-[#333] leading-relaxed bg-[#fcfcfc] border border-[#efefef] rounded-[8px] px-3.5 py-2.5">
                                {d.description}
                              </p>
                            </div>

                            {d.admin_note && (
                              <div className="bg-[#f1f8f3] border border-[#cde5d6] rounded-[8px] px-3.5 py-2 text-[12.5px] text-[#1f5c39]">
                                <span className="font-semibold">
                                  Catatan Keputusan Admin:
                                </span>{" "}
                                {d.admin_note}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-2 shrink-0 lg:min-w-[180px]">
                            {d.evidence_image && (
                              <button
                                type="button"
                                onClick={() =>
                                  openPreview(
                                    getStorageUrl(d.evidence_image),
                                    `Bukti Komplain #INV-KK-${String(
                                      d.order_id
                                    ).padStart(4, "0")}`
                                  )
                                }
                                className={`${btnOutline} w-full sm:w-auto lg:w-full`}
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
                                className={`${btnPrimary} w-full sm:w-auto lg:w-full`}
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

            {/* ===== TAB 6: PENCAIRAN DANA PENJUAL ===== */}
            {activeTab === "payouts" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#222]">
                      Pencairan Dana ke Rekening Penjual
                    </h2>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Transfer pendapatan bersih penjual ke rekening tujuan dan
                      unggah bukti transfer
                    </p>
                  </div>
                  <div className="text-[12px] text-[#555] bg-[#f8faf9] border border-[#dcebe2] px-3 py-1.5 rounded-[6px] tabular-nums">
                    Total Sudah Dicairkan:{" "}
                    <strong className="text-[#2e7d4f]">
                      Rp {formatRupiah(stats.total_paid_out)}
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
                        className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#fcfdfc]"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[15px] text-[#222]">
                              {p.shop?.shop_name || "Toko"}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[11px] rounded-[5px] border font-medium ${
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

                          <div className="text-[17px] font-bold text-[#2e7d4f] tabular-nums">
                            Rp {formatRupiah(p.amount)}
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
                                openPreview(
                                  getStorageUrl(p.transfer_proof),
                                  `Bukti Transfer — ${
                                    p.shop?.shop_name || "Penjual"
                                  }`
                                )
                              }
                              className={`mt-1.5 ${btnSm} bg-white border border-[#d4d8d6] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f]`}
                            >
                              Lihat Bukti Transfer
                            </button>
                          )}
                        </div>

                        {p.status === "pending" && (
                          <div className="flex items-center gap-2 shrink-0">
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

            {/* ===== TAB 7: LAPORAN KEUANGAN & KOMISI PLATFORM ===== */}
            {activeTab === "commission" && (
              <div className="space-y-4">
                <form
                  onSubmit={handleUpdateCommission}
                  className={`${card} p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
                >
                  <div className="space-y-0.5">
                    <h2 className="text-[16px] font-semibold text-[#222]">
                      Pengaturan Tarif & Laporan Keuangan Platform
                    </h2>
                    <p className="text-[12.5px] text-[#777]">
                      Mencakup rekonsiliasi GMV, potongan refund laporan
                      komplain pembeli, komisi platform, dan arus pencairan dana
                      ke penjual.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                    <div className="flex items-center h-9 border border-[#d4d8d6] rounded-[7px] overflow-hidden bg-white">
                      <span className="px-3 h-full flex items-center text-[12px] text-[#666] bg-[#fafafa] border-r border-[#e5e5e5]">
                        Tarif Komisi
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="50"
                        value={commissionInput}
                        onChange={(e) => setCommissionInput(e.target.value)}
                        className="w-16 h-full px-2 text-[13px] font-semibold text-center tabular-nums focus:outline-none"
                        required
                      />
                      <span className="pr-3 text-[12px] text-[#666]">%</span>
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

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
                  <div
                    className={`${card} p-5 flex flex-col justify-between gap-3.5`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efefef] pb-2.5">
                        <h3 className="text-[14px] font-semibold text-[#222]">
                          Rekonsiliasi GMV
                        </h3>
                        <span className="text-[11px] text-[#888]">
                          Pesanan terbayar
                        </span>
                      </div>

                      <div className="space-y-2 text-[13px] tabular-nums">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[#555]">
                            Transaksi Masuk (Kotor)
                          </span>
                          <span className="font-medium text-[#222]">
                            Rp {formatRupiah(stats.gross_gmv)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center gap-2 text-red-600">
                          <span>
                            Refund Komplain ({stats.refund_count || 0} kasus)
                          </span>
                          <span className="font-medium">
                            − Rp {formatRupiah(stats.refunded_gmv)}
                          </span>
                        </div>

                        {Number(stats.held_dispute_gmv) > 0 && (
                          <div className="flex justify-between items-center gap-2 text-amber-700 text-[12px]">
                            <span>Dana Komplain Aktif</span>
                            <span>
                              Rp {formatRupiah(stats.held_dispute_gmv)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#efefef] flex justify-between items-baseline tabular-nums">
                      <span className="font-semibold text-[13px] text-[#222]">
                        Total GMV Bersih
                      </span>
                      <span className="text-[17px] font-bold text-[#2e7d4f]">
                        Rp {formatRupiah(stats.total_gmv)}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`${card} p-5 flex flex-col justify-between gap-3.5`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efefef] pb-2.5">
                        <h3 className="text-[14px] font-semibold text-[#222]">
                          Komisi Platform ({stats.commission_rate}%)
                        </h3>
                        <span className="text-[11px] text-[#888]">
                          Hak KebunKita
                        </span>
                      </div>

                      <div className="space-y-2 text-[13px] tabular-nums">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[#555]">
                            Estimasi Komisi Awal
                          </span>
                          <span className="font-medium text-[#222]">
                            Rp {formatRupiah(stats.gross_commission)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center gap-2 text-red-600">
                          <span>Komisi Batal (Refund)</span>
                          <span className="font-medium">
                            − Rp {formatRupiah(stats.refunded_commission)}
                          </span>
                        </div>

                        {Number(stats.held_dispute_commission) > 0 && (
                          <div className="flex justify-between items-center gap-2 text-amber-700 text-[12px]">
                            <span>Komisi Tertahan Komplain</span>
                            <span>
                              Rp {formatRupiah(stats.held_dispute_commission)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#efefef] flex justify-between items-baseline tabular-nums">
                      <span className="font-semibold text-[13px] text-[#222]">
                        Komisi Bersih
                      </span>
                      <span className="text-[17px] font-bold text-[#c2336f]">
                        Rp {formatRupiah(stats.total_commission)}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`${card} p-5 flex flex-col justify-between gap-3.5`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efefef] pb-2.5">
                        <h3 className="text-[14px] font-semibold text-[#222]">
                          Dana & Pencairan Penjual
                        </h3>
                        <span className="text-[11px] text-[#888]">
                          Arus kas keluar
                        </span>
                      </div>

                      <div className="space-y-2 text-[13px] tabular-nums">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[#555]">
                            Total Hak Bersih Penjual
                          </span>
                          <span className="font-medium text-[#222]">
                            Rp {formatRupiah(totalSellerNetEntitlement)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center gap-2 text-[#2e7d4f]">
                          <span>Sudah Dicairkan ke Seller</span>
                          <span className="font-medium">
                            − Rp {formatRupiah(totalPayoutApproved)}
                          </span>
                        </div>

                        {totalPayoutPending > 0 && (
                          <div className="flex justify-between items-center gap-2 text-amber-700 text-[12px]">
                            <span>Pengajuan Pending Transfer</span>
                            <span>Rp {formatRupiah(totalPayoutPending)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#efefef] flex justify-between items-baseline tabular-nums">
                      <span className="font-semibold text-[13px] text-[#222]">
                        Sisa Saldo di Platform
                      </span>
                      <span className="text-[17px] font-bold text-[#222]">
                        Rp {formatRupiah(remainingSellerEscrow)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`${card} overflow-hidden`}>
                  <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3 bg-[#f8fbf9]">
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
                          className={`${btnSm} bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 print:hidden`}
                        >
                          {stats.pending_payouts} Menunggu Transfer →
                        </button>
                      )}
                      <span className="px-2.5 py-1 text-[11.5px] font-semibold bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[5px] tabular-nums">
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
                      <table className="w-full min-w-[720px] text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11px] text-[#666] uppercase tracking-wider">
                            <th className="py-3 px-5 font-semibold">
                              Tanggal & Toko
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              Rekening Tujuan
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              Status Pencairan
                            </th>
                            <th className="py-3 px-5 font-semibold text-right">
                              Nominal Penarikan
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#efefef]">
                          {payouts.map((p) => (
                            <tr key={p.id} className="hover:bg-[#fafafa]">
                              <td className="py-3.5 px-5 space-y-0.5">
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
                                  <span className="px-2.5 py-0.5 text-[11px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[5px]">
                                    Sudah Ditransfer
                                  </span>
                                ) : p.status === "pending" ? (
                                  <span className="px-2.5 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 rounded-[5px]">
                                    Menunggu Transfer
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 text-[11px] font-medium bg-red-50 text-red-700 border border-red-200 rounded-[5px]">
                                    Ditolak
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap font-bold text-[#2e7d4f] tabular-nums">
                                Rp {formatRupiah(p.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className={`${card} overflow-hidden`}>
                  {!activeShopGroup ? (
                    <>
                      <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h3 className="font-semibold text-[15px] text-[#222]">
                            Rincian Transaksi & Komisi per Toko
                          </h3>
                          <p className="text-[12.5px] text-[#777] mt-0.5">
                            Klik nama toko untuk melihat daftar lengkap invoice
                            dan pembeli dari toko tersebut
                          </p>
                        </div>
                        <span className="px-2.5 py-1 text-[11.5px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[5px] tabular-nums">
                          {shopCommissionGroups.length} Toko Bertransaksi
                        </span>
                      </div>

                      {shopCommissionGroups.length === 0 ? (
                        <div className="p-12 text-center text-[13.5px] text-[#777]">
                          Belum ada toko yang memiliki riwayat transaksi.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[680px] text-left border-collapse text-[13px]">
                            <thead>
                              <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11px] text-[#666] uppercase tracking-wider">
                                <th className="py-3 px-5 font-semibold">
                                  Nama Toko
                                </th>
                                <th className="py-3 px-4 font-semibold">
                                  Jumlah Transaksi
                                </th>
                                <th className="py-3 px-4 font-semibold text-right">
                                  Total Transaksi
                                </th>
                                <th className="py-3 px-5 font-semibold text-right">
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
                                  <td className="py-3.5 px-5">
                                    <div className="flex items-center gap-2">
                                      <span className="font-semibold text-[14px] text-[#222] group-hover:text-[#2e7d4f]">
                                        {group.shopName}
                                      </span>
                                      <span className="text-[11.5px] text-[#2e7d4f] font-medium">
                                        Lihat Invoice →
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                                    <span className="px-2 py-0.5 text-[11px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[5px]">
                                      {group.validCount} Sah
                                    </span>
                                    {group.refundedCount > 0 && (
                                      <span className="ml-1.5 px-2 py-0.5 text-[11px] font-medium bg-red-50 text-red-600 border border-red-200 rounded-[5px]">
                                        {group.refundedCount} Refund
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap font-semibold text-[#222] tabular-nums">
                                    Rp{" "}
                                    {formatRupiah(group.totalTransactionAmount)}
                                  </td>
                                  <td className="py-3.5 px-5 text-right whitespace-nowrap font-bold text-[#c2336f] tabular-nums">
                                    Rp{" "}
                                    {formatRupiah(group.totalCommissionAmount)}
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
                      <div className="px-5 py-4 border-b border-[#efefef] bg-[#f8fbf9] flex flex-wrap items-center justify-between gap-3">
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
                            <p className="text-[12px] text-[#666] tabular-nums">
                              Total:{" "}
                              <strong>
                                Rp{" "}
                                {formatRupiah(
                                  activeShopGroup.totalTransactionAmount
                                )}
                              </strong>{" "}
                              • Komisi:{" "}
                              <strong className="text-[#c2336f]">
                                Rp{" "}
                                {formatRupiah(
                                  activeShopGroup.totalCommissionAmount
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
                              className={`${btnSm} border ${
                                reportFilter === f.id
                                  ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f]"
                                  : "border-[#e0e0e0] bg-white text-[#555] hover:border-[#2e7d4f]"
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[680px] text-left border-collapse text-[13px]">
                          <thead>
                            <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11px] text-[#666] uppercase tracking-wider">
                              <th className="py-3 px-5 font-semibold">
                                Invoice & Pembeli
                              </th>
                              <th className="py-3 px-4 font-semibold">
                                Status
                              </th>
                              <th className="py-3 px-4 font-semibold text-right">
                                Nilai Transaksi
                              </th>
                              <th className="py-3 px-5 font-semibold text-right">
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
                                <td className="py-3.5 px-5">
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
                                    <span className="px-2 py-0.5 text-[11px] font-medium bg-red-50 text-red-700 border border-red-200 rounded-[5px]">
                                      Refund
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 text-[11px] font-medium bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[5px]">
                                      Transaksi Sah
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap font-medium text-[#222] tabular-nums">
                                  {item.is_refunded
                                    ? "Rp 0"
                                    : `Rp ${formatRupiah(item.gross_amount)}`}
                                </td>
                                <td className="py-3.5 px-5 text-right whitespace-nowrap font-semibold text-[#c2336f] tabular-nums">
                                  {item.is_refunded
                                    ? "Rp 0"
                                    : `Rp ${formatRupiah(item.admin_fee)}`}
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

            {/* ===== TAB 8: DAFTAR PENGGUNA ===== */}
            {activeTab === "users" && (
              <div className={`${card} overflow-hidden`}>
                <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#222]">
                      Daftar Pengguna Terdaftar
                    </h2>
                    <p className="text-[12.5px] text-[#777] mt-0.5">
                      Seluruh akun pembeli, penjual, mitra kurir, dan
                      administrator KebunKita
                    </p>
                  </div>
                  <span className="px-2.5 py-1 text-[11.5px] font-medium bg-[#f4f6f5] text-[#555] border border-[#e2e6e4] rounded-[6px] tabular-nums">
                    {users.length} Akun
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-[#fafafa] border-b border-[#efefef] text-[11px] text-[#666] uppercase tracking-wider">
                        <th className="py-3 px-5 font-semibold">Nama</th>
                        <th className="py-3 px-4 font-semibold">Email</th>
                        <th className="py-3 px-4 font-semibold">No. HP</th>
                        <th className="py-3 px-5 font-semibold text-right">
                          Peran
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#efefef]">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-[#fcfdfc]">
                          <td className="py-3 px-5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-[#e6f2ea] text-[#2e7d4f] text-[12px] font-semibold flex items-center justify-center shrink-0">
                                {(u.name || "U").charAt(0).toUpperCase()}
                              </div>
                              <span className="font-medium text-[#222]">
                                {u.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#666]">{u.email}</td>
                          <td className="py-3 px-4 text-[#666] tabular-nums">
                            {u.phone || "-"}
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${
                                u.role === "admin"
                                  ? "bg-purple-50 text-purple-700 border-purple-200"
                                  : u.role === "petani"
                                  ? "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                                  : u.role === "courier" || u.role === "kurir"
                                  ? "bg-sky-50 text-sky-700 border-sky-200"
                                  : "bg-[#f5f5f5] text-[#666] border-[#e0e0e0]"
                              }`}
                            >
                              {u.role === "admin"
                                ? "Admin"
                                : u.role === "petani"
                                ? "Penjual"
                                : u.role === "courier" || u.role === "kurir"
                                ? "Mitra Kurir"
                                : "Pembeli"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAL TOLAK / NONAKTIFKAN MITRA KURIR */}
      {rejectCourierModal.show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectCourier}
            className="bg-white rounded-[10px] max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-[15.5px] font-semibold">
              {rejectCourierModal.courier?.verification_status === "approved"
                ? `Nonaktifkan Mitra Kurir "${rejectCourierModal.courier?.name}"`
                : `Tolak Pengajuan Kurir "${rejectCourierModal.courier?.name}"`}
            </h3>
            <div>
              <label className="block text-[13px] text-[#555] mb-1.5">
                Alasan Penolakan / Penonaktifan
              </label>
              <textarea
                rows="3"
                value={courierRejectionReason}
                onChange={(e) => setCourierRejectionReason(e.target.value)}
                placeholder="Contoh: Foto identitas kurang jelas atau nomor plat kendaraan tidak sesuai..."
                className={inputBase}
                required
              ></textarea>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setRejectCourierModal({ show: false, courier: null })
                }
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingAction}
                className={btnDanger}
              >
                {processingAction ? "Memproses..." : "Kirim Keputusan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL TOLAK TOKO */}
      {rejectModal.show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectShop}
            className="bg-white rounded-[10px] max-w-md w-full p-6 space-y-4 shadow-xl"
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
                placeholder="Contoh: Foto area kebun/nursery kurang jelas atau alamat kebun belum lengkap..."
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

      {/* MODAL HAPUS TOKO BESERTA ALASAN */}
      {deleteShopModal.show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleDeleteShop}
            className="bg-white rounded-[10px] max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="space-y-1">
              <h3 className="text-[15.5px] font-semibold text-red-700">
                Hapus Toko "{deleteShopModal.shop?.shop_name}"
              </h3>
              <p className="text-[12.5px] text-[#666] leading-relaxed">
                Tindakan ini akan menghapus data toko beserta seluruh produk
                yang tayang, mengubah status pemilik menjadi pembeli biasa, dan
                mengirimkan notifikasi alasan ke pemilik toko.
              </p>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#444] mb-1.5">
                Alasan Penghapusan Toko <span className="text-red-500">*</span>
              </label>
              <textarea
                rows="3"
                value={deletionReason}
                onChange={(e) => setDeletionReason(e.target.value)}
                placeholder="Contoh: Toko menjual produk fiktif / tidak sesuai ketentuan marketplace KebunKita..."
                className={inputBase}
                required
              ></textarea>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  setDeleteShopModal({ show: false, shop: null })
                }
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingAction}
                className={btnDanger}
              >
                {processingAction ? "Menghapus..." : "Hapus Toko Permanen"}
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
            className="bg-white rounded-[10px] max-w-md w-full p-6 space-y-4 shadow-xl"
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
            className="bg-white rounded-[10px] max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-[15.5px] font-semibold">
              {payoutModal.action === "approve"
                ? `Konfirmasi Transfer Rp ${formatRupiah(
                    payoutModal.payout?.amount
                  )}`
                : "Tolak Pengajuan Pencairan Dana"}
            </h3>

            <div className="bg-[#f8faf9] border border-[#e0ece5] p-3.5 rounded-[7px] text-[12.5px] space-y-1">
              <div>
                Toko: <strong>{payoutModal.payout?.shop?.shop_name}</strong>
              </div>
              <div>
                Bank: <strong>{payoutModal.payout?.bank_name}</strong> •{" "}
                <span className="font-mono">
                  {payoutModal.payout?.account_number}
                </span>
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
                  className="w-full text-[12.5px] border border-[#d4d8d6] rounded-[7px] p-2"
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

      {/* MODAL PRATINJAU GAMBAR / FOTO KURIR */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            className="max-w-xl w-full bg-white rounded-[12px] overflow-hidden shadow-2xl cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 flex items-center justify-between border-b border-[#efefef]">
              <h4 className="text-[14px] font-semibold text-[#222] truncate pr-4">
                {previewTitle}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="w-7 h-7 rounded-full hover:bg-[#f2f2f2] text-[#666] hover:text-[#222] flex items-center justify-center text-[14px] cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-[#f8faf9] flex items-center justify-center min-h-[180px]">
              {previewError ? (
                <div className="text-center space-y-2 py-6 px-4">
                  <div className="text-[13.5px] font-medium text-[#444]">
                    Foto tidak dapat dimuat di sini.
                  </div>
                  <p className="text-[12px] text-[#777]">
                    Pastikan tunnel backend kurir aktif atau coba buka langsung
                    lewat tab baru.
                  </p>
                </div>
              ) : (
                <img
                  src={previewImage}
                  alt={previewTitle}
                  onError={() => setPreviewError(true)}
                  className="w-full max-h-[70vh] object-contain rounded-[8px]"
                />
              )}
            </div>

            <div className="px-5 py-3 border-t border-[#efefef] flex items-center justify-end gap-2">
              <a
                href={previewImage}
                target="_blank"
                rel="noreferrer"
                className={`${btnSm} bg-white border border-[#2e7d4f] text-[#2e7d4f] hover:bg-[#e6f2ea]`}
              >
                Buka di Tab Baru
              </a>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className={btnPrimary}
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
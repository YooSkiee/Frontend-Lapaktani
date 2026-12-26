import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  MessageCircle,
  Package,
  ClipboardList,
  BarChart3,
  Wallet,
  User,
  Store,
  AlertTriangle,
  ShieldAlert,
  Download,
  Printer,
  TrendingUp,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  Banknote,
  Info,
  X,
  Loader2,
  ReceiptText,
  Sparkles,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";
const STORAGE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

const PERIOD_OPTIONS = [
  { id: "7d", label: "7 Hari" },
  { id: "30d", label: "30 Hari" },
  { id: "6m", label: "6 Bulan" },
  { id: "all", label: "Semua" },
];

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function resolvePublicUrl(path) {
  if (!path) return "";
  const raw = String(path).trim();
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `${STORAGE_URL}/${raw.replace(/^\/+/, "")}`;
}

function parseDateSafe(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function normalizeStatus(status) {
  const s = String(status || "").toLowerCase().trim();
  if (s === "pending") return "pending";
  if (s === "dibayar" || s === "paid") return "dibayar";
  if (s === "dikirim" || s === "shipped") return "dikirim";
  if (
    s === "dibatalkan" ||
    s === "batal" ||
    s === "cancelled" ||
    s === "canceled" ||
    s === "ditolak"
  ) {
    return "dibatalkan";
  }
  return "selesai";
}

function getStatusMeta(status) {
  const key = normalizeStatus(status);
  switch (key) {
    case "pending":
      return {
        key,
        label: "Belum Dibayar",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        barClass: "bg-amber-400",
        dotClass: "bg-amber-400",
        Icon: Clock,
      };
    case "dibayar":
      return {
        key,
        label: "Sudah Dibayar",
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
        barClass: "bg-sky-500",
        dotClass: "bg-sky-500",
        Icon: Banknote,
      };
    case "dikirim":
      return {
        key,
        label: "Dikirim",
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
        barClass: "bg-indigo-500",
        dotClass: "bg-indigo-500",
        Icon: Truck,
      };
    case "dibatalkan":
      return {
        key,
        label: "Dibatalkan",
        badgeClass: "bg-red-50 text-red-600 border-red-200",
        barClass: "bg-red-400",
        dotClass: "bg-red-400",
        Icon: XCircle,
      };
    default:
      return {
        key: "selesai",
        label: status ? String(status) : "Selesai",
        badgeClass: "bg-[#eef6f1] text-[#2e7d4f] border-[#cde3d5]",
        barClass: "bg-[#2e7d4f]",
        dotClass: "bg-[#2e7d4f]",
        Icon: CheckCircle2,
      };
  }
}

function formatRupiah(value) {
  return `Rp ${Math.floor(Number(value || 0)).toLocaleString("id-ID")}`;
}

function formatShortRupiah(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000_000) {
    return `Rp ${(num / 1_000_000_000)
      .toFixed(1)
      .replace(".", ",")
      .replace(/,0$/, "")}M`;
  }
  if (num >= 1_000_000) {
    return `Rp ${(num / 1_000_000)
      .toFixed(1)
      .replace(".", ",")
      .replace(/,0$/, "")}jt`;
  }
  if (num >= 1_000) {
    return `Rp ${Math.round(num / 1_000)}rb`;
  }
  return `Rp ${Math.round(num)}`;
}

function getNiceMax(maxVal, mode) {
  if (!maxVal || maxVal <= 0) {
    return mode === "revenue" ? 100000 : 4;
  }
  if (mode === "orders") {
    return Math.max(4, Math.ceil(maxVal / 4) * 4);
  }
  const steps = [
    10000, 20000, 40000, 50000, 100000, 200000, 250000, 500000, 1000000,
    2000000, 2500000, 5000000, 10000000, 20000000, 50000000, 100000000,
  ];
  const rawStep = maxVal / 4;
  const chosenStep =
    steps.find((s) => s >= rawStep) || Math.ceil(rawStep / 10000000) * 10000000;
  return chosenStep * 4;
}

function csvCell(value) {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function Analytics() {
  const [allOrders, setAllOrders] = useState([]);
  const [period, setPeriod] = useState("30d");
  const [chartMetric, setChartMetric] = useState("revenue"); // "revenue" | "orders"
  const [activeBarKey, setActiveBarKey] = useState(null);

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

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (!withdrawModal && !previewProof) return;
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        setWithdrawModal(false);
        setPreviewProof(null);
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [withdrawModal, previewProof]);

  useEffect(() => {
    setActiveBarKey(null);
  }, [period, chartMetric]);

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3500);
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const fetchAllData = async () => {
    try {
      const [ordersRes, payoutsRes, userRes] = await Promise.all([
        fetch(`${API_BASE}/farmer/orders`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch(`${API_BASE}/farmer/payouts`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch(`${API_BASE}/user`, {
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
        const myOrders = ordersResult.data
          .map((order) => {
            const myItems =
              order.items?.filter(
                (item) =>
                  activeUserId != null &&
                  String(item.product?.farmer_id) === String(activeUserId)
              ) || [];
            const myTotal = myItems.reduce(
              (sum, item) =>
                sum + Number(item.price || 0) * Number(item.quantity || 0),
              0
            );

            return {
              ...order,
              items: myItems,
              total_price: myTotal,
            };
          })
          .filter((order) => order.items.length > 0)
          .sort((a, b) => {
            const da = parseDateSafe(a.created_at)?.getTime() || 0;
            const db = parseDateSafe(b.created_at)?.getTime() || 0;
            return db - da;
          });

        setAllOrders(myOrders);
      }

      const payoutsResult = await payoutsRes.json();
      if (payoutsResult.success) {
        setShopInfo(payoutsResult.shop || {});
        setAvatarFailed(false);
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
      showToast("Gagal memuat data statistik toko.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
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
      const res = await fetch(`${API_BASE}/farmer/payouts`, {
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
      });

      const result = await res.json();
      if (res.ok && result.success) {
        showToast(
          result.message || "Pengajuan penarikan berhasil dikirim.",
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
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setSubmittingPayout(false);
    }
  };

  // ===== OLAH DATA LAPORAN, GRAFIK & ANALISIS =====
  const report = useMemo(() => {
    const commissionRate = Number(wallet.commission_rate || 5);
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    let startDate = null;
    if (period === "7d") {
      startDate = new Date(todayStart);
      startDate.setDate(startDate.getDate() - 6);
    } else if (period === "30d") {
      startDate = new Date(todayStart);
      startDate.setDate(startDate.getDate() - 29);
    } else if (period === "6m") {
      startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    }

    const filteredOrders = allOrders.filter((order) => {
      if (!startDate) return true;
      const d = parseDateSafe(order.created_at);
      return d ? d >= startDate : false;
    });

    const validOrders = filteredOrders.filter(
      (o) => normalizeStatus(o.status) !== "dibatalkan"
    );

    let totalRevenue = 0;
    let totalItemsSold = 0;

    const statusCounts = {
      pending: { count: 0, revenue: 0 },
      dibayar: { count: 0, revenue: 0 },
      dikirim: { count: 0, revenue: 0 },
      selesai: { count: 0, revenue: 0 },
      dibatalkan: { count: 0, revenue: 0 },
    };

    const productMap = new Map();

    filteredOrders.forEach((order) => {
      const sKey = normalizeStatus(order.status);
      const orderTotal = Number(order.total_price || 0);
      statusCounts[sKey].count += 1;
      statusCounts[sKey].revenue += orderTotal;

      if (sKey !== "dibatalkan") {
        totalRevenue += orderTotal;
        order.items.forEach((item) => {
          const qty = Number(item.quantity || 0);
          const lineRevenue = Number(item.price || 0) * qty;
          totalItemsSold += qty;

          const pKey = String(
            item.product?.id ?? item.product_id ?? item.product?.name ?? "Produk"
          );
          const prev = productMap.get(pKey) || {
            key: pKey,
            id: item.product?.id ?? item.product_id,
            name: item.product?.name || "Produk Toko",
            unit: item.product?.unit || "pcs",
            image: item.product?.image || "",
            qty: 0,
            revenue: 0,
            orderCount: 0,
          };
          prev.qty += qty;
          prev.revenue += lineRevenue;
          prev.orderCount += 1;
          productMap.set(pKey, prev);
        });
      }
    });

    const estimatedCommission = totalRevenue * (commissionRate / 100);
    const estimatedNet = totalRevenue - estimatedCommission;
    const avgOrderValue =
      validOrders.length > 0 ? totalRevenue / validOrders.length : 0;
    const completionRate =
      validOrders.length > 0
        ? Math.round((statusCounts.selesai.count / validOrders.length) * 100)
        : 0;

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Susun bucket grafik sesuai periode
    const buckets = [];
    const bucketMap = new Map();

    if (period === "7d" || period === "30d") {
      const days = period === "7d" ? 7 : 30;
      for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const key = toDateKey(d);
        const shortLabel = `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`;
        const tickLabel =
          period === "7d"
            ? shortLabel
            : i % 5 === 0 || i === days - 1
            ? `${d.getDate()}/${d.getMonth() + 1}`
            : "";
        const entry = {
          key,
          label: shortLabel,
          tickLabel,
          revenue: 0,
          orders: 0,
          items: 0,
        };
        buckets.push(entry);
        bucketMap.set(key, entry);
      }
      validOrders.forEach((order) => {
        const d = parseDateSafe(order.created_at);
        if (!d) return;
        const entry = bucketMap.get(toDateKey(d));
        if (entry) {
          entry.revenue += Number(order.total_price || 0);
          entry.orders += 1;
          entry.items += order.items.reduce(
            (sum, it) => sum + Number(it.quantity || 0),
            0
          );
        }
      });
    } else {
      let monthStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      if (period === "all" && validOrders.length > 0) {
        let earliest = now;
        validOrders.forEach((order) => {
          const d = parseDateSafe(order.created_at);
          if (d && d < earliest) earliest = d;
        });
        monthStart = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
      }

      const monthEnd = new Date(now.getFullYear(), now.getMonth(), 1);
      const cursor = new Date(monthStart);
      while (cursor <= monthEnd) {
        const key = toMonthKey(cursor);
        const label = `${SHORT_MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`;
        const tickLabel =
          monthStart.getFullYear() === monthEnd.getFullYear()
            ? SHORT_MONTHS[cursor.getMonth()]
            : `${SHORT_MONTHS[cursor.getMonth()]} '${String(
                cursor.getFullYear()
              ).slice(-2)}`;
        const entry = {
          key,
          label,
          tickLabel,
          revenue: 0,
          orders: 0,
          items: 0,
        };
        buckets.push(entry);
        bucketMap.set(key, entry);
        cursor.setMonth(cursor.getMonth() + 1);
      }

      validOrders.forEach((order) => {
        const d = parseDateSafe(order.created_at);
        if (!d) return;
        const entry = bucketMap.get(toMonthKey(d));
        if (entry) {
          entry.revenue += Number(order.total_price || 0);
          entry.orders += 1;
          entry.items += order.items.reduce(
            (sum, it) => sum + Number(it.quantity || 0),
            0
          );
        }
      });
    }

    const peakRevenueBucket = buckets.reduce(
      (best, cur) => (cur.revenue > (best?.revenue || 0) ? cur : best),
      null
    );
    const peakOrderBucket = buckets.reduce(
      (best, cur) => (cur.orders > (best?.orders || 0) ? cur : best),
      null
    );

    // Insight ringkas berbasis data aktual
    const insights = [];
    if (validOrders.length === 0) {
      insights.push(
        "Belum ada transaksi selesai atau berjalan pada periode ini. Coba perluas rentang waktu ke Semua atau bagikan link etalase tokomu."
      );
    } else {
      if (peakRevenueBucket && peakRevenueBucket.revenue > 0) {
        insights.push(
          `Puncak penjualan terjadi pada ${peakRevenueBucket.label} dengan omzet ${formatRupiah(
            peakRevenueBucket.revenue
          )} (${peakRevenueBucket.orders} pesanan).`
        );
      }
      if (topProducts[0] && totalRevenue > 0) {
        const share = Math.round((topProducts[0].revenue / totalRevenue) * 100);
        insights.push(
          `Produk terlaris: ${topProducts[0].name} menyumbang ${share}% total omzet (${topProducts[0].qty} ${topProducts[0].unit} terjual).`
        );
      }
      if (statusCounts.dibayar.count > 0) {
        insights.push(
          `Ada ${statusCounts.dibayar.count} pesanan sudah dibayar yang menunggu dikirim.`
        );
      } else if (statusCounts.pending.count > 0) {
        insights.push(
          `${statusCounts.pending.count} pesanan masih menunggu pembayaran dari pembeli.`
        );
      } else if (statusCounts.selesai.count > 0) {
        insights.push(
          `${completionRate}% pesanan pada periode ini sudah selesai diterima pembeli.`
        );
      }
    }

    return {
      commissionRate,
      filteredOrders,
      validOrders,
      recentOrders: filteredOrders.slice(0, 5),
      totalRevenue,
      estimatedCommission,
      estimatedNet,
      totalItemsSold,
      avgOrderValue,
      completionRate,
      statusCounts,
      topProducts,
      buckets,
      peakRevenueBucket,
      peakOrderBucket,
      insights,
    };
  }, [allOrders, period, wallet.commission_rate]);

  const handleExportCsv = () => {
    if (report.filteredOrders.length === 0) {
      showToast(
        "Belum ada data transaksi pada periode ini untuk diunduh.",
        "error"
      );
      return;
    }

    const headers = [
      "No Invoice",
      "Tanggal",
      "Pembeli",
      "Status",
      "Daftar Produk",
      "Total Item",
      "Omzet Kotor (Rp)",
      `Estimasi Komisi ${report.commissionRate}% (Rp)`,
      "Estimasi Bersih (Rp)",
    ];

    const rows = report.filteredOrders.map((order) => {
      const sMeta = getStatusMeta(order.status);
      const isCanceled = sMeta.key === "dibatalkan";
      const gross = Math.floor(Number(order.total_price || 0));
      const comm = isCanceled
        ? 0
        : Math.floor(gross * (report.commissionRate / 100));
      const net = isCanceled ? 0 : gross - comm;
      const itemQty = order.items.reduce(
        (sum, it) => sum + Number(it.quantity || 0),
        0
      );
      const productList = order.items
        .map(
          (it) => `${it.product?.name || "Produk"} (${it.quantity} ${
            it.product?.unit || "pcs"
          })`
        )
        .join("; ");

      return [
        `INV-KK-${String(order.id).padStart(4, "0")}`,
        formatDate(order.created_at),
        order.user?.name || "Pembeli",
        sMeta.label,
        productList,
        itemQty,
        isCanceled ? 0 : gross,
        comm,
        net,
      ]
        .map(csvCell)
        .join(",");
    });

    const csvContent =
      "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-penjualan-kebunkita-${period}-${toDateKey(
      new Date()
    )}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Laporan CSV berhasil diunduh.", "success");
  };

  const formatDate = (d) => {
    const parsed = parseDateSafe(d);
    if (!parsed) return "-";
    return parsed.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const avatarPath =
    shopInfo?.logo || currentUser?.avatar || shopInfo?.user?.avatar;
  const avatarUrl = avatarPath ? resolvePublicUrl(avatarPath) : null;
  const displayShopName =
    shopInfo?.shop_name || currentUser?.name || "Toko KebunKita";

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

  const periodLabel =
    PERIOD_OPTIONS.find((p) => p.id === period)?.label || "30 Hari";

  // Hitung skala grafik
  const maxChartValue = Math.max(
    0,
    ...report.buckets.map((b) =>
      chartMetric === "revenue" ? b.revenue : b.orders
    )
  );
  const yAxisMax = getNiceMax(maxChartValue, chartMetric);
  const yTicks = [4, 3, 2, 1, 0].map((step) => (yAxisMax / 4) * step);
  const peakKey =
    chartMetric === "revenue"
      ? report.peakRevenueBucket?.revenue > 0
        ? report.peakRevenueBucket.key
        : null
      : report.peakOrderBucket?.orders > 0
      ? report.peakOrderBucket.key
      : null;

  const activeBar =
    report.buckets.find((b) => b.key === activeBarKey) ||
    report.buckets.find((b) => b.key === peakKey) ||
    null;

  const totalStatusCount = report.filteredOrders.length;
  const statusRows = [
    { key: "selesai", ...getStatusMeta("selesai") },
    { key: "dikirim", ...getStatusMeta("dikirim") },
    { key: "dibayar", ...getStatusMeta("dibayar") },
    { key: "pending", ...getStatusMeta("pending") },
    { key: "dibatalkan", ...getStatusMeta("dibatalkan") },
  ].map((meta) => ({
    ...meta,
    count: report.statusCounts[meta.key]?.count || 0,
    revenue: report.statusCounts[meta.key]?.revenue || 0,
  }));

  const maxProductRevenue = report.topProducts[0]?.revenue || 0;

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8]";
  const sideGroup = "text-[11.5px] font-medium text-[#888] mb-1.5 px-3";
  const sideLink =
    "flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";
  const btnOutlineSm =
    "px-3 h-9 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[12.5px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-16 md:pb-0 print:bg-white print:pb-0">
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-[70] w-[90%] max-w-md md:w-auto transition-all duration-300 print:hidden ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`px-4 py-2.5 rounded-[4px] shadow-md text-[13px] text-center text-white ${
            toast.type === "success" ? "bg-[#222]" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      </div>

      {/* HEADER (seragam dengan ManageProducts.jsx & EditProduct.jsx) */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white print:hidden">
        <div className="hidden md:block border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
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

            <div className="flex items-center gap-5">
              <Link to="/my-orders" className={topLink}>
                Pesanan Saya
              </Link>
              <NotificationBell />
              <Link to="/chat" className={topLink}>
                Chat
              </Link>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 hover:opacity-85 transition-opacity"
                  aria-expanded={isMenuOpen}
                >
                  <span className="w-5 h-5 rounded-full bg-white text-[#2e7d4f] text-[11px] font-bold flex items-center justify-center shrink-0">
                    {currentUser?.name
                      ? currentUser.name.charAt(0).toUpperCase()
                      : "S"}
                  </span>
                  <span className="max-w-[150px] truncate">
                    {currentUser?.name || "Akun Penjual"}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                </button>

                {isMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white text-[#222] rounded-[4px] border border-[#e0e0e0] shadow-md py-1 text-[13px] z-50">
                    <Link
                      to="/profile"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
                    >
                      Profil Saya
                    </Link>
                    <Link
                      to="/my-orders"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
                    >
                      Pesanan Saya
                    </Link>
                    <Link
                      to="/chat"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
                    >
                      Chat
                    </Link>

                    <div className="my-1 border-t border-[#efefef]" />
                    <Link
                      to="/manage-products"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
                    >
                      Kelola Produk
                    </Link>
                    <Link
                      to="/incoming-orders"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
                    >
                      Pesanan Masuk
                    </Link>
                    <Link
                      to="/analytics"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5] font-medium text-[#2e7d4f]"
                    >
                      Statistik Toko
                    </Link>

                    {currentUser?.role === "admin" && (
                      <>
                        <div className="my-1 border-t border-[#efefef]" />
                        <Link
                          to="/admin"
                          onClick={() => setIsMenuOpen(false)}
                          className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
                        >
                          Admin Centre
                        </Link>
                      </>
                    )}

                    <div className="my-1 border-t border-[#efefef]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-3.5 py-2 text-red-600 hover:bg-red-50"
                    >
                      Keluar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2.5 md:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <Link
              to="/"
              className="md:hidden w-8 h-8 rounded-[4px] hover:bg-white/10 flex items-center justify-center shrink-0"
              title="Kembali"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <Link
              to="/"
              className="hidden md:inline-block text-[26px] font-bold tracking-tight leading-none text-white shrink-0"
            >
              KebunKita
            </Link>
            <span className="hidden md:inline-block h-5 w-px bg-white/30" />
            <span className="text-[15px] md:text-[16px] text-white md:text-white/90 truncate">
              <span className="md:hidden">Laporan & Saldo</span>
              <span className="hidden md:inline">Seller Centre</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>
            <Link
              to="/chat"
              className="md:hidden p-1.5 text-white hover:opacity-80 transition-opacity"
              title="Chat"
              aria-label="Chat"
            >
              <MessageCircle className="w-5 h-5" strokeWidth={1.8} />
            </Link>
            <Link
              to="/profile"
              className="hidden md:inline-block text-[12.5px] font-medium border border-white/45 hover:bg-white/10 px-3.5 py-1.5 rounded-[4px] transition-colors"
            >
              Profil & Foto Kebun
            </Link>
            <Link
              to={currentUser?.id ? `/shop/${currentUser.id}` : "/"}
              className="hidden md:inline-block text-[12.5px] font-medium bg-white/15 hover:bg-white/25 px-3.5 py-1.5 rounded-[4px] transition-colors"
            >
              Lihat Etalase Toko
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-2.5 md:px-4 pt-3 md:pt-4 print:px-0 print:pt-0 print:max-w-none">
        {/* KOP KHUSUS CETAK / PDF */}
        <div className="hidden print:flex items-end justify-between border-b-2 border-[#2e7d4f] pb-3 mb-4">
          <div>
            <div className="text-[20px] font-bold text-[#1f1f1f]">
              Laporan Penjualan — {displayShopName}
            </div>
            <div className="text-[12px] text-[#555] mt-0.5">
              KebunKita Seller Centre • Periode: {periodLabel}
            </div>
          </div>
          <div className="text-right text-[11.5px] text-[#666]">
            Dicetak pada {formatDate(new Date())}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-start print:block">
          {/* SIDEBAR (desktop) */}
          <aside
            className={`hidden lg:block lg:col-span-3 ${card} p-4 space-y-4 print:hidden`}
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[#efefef]">
              {avatarUrl && !avatarFailed ? (
                <img
                  src={avatarUrl}
                  alt={displayShopName}
                  onError={() => setAvatarFailed(true)}
                  className="w-11 h-11 rounded-full object-cover border border-[#e5e5e5] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] font-bold text-[16px] flex items-center justify-center shrink-0">
                  {displayShopName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-[14px] text-[#222] truncate">
                  {displayShopName}
                </div>
                {isSuspended ? (
                  <div className="text-[12px] text-red-600 font-semibold">
                    Toko Diblokir Sementara
                  </div>
                ) : highestWarning ? (
                  <div className="text-[12px] text-[#b45309] font-semibold">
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
              <div className={sideGroup}>Produk & Rekening</div>
              <div className="space-y-0.5">
                <Link to="/manage-products" className={sideLink}>
                  <Package className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Produk Saya & Rekening Toko</span>
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Pesanan & Performa</div>
              <div className="space-y-0.5">
                <Link to="/incoming-orders" className={sideLink}>
                  <ClipboardList className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Pesanan Masuk</span>
                </Link>
                <Link
                  to="/analytics"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[4px] bg-[#eef6f1] text-[#2e7d4f] font-medium text-[13px]"
                >
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  <span>Statistik & Saldo Toko</span>
                </Link>
                <Link to="/chat" className={sideLink}>
                  <MessageCircle className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Chat Pembeli</span>
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Toko & Profil</div>
              <div className="space-y-0.5">
                <Link to="/profile" className={sideLink}>
                  <User className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Edit Profil & Foto Kebun</span>
                </Link>
                {currentUser?.id && (
                  <Link to={`/shop/${currentUser.id}`} className={sideLink}>
                    <Store className="w-4 h-4 shrink-0 text-[#757575]" />
                    <span>Lihat Etalase Publik</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Bantuan Platform</div>
              <Link
                to={adminChatPath}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] text-[13px] text-[#444] hover:bg-[#f4faf6] hover:text-[#2e7d4f] transition-colors"
              >
                <span>Hubungi Admin KebunKita</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#2e7d4f] shrink-0" />
              </Link>
            </div>
          </aside>

          {/* KONTEN UTAMA */}
          <div className="lg:col-span-9 space-y-3 min-w-0">
            {/* TAB NAVIGASI RINGKAS (HP/tablet) */}
            <nav
              className={`lg:hidden ${card} flex overflow-x-auto no-scrollbar px-1 print:hidden`}
            >
              {[
                { to: "/manage-products", label: "Produk Saya" },
                { to: "/incoming-orders", label: "Pesanan Masuk" },
                {
                  to: "/analytics",
                  label: "Statistik & Saldo",
                  active: true,
                },
                { to: "/profile", label: "Profil & Kebun" },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors ${
                    item.active
                      ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                      : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* HEADER JUDUL + AKSI EKSPOR */}
            <div
              className={`hidden md:flex ${card} px-5 py-4 items-center justify-between gap-4 print:hidden`}
            >
              <div>
                <h1 className="text-[17px] font-semibold text-[#1f1f1f]">
                  Statistik, Laporan & Saldo Toko
                </h1>
                <p className="text-[12.5px] text-[#757575] mt-0.5">
                  Pantau grafik penjualan, performa produk, dan pencairan saldo
                  bersih (setelah komisi {report.commissionRate}%)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={loading || report.filteredOrders.length === 0}
                  className={`${btnOutlineSm} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={loading}
                  className={`${btnOutlineSm} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Laporan</span>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className={`${card} h-40 animate-pulse`} />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className={`${card} h-24 animate-pulse`} />
                  ))}
                </div>
                <div className={`${card} h-64 animate-pulse`} />
              </div>
            ) : (
              <>
                {/* BANNER PERINGATAN SP1 / SP2 / DIBLOKIR */}
                {(isSuspended || highestWarning) && (
                  <div
                    className={`rounded-[4px] border p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden ${
                      isSuspended
                        ? "bg-red-50 border-red-300 text-red-950"
                        : "bg-[#fffbeb] border-[#fcd34d] text-[#78350f]"
                    }`}
                  >
                    <div className="flex items-start gap-3 max-w-2xl">
                      {isSuspended ? (
                        <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 text-[11px] font-bold uppercase rounded-[3px] ${
                              isSuspended
                                ? "bg-red-600 text-white"
                                : highestWarning?.level === "sp2"
                                ? "bg-[#b45309] text-white"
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
                              {highestWarning.average_rating} / 5 •{" "}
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
                    </div>

                    <Link
                      to={adminChatPath}
                      className={`px-4 h-10 text-[13px] font-semibold rounded-[4px] text-white inline-flex items-center justify-center shrink-0 transition-colors ${
                        isSuspended
                          ? "bg-red-600 hover:bg-red-700"
                          : "bg-[#b45309] hover:bg-[#92400e]"
                      }`}
                    >
                      Hubungi Admin Sekarang
                    </Link>
                  </div>
                )}

                {/* KARTU UTAMA: DOMPET TOKO & PENARIKAN SALDO */}
                <div className={`${card} p-4 md:p-5 space-y-4 print:break-inside-avoid`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#efefef]">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-[12.5px] text-[#757575] font-medium">
                        <Wallet className="w-4 h-4 text-[#2e7d4f]" />
                        <span>Saldo Aktif Siap Ditarik</span>
                      </div>
                      <div className="text-[28px] font-bold text-[#2e7d4f] leading-tight tabular-nums">
                        {formatRupiah(wallet.available_balance)}
                      </div>
                      <p className="text-[12px] text-[#757575]">
                        Dana dari pesanan berstatus <strong>Selesai</strong>{" "}
                        setelah dipotong komisi platform{" "}
                        {report.commissionRate}%.
                      </p>
                      <p className="text-[11.5px] text-[#2e7d4f] font-medium print:hidden">
                        Syarat penarikan: nominal di atas{" "}
                        <strong>Rp 100.000</strong>, maks.{" "}
                        <strong>1 kali dalam seminggu</strong> (7 hari setelah
                        daftar rekening / tarik terakhir).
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
                      className="px-5 h-10 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] transition-colors shrink-0 print:hidden"
                    >
                      {isSuspended
                        ? "Penarikan Ditangguhkan"
                        : "Tarik Dana ke Rekening"}
                    </button>
                  </div>

                  {/* Info jadwal / syarat penarikan */}
                  {!isSuspended &&
                    (!hasBankAccount ||
                      !wallet.can_withdraw_now ||
                      !hasEnoughBalance) && (
                      <div className="bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] px-3.5 py-2.5 text-[12.5px] text-[#1f5c39] flex flex-col sm:flex-row sm:items-center justify-between gap-2 print:hidden">
                        <div className="flex items-start gap-2">
                          <Info className="w-4 h-4 text-[#2e7d4f] shrink-0 mt-0.5" />
                          <span>
                            {!hasBankAccount ? (
                              <>
                                Rekening tujuan belum diatur. Daftarkan rekening
                                terlebih dahulu di menu{" "}
                                <strong>Rekening Toko</strong>.
                              </>
                            ) : !wallet.can_withdraw_now ? (
                              <>
                                <strong>Jadwal Penarikan Mingguan:</strong>{" "}
                                {wallet.schedule_reason}
                              </>
                            ) : (
                              <>
                                Saldo aktif harus{" "}
                                <strong>di atas Rp 100.000</strong> untuk dapat
                                mengajukan penarikan dana.
                              </>
                            )}
                          </span>
                        </div>

                        {!hasBankAccount && (
                          <Link
                            to="/manage-products"
                            className="inline-flex items-center gap-1 text-[#2e7d4f] font-semibold hover:underline shrink-0"
                          >
                            <span>Atur Rekening</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[13px]">
                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[4px] p-3">
                      <div className="text-[11.5px] text-[#757575]">
                        Dana Tertahan (Escrow)
                      </div>
                      <div className="font-semibold text-[#1f1f1f] mt-1 tabular-nums">
                        {formatRupiah(wallet.escrow_held_net)}
                      </div>
                      <div className="text-[11px] text-[#888] mt-0.5">
                        Pesanan berjalan / sengketa
                      </div>
                    </div>

                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[4px] p-3">
                      <div className="text-[11.5px] text-[#757575]">
                        Sedang Diproses Admin
                      </div>
                      <div className="font-semibold text-[#b45309] mt-1 tabular-nums">
                        {formatRupiah(wallet.withdrawn_pending)}
                      </div>
                      <div className="text-[11px] text-[#888] mt-0.5">
                        Menunggu transfer
                      </div>
                    </div>

                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[4px] p-3">
                      <div className="text-[11.5px] text-[#757575]">
                        Sudah Dicairkan
                      </div>
                      <div className="font-semibold text-[#2e7d4f] mt-1 tabular-nums">
                        {formatRupiah(wallet.withdrawn_approved)}
                      </div>
                      <div className="text-[11px] text-[#888] mt-0.5">
                        Total diterima toko
                      </div>
                    </div>

                    <div className="bg-[#fafafa] border border-[#efefef] rounded-[4px] p-3">
                      <div className="text-[11.5px] text-[#757575]">
                        Rekening Tujuan
                      </div>
                      <div className="font-semibold text-[#1f1f1f] mt-1 truncate tabular-nums">
                        {shopInfo.bank_name && shopInfo.account_number
                          ? `${shopInfo.bank_name} • ${shopInfo.account_number}`
                          : "Belum diatur"}
                      </div>
                      <div className="text-[11px] text-[#888] mt-0.5 truncate">
                        {shopInfo.account_holder || (
                          <Link
                            to="/manage-products"
                            className="text-[#2e7d4f] hover:underline print:hidden"
                          >
                            Atur di Rekening Toko
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ===== BAGIAN LAPORAN & ANALISIS PENJUALAN ===== */}
                <section className={`${card} overflow-hidden print:border-[#d4d4d4]`}>
                  {/* Toolbar Filter Periode + Ekspor Mobile */}
                  <div className="px-4 md:px-5 py-3.5 border-b border-[#efefef] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15.5px] font-semibold text-[#1f1f1f]">
                        Laporan & Analisis Penjualan
                      </h2>
                      <p className="text-[12px] text-[#757575] mt-0.5">
                        Menghitung pesanan tidak dibatalkan pada rentang{" "}
                        <strong>{periodLabel}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                      <div className="inline-flex bg-[#f5f5f5] p-0.5 rounded-[4px] border border-[#e5e5e5]">
                        {PERIOD_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPeriod(opt.id)}
                            className={`px-3 py-1.5 text-[12px] rounded-[3px] transition-colors whitespace-nowrap ${
                              period === opt.id
                                ? "bg-white text-[#2e7d4f] font-semibold shadow-sm"
                                : "text-[#555] hover:text-[#1f1f1f]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {/* Tombol ekspor versi mobile */}
                      <div className="flex md:hidden items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleExportCsv}
                          disabled={report.filteredOrders.length === 0}
                          className="h-8 px-2.5 border border-[#d4d4d4] rounded-[4px] text-[12px] text-[#444] inline-flex items-center gap-1 disabled:opacity-50"
                          title="Unduh CSV"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="h-8 px-2.5 border border-[#d4d4d4] rounded-[4px] text-[12px] text-[#444] inline-flex items-center gap-1"
                          title="Cetak Laporan"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 4 Kartu KPI */}
                  <div className="p-4 md:p-5 space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-[4px] border border-[#e8e8e8] bg-white">
                        <div className="flex items-center justify-between text-[12px] text-[#757575]">
                          <span>Omzet Kotor</span>
                          <TrendingUp className="w-4 h-4 text-[#2e7d4f]" />
                        </div>
                        <div className="text-[19px] md:text-[21px] font-bold text-[#1f1f1f] mt-1.5 tabular-nums leading-tight">
                          {formatRupiah(report.totalRevenue)}
                        </div>
                        <div className="text-[11.5px] text-[#888] mt-1 tabular-nums">
                          {report.totalItemsSold} unit terjual
                        </div>
                      </div>

                      <div className="p-3.5 rounded-[4px] border border-[#cde3d5] bg-[#f4faf6]">
                        <div className="flex items-center justify-between text-[12px] text-[#2d6a47]">
                          <span>Estimasi Bersih</span>
                          <Wallet className="w-4 h-4 text-[#2e7d4f]" />
                        </div>
                        <div className="text-[19px] md:text-[21px] font-bold text-[#2e7d4f] mt-1.5 tabular-nums leading-tight">
                          {formatRupiah(report.estimatedNet)}
                        </div>
                        <div className="text-[11.5px] text-[#2d6a47]/80 mt-1 tabular-nums">
                          Potongan komisi {report.commissionRate}% (
                          {formatShortRupiah(report.estimatedCommission)})
                        </div>
                      </div>

                      <div className="p-3.5 rounded-[4px] border border-[#e8e8e8] bg-white">
                        <div className="flex items-center justify-between text-[12px] text-[#757575]">
                          <span>Pesanan Valid</span>
                          <ShoppingBag className="w-4 h-4 text-[#757575]" />
                        </div>
                        <div className="text-[19px] md:text-[21px] font-bold text-[#1f1f1f] mt-1.5 tabular-nums leading-tight">
                          {report.validOrders.length}{" "}
                          <span className="text-[12.5px] font-normal text-[#888]">
                            transaksi
                          </span>
                        </div>
                        <div className="text-[11.5px] text-[#888] mt-1 tabular-nums">
                          {report.statusCounts.pending.count} belum dibayar •{" "}
                          {report.statusCounts.selesai.count} selesai
                        </div>
                      </div>

                      <div className="p-3.5 rounded-[4px] border border-[#e8e8e8] bg-white">
                        <div className="flex items-center justify-between text-[12px] text-[#757575]">
                          <span>Rata-rata / Pesanan</span>
                          <ReceiptText className="w-4 h-4 text-[#757575]" />
                        </div>
                        <div className="text-[19px] md:text-[21px] font-bold text-[#1f1f1f] mt-1.5 tabular-nums leading-tight">
                          {formatRupiah(report.avgOrderValue)}
                        </div>
                        <div className="text-[11.5px] text-[#888] mt-1 tabular-nums">
                          Tingkat selesai: {report.completionRate}%
                        </div>
                      </div>
                    </div>

                    {/* Ringkasan Insight Otomatis */}
                    {report.insights.length > 0 && (
                      <div className="bg-[#fafafa] border border-[#e8e8e8] rounded-[4px] p-3.5 flex items-start gap-2.5">
                        <Sparkles className="w-4 h-4 text-[#2e7d4f] shrink-0 mt-0.5" />
                        <div className="space-y-1 text-[12.5px] text-[#444]">
                          <div className="font-semibold text-[#1f1f1f]">
                            Ringkasan Cepat ({periodLabel})
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 leading-relaxed">
                            {report.insights.map((line, idx) => (
                              <li key={idx}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* GRAFIK TREN PENJUALAN */}
                    <div className="border border-[#e8e8e8] rounded-[4px] p-4 space-y-3 print:break-inside-avoid">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                          <h3 className="text-[14px] font-semibold text-[#1f1f1f]">
                            Grafik Tren Penjualan
                          </h3>
                          <p className="text-[12px] text-[#757575]">
                            {period === "7d" || period === "30d"
                              ? "Perbandingan transaksi harian"
                              : "Perbandingan transaksi bulanan"}{" "}
                            — arahkan atau sentuh batang untuk detail
                          </p>
                        </div>

                        <div className="inline-flex bg-[#f5f5f5] p-0.5 rounded-[4px] border border-[#e5e5e5] self-start sm:self-auto print:hidden">
                          <button
                            type="button"
                            onClick={() => setChartMetric("revenue")}
                            className={`px-3 py-1 text-[12px] rounded-[3px] transition-colors ${
                              chartMetric === "revenue"
                                ? "bg-white text-[#2e7d4f] font-semibold shadow-sm"
                                : "text-[#555] hover:text-[#1f1f1f]"
                            }`}
                          >
                            Omzet (Rp)
                          </button>
                          <button
                            type="button"
                            onClick={() => setChartMetric("orders")}
                            className={`px-3 py-1 text-[12px] rounded-[3px] transition-colors ${
                              chartMetric === "orders"
                                ? "bg-white text-[#2e7d4f] font-semibold shadow-sm"
                                : "text-[#555] hover:text-[#1f1f1f]"
                            }`}
                          >
                            Pesanan
                          </button>
                        </div>
                      </div>

                      {/* Bar Info Detail (selalu terlihat rapi & tidak terpotong di HP) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#f8f8f8] border border-[#efefef] rounded-[4px] text-[12px] tabular-nums">
                        {activeBar ? (
                          <>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#1f1f1f]">
                                {activeBar.label}
                              </span>
                              {activeBar.key === peakKey && (
                                <span className="px-1.5 py-0.5 bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] text-[10.5px] font-semibold rounded-[3px]">
                                  Tertinggi
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-[#444]">
                              <span>
                                Omzet:{" "}
                                <strong className="text-[#1f1f1f]">
                                  {formatRupiah(activeBar.revenue)}
                                </strong>
                              </span>
                              <span>
                                Pesanan:{" "}
                                <strong className="text-[#1f1f1f]">
                                  {activeBar.orders}
                                </strong>
                              </span>
                              <span className="hidden sm:inline">
                                Item:{" "}
                                <strong className="text-[#1f1f1f]">
                                  {activeBar.items}
                                </strong>
                              </span>
                            </div>
                          </>
                        ) : (
                          <span className="text-[#757575]">
                            Belum ada data transaksi pada periode {periodLabel}.
                          </span>
                        )}
                      </div>

                      {/* Area Grafik Batang */}
                      <div className="flex gap-2 pt-2">
                        {/* Label sumbu Y */}
                        <div className="h-[190px] w-14 sm:w-16 shrink-0 flex flex-col justify-between text-right text-[10.5px] text-[#888] tabular-nums pr-1 select-none">
                          {yTicks.map((tick, idx) => (
                            <span key={idx} className="leading-none">
                              {chartMetric === "revenue"
                                ? formatShortRupiah(tick)
                                : Math.round(tick)}
                            </span>
                          ))}
                        </div>

                        {/* Kolom batang + gridlines */}
                        <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar">
                          <div
                            className={`relative h-[190px] ${
                              report.buckets.length > 14
                                ? "min-w-[540px]"
                                : "min-w-full"
                            }`}
                          >
                            {/* Garis grid horizontal */}
                            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                              {yTicks.map((_, idx) => (
                                <div
                                  key={idx}
                                  className={`w-full ${
                                    idx === yTicks.length - 1
                                      ? "border-b border-[#d4d4d4]"
                                      : "border-b border-dashed border-[#ececec]"
                                  }`}
                                />
                              ))}
                            </div>

                            {/* Batang */}
                            <div className="relative h-full flex items-end gap-1 sm:gap-2 px-1">
                              {report.buckets.map((bucket) => {
                                const val =
                                  chartMetric === "revenue"
                                    ? bucket.revenue
                                    : bucket.orders;
                                const rawPct =
                                  yAxisMax > 0 ? (val / yAxisMax) * 100 : 0;
                                const barHeight =
                                  val > 0 ? Math.max(rawPct, 3) : 0;
                                const isActive = activeBar?.key === bucket.key;
                                const isPeak =
                                  bucket.key === peakKey && val > 0;

                                return (
                                  <button
                                    key={bucket.key}
                                    type="button"
                                    onMouseEnter={() =>
                                      setActiveBarKey(bucket.key)
                                    }
                                    onFocus={() => setActiveBarKey(bucket.key)}
                                    onClick={() => setActiveBarKey(bucket.key)}
                                    className="flex-1 h-full flex flex-col items-center justify-end group focus:outline-none"
                                    aria-label={`${bucket.label}: ${formatRupiah(
                                      bucket.revenue
                                    )}, ${bucket.orders} pesanan`}
                                  >
                                    <div
                                      style={{ height: `${barHeight}%` }}
                                      className={`w-full max-w-[38px] rounded-t-[3px] transition-all duration-200 ${
                                        val === 0
                                          ? "bg-transparent"
                                          : isActive
                                          ? "bg-[#24663f]"
                                          : isPeak
                                          ? "bg-[#2e7d4f]"
                                          : "bg-[#88c1a0] group-hover:bg-[#2e7d4f]"
                                      }`}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Label sumbu X */}
                          <div
                            className={`flex gap-1 sm:gap-2 px-1 mt-1.5 ${
                              report.buckets.length > 14
                                ? "min-w-[540px]"
                                : "min-w-full"
                            }`}
                          >
                            {report.buckets.map((bucket) => (
                              <div
                                key={bucket.key}
                                className="flex-1 text-center text-[10px] text-[#757575] tabular-nums whitespace-nowrap overflow-hidden"
                              >
                                {bucket.tickLabel}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* DISTRIBUSI STATUS & PRODUK TERLARIS */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Distribusi Status Pesanan */}
                      <div className="border border-[#e8e8e8] rounded-[4px] p-4 space-y-3.5 print:break-inside-avoid">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-[14px] font-semibold text-[#1f1f1f]">
                            Distribusi Status Pesanan
                          </h3>
                          <span className="text-[12px] text-[#757575] tabular-nums">
                            Total {totalStatusCount}
                          </span>
                        </div>

                        {totalStatusCount === 0 ? (
                          <div className="py-8 text-center text-[12.5px] text-[#888]">
                            Belum ada pesanan pada periode ini.
                          </div>
                        ) : (
                          <>
                            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#f0f0f0]">
                              {statusRows
                                .filter((s) => s.count > 0)
                                .map((s) => (
                                  <div
                                    key={s.key}
                                    style={{
                                      width: `${
                                        (s.count / totalStatusCount) * 100
                                      }%`,
                                    }}
                                    className={`${s.barClass} transition-all`}
                                    title={`${s.label}: ${s.count} pesanan`}
                                  />
                                ))}
                            </div>

                            <div className="space-y-2.5">
                              {statusRows.map((s) => {
                                const pct =
                                  totalStatusCount > 0
                                    ? Math.round(
                                        (s.count / totalStatusCount) * 100
                                      )
                                    : 0;
                                return (
                                  <div
                                    key={s.key}
                                    className="flex items-center justify-between gap-2 text-[12.5px]"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${s.dotClass}`}
                                      />
                                      <span className="text-[#444] truncate">
                                        {s.label}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                                      <span className="text-[#888] text-[12px]">
                                        {s.count} ({pct}%)
                                      </span>
                                      <span className="font-medium text-[#1f1f1f] w-24 text-right">
                                        {formatShortRupiah(s.revenue)}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Produk Terlaris */}
                      <div className="border border-[#e8e8e8] rounded-[4px] p-4 space-y-3.5 print:break-inside-avoid">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-[14px] font-semibold text-[#1f1f1f]">
                            Produk Terlaris
                          </h3>
                          <span className="text-[12px] text-[#757575]">
                            Top 5 omzet
                          </span>
                        </div>

                        {report.topProducts.length === 0 ? (
                          <div className="py-8 text-center text-[12.5px] text-[#888]">
                            Belum ada produk terjual pada periode ini.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {report.topProducts.map((prod, idx) => {
                              const barPct =
                                maxProductRevenue > 0
                                  ? Math.max(
                                      (prod.revenue / maxProductRevenue) * 100,
                                      4
                                    )
                                  : 0;
                              return (
                                <div key={prod.key} className="space-y-1">
                                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="w-5 h-5 rounded-full bg-[#eef6f1] text-[#2e7d4f] text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                                        {idx + 1}
                                      </span>
                                      <span className="font-medium text-[#222] truncate">
                                        {prod.name}
                                      </span>
                                    </div>
                                    <span className="font-semibold text-[#1f1f1f] shrink-0 tabular-nums">
                                      {formatShortRupiah(prod.revenue)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 pl-7">
                                    <div className="flex-1 h-1.5 bg-[#f0f0f0] rounded-full overflow-hidden">
                                      <div
                                        style={{ width: `${barPct}%` }}
                                        className="h-full bg-[#2e7d4f] rounded-full transition-all"
                                      />
                                    </div>
                                    <span className="text-[11px] text-[#757575] shrink-0 tabular-nums">
                                      {prod.qty} {prod.unit}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* RIWAYAT SURAT PERINGATAN & PEMULIHAN */}
                {warnings.length > 0 && (
                  <div className={`${card} overflow-hidden print:hidden`}>
                    <div className="px-4 md:px-5 py-3.5 md:py-4 border-b border-[#efefef] flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-[15px] font-semibold text-[#1f1f1f]">
                          Riwayat Evaluasi Rating & Peringatan Toko
                        </h2>
                        <p className="text-[12px] text-[#757575] mt-0.5">
                          Catatan SP1, SP2, atau pemblokiran otomatis
                          berdasarkan ulasan pembeli
                        </p>
                      </div>
                      <Link
                        to={adminChatPath}
                        className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#2e7d4f] hover:underline shrink-0"
                      >
                        <span>Chat Admin</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    <div className="divide-y divide-[#f0f0f0]">
                      {warnings.map((w) => (
                        <div key={w.id} className="p-4 md:px-5 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 text-[10.5px] font-bold uppercase rounded-[3px] ${
                                w.level === "blocked"
                                  ? "bg-red-600 text-white"
                                  : w.level === "sp2"
                                  ? "bg-[#b45309] text-white"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {w.level === "blocked"
                                ? "Diblokir"
                                : w.level?.toUpperCase()}
                            </span>
                            <span className="text-[13px] font-semibold text-[#222]">
                              {w.product?.name || "Produk Toko"} (
                              {w.average_rating} / 5 • {w.transaction_count}{" "}
                              trx)
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[10.5px] rounded-[3px] border font-medium ${
                                w.is_resolved
                                  ? "bg-[#eef6f1] text-[#2e7d4f] border-[#cde3d5]"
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
                            <div className="text-[12px] text-[#1f5c39] bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] px-3 py-1.5">
                              Catatan Admin: {w.admin_note}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RIWAYAT PENARIKAN DANA */}
                <div className={`${card} overflow-hidden print:hidden`}>
                  <div className="px-4 md:px-5 py-3.5 md:py-4 border-b border-[#efefef]">
                    <h2 className="text-[15px] font-semibold text-[#1f1f1f]">
                      Riwayat Pencairan Dana
                    </h2>
                    <p className="text-[12px] text-[#757575] mt-0.5">
                      Status transfer pendapatan dari Admin KebunKita ke
                      rekeningmu
                    </p>
                  </div>

                  {!wallet.payouts || wallet.payouts.length === 0 ? (
                    <div className="py-10 px-4 text-center text-[13px] text-[#757575]">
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
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[14px] text-[#1f1f1f] tabular-nums">
                                {formatRupiah(p.amount)}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[11px] rounded-[3px] border font-medium ${
                                  p.status === "approved"
                                    ? "bg-[#eef6f1] text-[#2e7d4f] border-[#cde3d5]"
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
                              <span className="font-mono tabular-nums">
                                {p.account_number}
                              </span>{" "}
                              (a.n {p.account_holder})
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
                                  resolvePublicUrl(p.transfer_proof)
                                )
                              }
                              className={`${btnOutlineSm} shrink-0`}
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
                <div className={`${card} overflow-hidden print:break-inside-avoid`}>
                  <div className="px-4 md:px-5 py-3.5 md:py-4 border-b border-[#efefef] flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold text-[#1f1f1f]">
                        Transaksi Terakhir ({periodLabel})
                      </h2>
                      <p className="text-[12px] text-[#757575] mt-0.5">
                        {report.filteredOrders.length > 5
                          ? `Menampilkan 5 dari ${report.filteredOrders.length} transaksi terbaru`
                          : "Pesanan terbaru dari pembeli"}
                      </p>
                    </div>
                    <Link
                      to="/incoming-orders"
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2e7d4f] hover:underline shrink-0 print:hidden"
                    >
                      <span>Lihat semua</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {report.recentOrders.length === 0 ? (
                    <div className="py-12 px-4 text-center text-[13px] text-[#757575]">
                      Belum ada transaksi pada periode {periodLabel}.
                    </div>
                  ) : (
                    <>
                      {/* Tampilan tabel desktop */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#f8f8f8] text-[#757575] text-[12px] border-b border-[#efefef]">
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
                            {report.recentOrders.map((order) => {
                              const meta = getStatusMeta(order.status);
                              return (
                                <tr
                                  key={order.id}
                                  className="hover:bg-[#fafafa]"
                                >
                                  <td className="px-5 py-3.5 font-medium tabular-nums">
                                    INV-KK-{String(order.id).padStart(4, "0")}
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-7 h-7 rounded-full bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] font-semibold text-[11.5px] flex items-center justify-center shrink-0">
                                        {order.user?.name
                                          ? order.user.name
                                              .charAt(0)
                                              .toUpperCase()
                                          : "?"}
                                      </div>
                                      <span>
                                        {order.user?.name || "Pembeli"}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-5 py-3.5 text-[#757575]">
                                    {formatDate(order.created_at)}
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <span
                                      className={`px-2 py-0.5 inline-block rounded-[3px] border text-[11.5px] font-medium ${meta.badgeClass}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3.5 text-right font-semibold text-[#1f1f1f] tabular-nums">
                                    {formatRupiah(order.total_price)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Tampilan kartu ringkas HP */}
                      <div className="md:hidden divide-y divide-[#f0f0f0]">
                        {report.recentOrders.map((order) => {
                          const meta = getStatusMeta(order.status);
                          return (
                            <div
                              key={order.id}
                              className="p-3.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[13px] font-semibold text-[#1f1f1f] tabular-nums">
                                    INV-KK-{String(order.id).padStart(4, "0")}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-[3px] border text-[10.5px] font-medium ${meta.badgeClass}`}
                                  >
                                    {meta.label}
                                  </span>
                                </div>
                                <div className="text-[12px] text-[#757575] truncate">
                                  {order.user?.name || "Pembeli"} •{" "}
                                  {formatDate(order.created_at)}
                                </div>
                              </div>
                              <div className="text-[13.5px] font-bold text-[#1f1f1f] shrink-0 tabular-nums">
                                {formatRupiah(order.total_price)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* MODAL AJUKAN PENARIKAN DANA */}
      {withdrawModal && (
        <div
          onClick={() => setWithdrawModal(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print:hidden"
        >
          <form
            onSubmit={handleRequestPayout}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[4px] max-w-md w-full p-5 md:p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-[#efefef] pb-3 gap-2">
              <div>
                <h3 className="text-[16px] font-semibold text-[#1f1f1f]">
                  Ajukan Penarikan Saldo
                </h3>
                <div className="text-[12px] text-[#2e7d4f] font-medium tabular-nums">
                  Maks: {formatRupiah(wallet.available_balance)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawModal(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-[4px] hover:bg-[#f5f5f5] flex items-center justify-center text-[#666]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] p-3 text-[12.5px] space-y-1">
              <div className="text-[#2d6a47]">Rekening Pencairan Terdaftar:</div>
              <div className="font-semibold text-[#1f1f1f]">
                {bankForm.bank_name} •{" "}
                <span className="font-mono tabular-nums">
                  {bankForm.account_number}
                </span>
              </div>
              <div className="text-[#444]">
                a.n. <strong>{bankForm.account_holder}</strong>
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] text-[#555] mb-1.5">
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
                  className="w-full px-3.5 py-2 border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] text-[13.5px] font-semibold tabular-nums focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setWithdrawAmount(
                      String(Math.floor(Number(wallet.available_balance || 0)))
                    )
                  }
                  className="px-3 py-2 bg-[#eef6f1] hover:bg-[#e1efe6] border border-[#cde3d5] text-[#2e7d4f] text-[12px] font-semibold rounded-[4px] shrink-0 transition-colors"
                >
                  Tarik Semua
                </button>
              </div>
              <p className="text-[11.5px] text-[#888] mt-1.5">
                Penarikan hanya dapat dilakukan 1 kali dalam seminggu (7 hari).
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWithdrawModal(false)}
                className="px-4 h-9 border border-[#d4d4d4] hover:border-[#2e7d4f] text-[13px] text-[#555] hover:text-[#2e7d4f] rounded-[4px] transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingPayout}
                className="px-4 h-9 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
              >
                {submittingPayout ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  "Ajukan Pencairan"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL BUKTI TRANSFER */}
      {previewProof && (
        <div
          onClick={() => setPreviewProof(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 cursor-pointer print:hidden"
        >
          <div
            className="max-w-lg w-full bg-white p-3 rounded-[4px] cursor-default shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewProof}
              alt="Bukti Transfer Admin"
              className="w-full max-h-[75vh] object-contain"
            />
            <div className="pt-2.5 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="px-4 h-9 border border-[#d4d4d4] hover:border-[#2e7d4f] text-[13px] rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tutup</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#e5e5e5] mt-8 py-4 px-4 text-center text-[12px] text-[#888] print:hidden">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      {/* NAVIGASI BAWAH (HP) */}
      <div className="print:hidden">
        <MobileBottomNav />
      </div>
    </div>
  );
}
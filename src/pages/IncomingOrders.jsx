import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  MessageCircle,
  Search,
  X,
  Bell,
  MapPin,
  Truck,
  Camera,
  AlertTriangle,
  ExternalLink,
  Loader2,
  ClipboardList,
  BarChart3,
  Package,
  Clock,
  Banknote,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ImageOff,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";
const STORAGE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";
const ACTIVE_COURIER_HOST =
  "https://bell-worldwide-referral-informational.trycloudflare.com";

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

function formatDateTime(value, monthStyle = "short") {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: monthStyle,
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadge(order, isRefunded = false) {
  if (isRefunded) {
    return {
      label: "Direfund",
      className: "bg-red-50 text-red-700 border-red-200",
      Icon: XCircle,
    };
  }
  const s = String(order?.status || "").toLowerCase().trim();
  switch (s) {
    case "pending":
      return {
        label:
          order?.payment_method === "tunai"
            ? "Belum Bayar (COD)"
            : "Belum Bayar",
        className: "bg-amber-50 text-amber-700 border-amber-200",
        Icon: Clock,
      };
    case "dibayar":
      return {
        label: "Perlu Dikirim",
        className: "bg-sky-50 text-sky-700 border-sky-200",
        Icon: Banknote,
      };
    case "dikirim":
      return {
        label: "Sedang Dikirim",
        className: "bg-indigo-50 text-indigo-700 border-indigo-200",
        Icon: Truck,
      };
    case "selesai":
      return {
        label: "Selesai",
        className: "bg-[#eef6f1] text-[#2e7d4f] border-[#cde3d5]",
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
        label: order?.status ? String(order.status) : "Proses",
        className: "bg-[#f5f5f5] text-[#555] border-[#e0e0e0]",
        Icon: Package,
      };
  }
}

export default function IncomingOrders() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshingCouriers, setRefreshingCouriers] = useState(false);
  const [showNotification, setShowNotification] = useState(false);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [confirmStatusModal, setConfirmStatusModal] = useState(null);
  const [assignModalOrder, setAssignModalOrder] = useState(null);
  const [selectedCourierId, setSelectedCourierId] = useState("");
  const [assigningCourier, setAssigningCourier] = useState(false);

  // Track URL foto yang gagal muat agar fallback rapi tanpa loop request
  const [failedCourierAvatars, setFailedCourierAvatars] = useState({});
  const [failedProofUrls, setFailedProofUrls] = useState({});

  // Modal pratinjau foto (bukti pengantaran kurir & bukti komplain pembeli)
  const [proofModal, setProofModal] = useState(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);
  const notifTimer = useRef(null);

  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });
  const [shopInfo, setShopInfo] = useState(null);

  const isMountedRef = useRef(true);
  const prevOrderCount = useRef(0);
  const isFirstLoad = useRef(true);
  const ordersRef = useRef([]);
  const assignModalOrderRef = useRef(null);
  const selectedCourierIdRef = useRef("");
  const currentUserRef = useRef(currentUser);
  const courierReqSeq = useRef(0);

  const navigate = useNavigate();

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  useEffect(() => {
    assignModalOrderRef.current = assignModalOrder;
  }, [assignModalOrder]);

  useEffect(() => {
    selectedCourierIdRef.current = selectedCourierId;
  }, [selectedCourierId]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (notifTimer.current) clearTimeout(notifTimer.current);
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
    if (!proofModal && !assignModalOrder && !confirmStatusModal) return;
    const handleEsc = (e) => {
      if (e.key !== "Escape") return;
      if (proofModal) {
        setProofModal(null);
      } else if (confirmStatusModal && updatingStatusId === null) {
        setConfirmStatusModal(null);
      } else if (assignModalOrder && !assigningCourier) {
        closeAssignCourierModal();
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [
    proofModal,
    assignModalOrder,
    confirmStatusModal,
    assigningCourier,
    updatingStatusId,
  ]);

  const showToast = (message, type = "success") => {
    if (!isMountedRef.current) return;
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      if (isMountedRef.current) {
        setToast((prev) => ({ ...prev, show: false }));
      }
    }, 3500);
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const resolveStorageUrl = (path) => {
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

    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;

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

    return `${STORAGE_URL}/${clean.replace(/^storage\//i, "")}`;
  };

  // Ambil URL foto kurir dari field API (`avatar` atau alias lain) dan arahkan ke host aktif
  const getCourierAvatarUrl = (c) => {
    const raw =
      c?.avatar ||
      c?.photo_url ||
      c?.photo ||
      c?.profile_photo ||
      c?.profile_photo_url ||
      "";
    return raw ? resolveStorageUrl(raw) : "";
  };

  // Ambil objek bukti pengantaran/penerimaan dari berbagai kemungkinan field API
  const getDeliveryProofInfo = (order) => {
    const rawPhoto =
      order?.delivery_proof ||
      order?.proof_photo_url ||
      order?.proof_photo ||
      order?.courier_proof ||
      order?.delivery?.proof_photo_url ||
      order?.delivery?.proof_photo ||
      null;

    const note =
      order?.delivery_note ||
      order?.courier_note ||
      order?.delivery?.delivery_note ||
      order?.delivery?.notes ||
      null;

    const receivedAt =
      order?.received_at ||
      order?.delivered_at ||
      order?.delivery?.completed_at ||
      order?.delivery?.delivered_at ||
      null;

    return {
      photoUrl: rawPhoto ? resolveStorageUrl(rawPhoto) : "",
      note,
      receivedAt,
    };
  };

  const getCourierRawId = (c) => c?.id ?? c?.courier_id ?? c?.user_id;

  const getCourierKey = (c, idx = 0) => {
    const rawId = getCourierRawId(c);
    if (rawId !== undefined && rawId !== null && String(rawId).trim() !== "") {
      return `id:${String(rawId).trim()}`;
    }
    if (c?.email) return `email:${String(c.email).toLowerCase().trim()}`;
    if (c?.phone) return `phone:${String(c.phone).trim()}`;
    return `idx:${idx}`;
  };

  // Cek apakah kurir sedang bertugas pada pesanan aktif lain
  const isCourierBusy = (c, targetOrderId = null) => {
    if (
      c?.is_busy === true ||
      c?.is_busy === 1 ||
      c?.availability_status === "busy"
    ) {
      return true;
    }

    const activeOrders = ordersRef.current;
    const courierId = getCourierRawId(c);

    return activeOrders.some((o) => {
      if (targetOrderId && String(o.id) === String(targetOrderId)) return false;
      if (o.status !== "dikirim" || !o.courier) return false;

      const orderCourierId = o.courier?.id ?? o.courier_id;
      const sameId =
        courierId != null &&
        orderCourierId != null &&
        String(orderCourierId) === String(courierId);
      const sameEmail =
        Boolean(c?.email && o.courier?.email) &&
        o.courier.email.toLowerCase() === c.email.toLowerCase();
      const sameName =
        Boolean(c?.name && o.courier?.name) &&
        o.courier.name.toLowerCase() === c.name.toLowerCase();
      return sameId || sameEmail || sameName;
    });
  };

  const isCourierOnline = (c) =>
    c?.is_online === true || c?.is_online === 1 || c?.is_online === "1";

  const canSelectCourier = (c, targetOrderId = null) =>
    isCourierOnline(c) && !isCourierBusy(c, targetOrderId);

  const selectCourierKey = (key) => {
    selectedCourierIdRef.current = key;
    setSelectedCourierId(key);
  };

  const fetchCouriers = async (
    autoSelectFirstAvailable = false,
    targetOrderId = null
  ) => {
    const reqId = ++courierReqSeq.current;
    try {
      const query = targetOrderId ? `?order_id=${targetOrderId}` : "";
      const res = await fetch(`${API_BASE}/couriers${query}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));

      // Abaikan response lama jika ada request lebih baru atau sudah unmount
      if (!isMountedRef.current || reqId !== courierReqSeq.current) return;

      if (data.success && Array.isArray(data.data)) {
        const list = data.data;
        setCouriers(list);

        if (autoSelectFirstAvailable) {
          const firstIdx = list.findIndex((c) =>
            canSelectCourier(c, targetOrderId)
          );
          selectCourierKey(
            firstIdx !== -1 ? getCourierKey(list[firstIdx], firstIdx) : ""
          );
        } else if (selectedCourierIdRef.current) {
          const currentIdx = list.findIndex(
            (c, idx) => getCourierKey(c, idx) === selectedCourierIdRef.current
          );
          if (
            currentIdx === -1 ||
            !canSelectCourier(list[currentIdx], targetOrderId)
          ) {
            selectCourierKey("");
          }
        }
      }
    } catch (err) {
      console.error("Gagal memuat daftar kurir:", err);
    }
  };

  const fetchOrders = async (isSilentRefresh = false) => {
    try {
      const response = await fetch(`${API_BASE}/farmer/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const result = await response.json().catch(() => ({}));

      if (!isMountedRef.current) return;

      if (result.success && Array.isArray(result.data)) {
        const activeUserId = currentUserRef.current?.id;
        const processedOrders = result.data
          .map((order) => {
            const safeItems = Array.isArray(order.items) ? order.items : [];
            const myItems = safeItems.filter(
              (item) =>
                activeUserId != null &&
                String(item.product?.farmer_id) === String(activeUserId)
            );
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
          .filter((order) => order.items.length > 0);

        if (activeUserId != null) {
          if (
            !isFirstLoad.current &&
            processedOrders.length > prevOrderCount.current
          ) {
            try {
              const audio = new Audio(
                "https://actions.google.com/sounds/v1/alarms/ding_dong.ogg"
              );
              audio.play().catch(() => {});
            } catch {
              // Browser bisa memblokir autoplay audio tanpa interaksi pengguna
            }

            setShowNotification(true);
            if (notifTimer.current) clearTimeout(notifTimer.current);
            notifTimer.current = setTimeout(() => {
              if (isMountedRef.current) setShowNotification(false);
            }, 6000);
          }

          prevOrderCount.current = processedOrders.length;
          isFirstLoad.current = false;
        }

        ordersRef.current = processedOrders;
        setOrders(processedOrders);
      }
    } catch (err) {
      console.error("Gagal mengambil pesanan:", err);
      if (!isSilentRefresh) showToast("Gagal memuat daftar pesanan.", "error");
    } finally {
      if (isMountedRef.current && !isSilentRefresh) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    fetch(`${API_BASE}/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((userData) => {
        if (!userData || !isMountedRef.current) return;
        const u = userData.data || userData;
        const prevUserId = currentUserRef.current?.id;
        currentUserRef.current = u;
        setCurrentUser(u);
        localStorage.setItem("user", JSON.stringify(u));
        if (prevUserId == null && u?.id != null) {
          fetchOrders(true);
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/my-shop`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (isMountedRef.current && result?.success && result.data) {
          setShopInfo(result.data);
        }
      })
      .catch(() => {});

    fetchCouriers();
    fetchOrders();

    const interval = setInterval(() => {
      fetchOrders(true);
      if (assignModalOrderRef.current) {
        fetchCouriers(false, assignModalOrderRef.current.id);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [token, navigate]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchOrders(true), fetchCouriers(false)]);
    if (isMountedRef.current) setRefreshing(false);
  };

  const handleRefreshCouriersModal = async () => {
    if (!assignModalOrder) return;
    setRefreshingCouriers(true);
    await fetchCouriers(false, assignModalOrder.id);
    if (isMountedRef.current) setRefreshingCouriers(false);
  };

  const openAssignCourierModal = async (order) => {
    assignModalOrderRef.current = order;
    setAssignModalOrder(order);
    selectCourierKey("");
    await fetchCouriers(true, order.id);
  };

  const closeAssignCourierModal = () => {
    assignModalOrderRef.current = null;
    setAssignModalOrder(null);
    selectCourierKey("");
  };

  const handleAssignCourier = async (e) => {
    e.preventDefault();
    if (!assignModalOrder || !selectedCourierId) {
      showToast(
        "Pilih kurir KebunKita yang tersedia (Online) terlebih dahulu.",
        "error"
      );
      return;
    }

    const chosenCourier = couriers.find(
      (c, idx) => getCourierKey(c, idx) === selectedCourierId
    );

    if (!chosenCourier) {
      selectCourierKey("");
      showToast(
        "Kurir yang dipilih tidak ditemukan di daftar terbaru. Silakan pilih ulang.",
        "error"
      );
      return;
    }

    if (isCourierBusy(chosenCourier, assignModalOrder.id)) {
      showToast(
        `Kurir ${chosenCourier.name} sedang bertugas mengantar pesanan lain.`,
        "error"
      );
      return;
    }

    if (!isCourierOnline(chosenCourier)) {
      showToast(
        `Kurir ${chosenCourier.name} sedang Offline. Pilih kurir lain yang Online.`,
        "error"
      );
      return;
    }

    const rawCourierId = getCourierRawId(chosenCourier);
    const parsedCourierId =
      rawCourierId !== undefined && rawCourierId !== null && rawCourierId !== ""
        ? Number.isFinite(Number(rawCourierId))
          ? Number(rawCourierId)
          : rawCourierId
        : undefined;

    setAssigningCourier(true);
    try {
      const response = await fetch(
        `${API_BASE}/orders/${assignModalOrder.id}/assign-courier`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({
            ...(parsedCourierId !== undefined
              ? { courier_id: parsedCourierId }
              : {}),
            courier_email: chosenCourier?.email || undefined,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        showToast(
          data.message || "Pesanan berhasil diteruskan ke aplikasi Kurir.",
          "success"
        );
        closeAssignCourierModal();
        await fetchOrders(true);
        await fetchCouriers(false);
      } else {
        showToast(data.message || "Gagal menugaskan kurir.", "error");
        fetchCouriers(true, assignModalOrder.id);
      }
    } catch {
      showToast("Terjadi kesalahan jaringan saat menghubungi kurir.", "error");
    } finally {
      if (isMountedRef.current) setAssigningCourier(false);
    }
  };

  const openConfirmStatusModal = (order, newStatus) => {
    setConfirmStatusModal({ order, newStatus });
  };

  const handleConfirmUpdateStatus = async () => {
    if (!confirmStatusModal) return;
    const { order, newStatus } = confirmStatusModal;
    const id = order.id;

    setUpdatingStatusId(id);
    try {
      const response = await fetch(`${API_BASE}/orders/${id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o))
        );
        setConfirmStatusModal(null);
        showToast("Status pesanan berhasil diperbarui.", "success");
        await fetchOrders(true);
        await fetchCouriers(false);
      } else {
        showToast(
          "Gagal update status: " + (data.message || "Terjadi kesalahan."),
          "error"
        );
      }
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      if (isMountedRef.current) setUpdatingStatusId(null);
    }
  };

  const isRefundedOrder = (order) =>
    order.dispute?.status === "resolved_refund" || order.status === "refunded";

  const getDisputeBadge = (dispute) => {
    if (!dispute) return null;
    if (dispute.status === "open") {
      return {
        label: "Dikomplain Pembeli",
        className: "bg-[#fffbeb] text-[#92400e] border-[#fde68a]",
      };
    }
    if (dispute.status === "resolved_seller") {
      return {
        label: "Sengketa Selesai • Dana Diteruskan",
        className: "bg-[#eef6f1] text-[#1f5c39] border-[#cde3d5]",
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
    const itemNames = (order.items || [])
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
  const availableCouriersCount = couriers.filter((c) =>
    canSelectCourier(c, assignModalOrder?.id)
  ).length;
  const selectedCourier = assignModalOrder
    ? couriers.find((c, idx) => getCourierKey(c, idx) === selectedCourierId)
    : null;
  const isSelectedCourierValid = Boolean(
    selectedCourier &&
      assignModalOrder &&
      canSelectCourier(selectedCourier, assignModalOrder.id)
  );

  const avatarPath = currentUser?.avatar || shopInfo?.user?.avatar;
  const avatarUrl = avatarPath ? resolveStorageUrl(avatarPath) : null;
  const displayShopName =
    shopInfo?.shop_name || currentUser?.name || "Toko Bunga";

  const openDeliveryProofModal = (order, invoiceCode, proofInfo) => {
    setProofModal({
      title: `Bukti Pengantaran Kurir — ${invoiceCode}`,
      subtitle: order.courier?.name
        ? `Diantar oleh: ${order.courier.name}`
        : "",
      photoUrl: proofInfo.photoUrl,
      noteLabel: "Catatan Kurir:",
      note: proofInfo.note || "",
      metaText: proofInfo.receivedAt
        ? `Waktu diterima: ${formatDateTime(proofInfo.receivedAt, "long")}`
        : "",
    });
  };

  const openDisputeEvidenceModal = (order, invoiceCode) => {
    setProofModal({
      title: `Bukti Komplain Pembeli — ${invoiceCode}`,
      subtitle: order.dispute?.reason ? `Alasan: ${order.dispute.reason}` : "",
      photoUrl: resolveStorageUrl(order.dispute?.evidence_image),
      noteLabel: "Keterangan Pembeli:",
      note: order.dispute?.description || "",
      metaText: "",
    });
  };

  const markProofFailed = (url) => {
    if (!url) return;
    setFailedProofUrls((prev) => ({ ...prev, [url]: true }));
  };

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const sideLink =
    "flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8]";
  const actionBtn =
    "w-full sm:w-auto px-4 h-9 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const secondaryBtn =
    "w-full sm:w-auto px-3.5 h-9 border border-[#2e7d4f] bg-[#eef6f1]/60 text-[#2e7d4f] hover:bg-[#e1efe6] disabled:opacity-50 text-[13px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const btnOutline =
    "px-4 h-9 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] relative pb-20 md:pb-0">
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-[70] w-[90%] max-w-md md:w-auto transition-all duration-300 ${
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

      {/* MODAL KONFIRMASI PERUBAHAN STATUS (menggantikan window.confirm) */}
      {confirmStatusModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() =>
            updatingStatusId === null && setConfirmStatusModal(null)
          }
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-sm rounded-[4px] overflow-hidden shadow-lg"
          >
            <div className="px-5 py-3.5 bg-[#2e7d4f] text-white flex items-center justify-between gap-3">
              <h3 className="text-[15px] font-semibold">
                {confirmStatusModal.newStatus === "dibayar"
                  ? "Konfirmasi Pembayaran"
                  : "Selesaikan Pesanan"}
              </h3>
              <button
                type="button"
                disabled={updatingStatusId !== null}
                onClick={() => setConfirmStatusModal(null)}
                aria-label="Tutup"
                className="w-7 h-7 rounded-[4px] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-[13px]">
              <p className="text-[#444] leading-relaxed">
                Ubah status pesanan{" "}
                <span className="font-mono font-semibold text-[#1f1f1f] tabular-nums">
                  INV-KK-{String(confirmStatusModal.order.id).padStart(4, "0")}
                </span>{" "}
                menjadi{" "}
                <strong className="text-[#1f1f1f]">
                  {confirmStatusModal.newStatus === "dibayar"
                    ? "Dibayar (Perlu Dikirim)"
                    : "Selesai"}
                </strong>
                ?
              </p>

              <div className="bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] p-3 text-[12px] text-[#1f5c39] leading-relaxed">
                {confirmStatusModal.newStatus === "dibayar"
                  ? "Setelah dikonfirmasi, kamu bisa langsung memilih kurir KebunKita untuk menjemput pesanan."
                  : "Pastikan pesanan sudah benar-benar sampai di tangan pembeli sebelum menutup transaksi."}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#efefef] flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={updatingStatusId !== null}
                onClick={() => setConfirmStatusModal(null)}
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={updatingStatusId !== null}
                onClick={handleConfirmUpdateStatus}
                className="px-4 h-9 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {updatingStatusId === confirmStatusModal.order.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : confirmStatusModal.newStatus === "dibayar" ? (
                  "Ya, Konfirmasi"
                ) : (
                  "Ya, Selesaikan"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU FOTO (Bukti Pengantaran / Bukti Komplain) */}
      {proofModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setProofModal(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-[4px] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#2e7d4f] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold truncate">
                  {proofModal.title}
                </h3>
                {proofModal.subtitle && (
                  <p className="text-[12px] text-white/80 mt-0.5 truncate">
                    {proofModal.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setProofModal(null)}
                aria-label="Tutup"
                className="w-7 h-7 rounded-[4px] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-[#f8f8f8] flex items-center justify-center min-h-[180px]">
              {failedProofUrls[proofModal.photoUrl] ? (
                <div className="flex flex-col items-center gap-2 text-[#888] py-8">
                  <ImageOff className="w-8 h-8" strokeWidth={1.5} />
                  <span className="text-[12.5px]">Foto bukti gagal dimuat</span>
                </div>
              ) : (
                <img
                  src={proofModal.photoUrl}
                  alt={proofModal.title}
                  onError={() => markProofFailed(proofModal.photoUrl)}
                  className="max-h-[62vh] w-auto rounded-[4px] border border-[#e5e5e5] object-contain bg-white"
                />
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-[#efefef] space-y-2.5">
              {proofModal.note && (
                <div className="text-[12.5px] text-[#333] bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] px-3 py-2">
                  <span className="font-semibold text-[#1f5c39]">
                    {proofModal.noteLabel}
                  </span>{" "}
                  "{proofModal.note}"
                </div>
              )}
              {proofModal.metaText && (
                <div className="text-[12px] text-[#757575]">
                  {proofModal.metaText}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-0.5">
                <a
                  href={proofModal.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 h-9 border border-[#2e7d4f] text-[#2e7d4f] hover:bg-[#eef6f1] text-[12.5px] font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka di Tab Baru</span>
                </a>
                <button
                  type="button"
                  onClick={() => setProofModal(null)}
                  className="px-4 h-9 bg-[#2e7d4f] hover:bg-[#24663f] text-white text-[12.5px] font-semibold rounded-[4px] transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PILIH KURIR KEBUNKITA */}
      {assignModalOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => !assigningCourier && closeAssignCourierModal()}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-[4px] shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-3.5 bg-[#2e7d4f] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold">
                  Pilih Kurir KebunKita
                </h3>
                <p className="text-[12px] text-white/80 mt-0.5 tabular-nums truncate">
                  INV-KK-{String(assignModalOrder.id).padStart(4, "0")} •{" "}
                  {assignModalOrder.user?.name || "Pembeli"}
                </p>
              </div>
              <button
                type="button"
                onClick={closeAssignCourierModal}
                disabled={assigningCourier}
                aria-label="Tutup"
                className="w-7 h-7 rounded-[4px] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleAssignCourier}
              className="p-5 space-y-4 overflow-y-auto"
            >
              <div className="bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] p-3 text-[12px] space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-[#1f5c39]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Tujuan Pengantaran</span>
                </div>
                <p className="pl-5 text-[#444] leading-relaxed">
                  {assignModalOrder.user?.address || "Alamat pembeli"}
                </p>
                <div className="pl-5 text-[#666] pt-0.5 tabular-nums">
                  Metode:{" "}
                  <span className="font-semibold text-[#222]">
                    {assignModalOrder.payment_method === "tunai"
                      ? `COD (Tagih ${formatRupiah(
                          assignModalOrder.total_price
                        )})`
                      : "Sudah Lunas (Non-Tunai)"}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-[13px] font-semibold text-[#222] tabular-nums">
                    Mitra Kurir Tersedia ({availableCouriersCount} dari{" "}
                    {couriers.length})
                  </label>
                  <button
                    type="button"
                    disabled={refreshingCouriers || assigningCourier}
                    onClick={handleRefreshCouriersModal}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#2e7d4f] hover:underline disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        refreshingCouriers ? "animate-spin" : ""
                      }`}
                    />
                    <span>Muat ulang</span>
                  </button>
                </div>

                {couriers.length === 0 ? (
                  <div className="p-4 border border-dashed border-[#d4d4d4] rounded-[4px] text-center text-[12.5px] text-[#757575]">
                    Belum ada mitra kurir terdaftar. Pastikan akun kurir sudah
                    mendaftar di aplikasi KebunKita Kurir.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {couriers.map((c, idx) => {
                      const courierKey = getCourierKey(c, idx);
                      const busy = isCourierBusy(c, assignModalOrder.id);
                      const online = isCourierOnline(c);
                      const selectable = !busy && online;
                      const isSelected =
                        selectable && selectedCourierId === courierKey;
                      const courierAvatarUrl = getCourierAvatarUrl(c);
                      const hasValidAvatar =
                        Boolean(courierAvatarUrl) &&
                        !failedCourierAvatars[courierAvatarUrl];

                      return (
                        <label
                          key={courierKey}
                          className={`flex items-center justify-between gap-3 p-3 rounded-[4px] border transition-colors ${
                            !selectable
                              ? "border-[#ececec] bg-[#fafafa] opacity-60 cursor-not-allowed"
                              : isSelected
                              ? "border-[#2e7d4f] bg-[#f4faf6] cursor-pointer"
                              : "border-[#e2e2e2] hover:border-[#2e7d4f]/60 hover:bg-[#fafafa] cursor-pointer"
                          }`}
                        >
                          <input
                            type="radio"
                            name="courier_choice"
                            value={courierKey}
                            disabled={!selectable}
                            checked={isSelected}
                            onChange={() => {
                              if (selectable) selectCourierKey(courierKey);
                            }}
                            className="sr-only"
                          />

                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-full text-white font-semibold text-[13px] flex items-center justify-center shrink-0 overflow-hidden ${
                                hasValidAvatar
                                  ? "bg-[#eef6f1] border border-[#cde3d5]"
                                  : busy
                                  ? "bg-[#b45309]"
                                  : online
                                  ? "bg-[#2e7d4f]"
                                  : "bg-[#9ca3af]"
                              }`}
                            >
                              {hasValidAvatar ? (
                                <img
                                  src={courierAvatarUrl}
                                  alt={c.name || "Foto Kurir"}
                                  className="w-full h-full object-cover"
                                  onError={() =>
                                    setFailedCourierAvatars((prev) => ({
                                      ...prev,
                                      [courierAvatarUrl]: true,
                                    }))
                                  }
                                />
                              ) : c.name ? (
                                c.name.charAt(0).toUpperCase()
                              ) : (
                                "K"
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[13.5px] font-semibold text-[#222] truncate">
                                  {c.name}
                                </span>
                                {busy ? (
                                  <span className="px-1.5 py-0.5 text-[10.5px] font-medium rounded-[2px] border bg-[#fffbeb] text-[#92400e] border-[#fde68a]">
                                    Sedang Bertugas
                                  </span>
                                ) : (
                                  <span
                                    className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded-[2px] border ${
                                      online
                                        ? "bg-[#eef6f1] text-[#2e7d4f] border-[#cde3d5]"
                                        : "bg-[#f5f5f5] text-[#757575] border-[#e0e0e0]"
                                    }`}
                                  >
                                    {online ? "Online" : "Offline"}
                                  </span>
                                )}
                              </div>
                              <div className="text-[12px] text-[#666] truncate tabular-nums">
                                {c.phone || c.email}
                              </div>
                            </div>
                          </div>

                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              !selectable
                                ? "border-[#d6d6d6] bg-[#efefef]"
                                : isSelected
                                ? "border-[#2e7d4f] bg-[#2e7d4f]"
                                : "border-[#bfbfbf] bg-white"
                            }`}
                          >
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {couriers.length > 0 && availableCouriersCount === 0 && (
                  <p className="text-[12px] text-[#b45309] mt-2">
                    Semua mitra kurir sedang bertugas atau Offline saat ini.
                    Tunggu kurir menyelesaikan pengantaran terlebih dahulu.
                  </p>
                )}

                {isSelectedCourierValid && selectedCourier && (
                  <p className="text-[12px] text-[#1f5c39] bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] px-3 py-1.5 mt-2 tabular-nums">
                    Kurir dipilih:{" "}
                    <span className="font-semibold">
                      {selectedCourier.name}
                    </span>
                    {selectedCourier.phone ? ` (${selectedCourier.phone})` : ""}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#efefef] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeAssignCourierModal}
                  disabled={assigningCourier}
                  className={btnOutline}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    assigningCourier ||
                    availableCouriersCount === 0 ||
                    !isSelectedCourierValid
                  }
                  className="px-4 h-9 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {assigningCourier ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    "Tugaskan & Kirim Kurir"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NOTIFIKASI PESANAN BARU */}
      <div
        className={`fixed top-16 md:top-24 right-3 md:right-6 z-[65] transition-all duration-500 ${
          showNotification
            ? "translate-x-0 opacity-100"
            : "translate-x-32 opacity-0 pointer-events-none"
        }`}
      >
        <div className="bg-white px-4 py-3 rounded-[4px] shadow-lg border border-[#e5e5e5] border-l-4 border-l-[#2e7d4f] flex items-start gap-2.5">
          <Bell className="w-4 h-4 text-[#2e7d4f] mt-0.5 shrink-0" />
          <div>
            <h4 className="font-semibold text-[13.5px] text-[#222]">
              Pesanan baru masuk
            </h4>
            <p className="text-[12px] text-[#757575] mt-0.5">
              Segera cek daftar pesanan di bawah.
            </p>
          </div>
        </div>
      </div>

      {/* HEADER (seragam dengan OrderHistory.jsx & ManageProducts.jsx) */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        <div className="hidden md:block border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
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
                    {currentUser?.name || "Akun Seller"}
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
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5] font-medium text-[#2e7d4f]"
                    >
                      Pesanan Masuk
                    </Link>
                    <Link
                      to="/analytics"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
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
              <span className="md:hidden">Pesanan Masuk</span>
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
              to="/"
              className="hidden md:inline-block text-[12.5px] font-medium border border-white/45 hover:bg-white/10 px-3.5 py-1.5 rounded-[4px] transition-colors"
            >
              Lihat Toko
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-2.5 md:px-4 pt-3 md:pt-4">
        <nav
          className={`lg:hidden ${card} flex overflow-x-auto no-scrollbar px-1 mb-3`}
        >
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
          <aside className={`hidden lg:block lg:col-span-3 ${card} p-4 space-y-4`}>
            <div className="flex items-center gap-3 pb-4 border-b border-[#efefef]">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayShopName}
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
                <div className="text-[12px] text-[#2e7d4f]">
                  Penjual Terverifikasi
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11.5px] font-medium text-[#888] mb-1.5 px-3">
                Pesanan & Performa
              </div>
              <div className="space-y-0.5">
                <Link
                  to="/incoming-orders"
                  className="px-3 py-2 rounded-[4px] bg-[#eef6f1] text-[#2e7d4f] font-medium text-[13px] flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ClipboardList className="w-4 h-4 shrink-0" />
                    <span>Pesanan Masuk</span>
                  </span>
                  <span className="text-[11px] font-semibold bg-[#2e7d4f] text-white px-2 leading-5 rounded-full tabular-nums">
                    {orders.length}
                  </span>
                </Link>
                <Link to="/analytics" className={sideLink}>
                  <BarChart3 className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Data & Statistik Toko</span>
                </Link>
                <Link to="/chat" className={sideLink}>
                  <MessageCircle className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Chat Pembeli</span>
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className="text-[11.5px] font-medium text-[#888] mb-1.5 px-3">
                Produk
              </div>
              <Link to="/manage-products" className={sideLink}>
                <Package className="w-4 h-4 shrink-0 text-[#757575]" />
                <span>Produk Saya & Tambah Baru</span>
              </Link>
            </div>
          </aside>

          {/* KONTEN UTAMA */}
          <div className="lg:col-span-9 space-y-3">
            <div className={`${card} overflow-hidden`}>
              <div className="hidden md:flex px-5 py-4 border-b border-[#efefef] items-center justify-between gap-3">
                <div>
                  <h1 className="text-[17px] font-semibold text-[#1f1f1f]">
                    Pesanan Masuk
                  </h1>
                  <p className="text-[12.5px] text-[#757575] mt-0.5">
                    Pantau pembayaran, tugaskan kurir KebunKita, serta cek bukti
                    penerimaan pembeli
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={refreshing || loading}
                  className="px-3 h-8 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[12px] font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
                  />
                  <span>Muat Ulang</span>
                </button>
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
                    className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors tabular-nums ${
                      activeTab === tab.id
                        ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                        : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-3 md:p-4 bg-[#f8f8f8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 md:gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-[#999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari No. Invoice, pembeli, atau produk..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] pl-9 pr-8 py-2 text-[13px] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#333]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span className="text-[12px] text-[#757575] tabular-nums">
                    Menampilkan {filteredOrders.length} pesanan
                  </span>
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={refreshing || loading}
                    className="md:hidden px-2.5 h-7 bg-white border border-[#d4d4d4] text-[#444] text-[11.5px] font-medium rounded-[4px] inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`}
                    />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className={`${card} p-5 md:p-6 animate-pulse space-y-4`}
                  >
                    <div className="h-5 bg-[#eaeaea] rounded w-1/3" />
                    <div className="h-24 bg-[#eaeaea] rounded w-full" />
                  </div>
                ))}
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className={`${card} py-14 md:py-16 px-4 text-center`}>
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#f5f5f5] border border-[#e8e8e8] flex items-center justify-center">
                  <ClipboardList
                    className="w-6 h-6 text-[#999]"
                    strokeWidth={1.6}
                  />
                </div>
                <h3 className="text-[15px] font-semibold text-[#1f1f1f] mb-1">
                  {orders.length === 0
                    ? "Belum ada pesanan masuk"
                    : "Tidak ada pesanan pada filter ini"}
                </h3>
                <p className="text-[#757575] text-[13px] max-w-sm mx-auto">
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
                  const statusInfo = getStatusBadge(order, isRefunded);
                  const StatusIcon = statusInfo.Icon;
                  const invoiceCode = `INV-KK-${String(order.id).padStart(
                    4,
                    "0"
                  )}`;
                  const proofInfo = getDeliveryProofInfo(order);
                  const disputeEvidenceUrl = order.dispute?.evidence_image
                    ? resolveStorageUrl(order.dispute.evidence_image)
                    : "";
                  const assignedCourierAvatar = order.courier
                    ? getCourierAvatarUrl(order.courier)
                    : "";
                  const hasAssignedCourierAvatar =
                    Boolean(assignedCourierAvatar) &&
                    !failedCourierAvatars[assignedCourierAvatar];

                  return (
                    <div key={order.id} className={`${card} overflow-hidden`}>
                      <div className="bg-[#f8f8f8] px-3.5 md:px-5 py-3 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <div className="flex items-center gap-2 md:gap-2.5 flex-wrap min-w-0">
                          <div className="w-7 h-7 rounded-full bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] font-semibold text-[12px] flex items-center justify-center shrink-0">
                            {order.user?.name
                              ? order.user.name.charAt(0).toUpperCase()
                              : "P"}
                          </div>
                          <span className="font-semibold text-[13px] text-[#222] truncate">
                            {order.user?.name || "Pembeli"}
                          </span>

                          {buyerUserId && (
                            <Link
                              to={`/chat/${buyerUserId}`}
                              className="px-2.5 py-0.5 border border-[#cde3d5] bg-[#eef6f1] text-[#2e7d4f] hover:bg-[#e1efe6] text-[11.5px] font-medium rounded-[3px] inline-flex items-center gap-1 transition-colors"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>Chat Pembeli</span>
                            </Link>
                          )}

                          <span className="text-[12px] text-[#757575] tabular-nums w-full sm:w-auto">
                            {formatDateTime(order.created_at)}
                          </span>
                        </div>

                        <div className="flex items-center flex-wrap gap-2 ml-auto">
                          <span className="font-mono text-[12px] text-[#333] font-semibold tabular-nums">
                            {invoiceCode}
                          </span>
                          {disputeBadge && (
                            <span
                              className={`px-2 py-0.5 rounded-[3px] border text-[11px] font-semibold ${disputeBadge.className}`}
                            >
                              {disputeBadge.label}
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border text-[11px] font-semibold ${statusInfo.className}`}
                          >
                            <StatusIcon className="w-3 h-3" />
                            <span>{statusInfo.label}</span>
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 md:p-5 grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-5">
                        <div className="lg:col-span-7 divide-y divide-[#f0f0f0]">
                          {(order.items || []).map((item) => (
                            <div
                              key={item.id}
                              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {item.product?.image ? (
                                  <img
                                    src={resolveStorageUrl(item.product.image)}
                                    className="w-14 h-14 rounded-[4px] object-cover border border-[#e8e8e8] shrink-0 bg-[#f2f2f2]"
                                    alt={item.product?.name || "Produk"}
                                  />
                                ) : (
                                  <div className="w-14 h-14 rounded-[4px] border border-[#e8e8e8] shrink-0 bg-[#f2f2f2] flex items-center justify-center text-[#999]">
                                    <Package
                                      className="w-5 h-5"
                                      strokeWidth={1.6}
                                    />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-[13px] font-medium text-[#1f1f1f] truncate">
                                    {item.product?.name || "Produk"}
                                  </div>
                                  <div className="text-[12px] text-[#757575] tabular-nums mt-0.5">
                                    {item.quantity} × {formatRupiah(item.price)}
                                  </div>
                                </div>
                              </div>
                              <div className="text-[13px] font-semibold text-[#1f1f1f] tabular-nums shrink-0 whitespace-nowrap">
                                {formatRupiah(
                                  Number(item.price || 0) *
                                    Number(item.quantity || 0)
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="lg:col-span-5 bg-[#f8f8f8] p-3 md:p-3.5 rounded-[4px] border border-[#efefef] text-[12px] space-y-1.5">
                          <div className="flex items-center justify-between gap-2 font-semibold text-[#333]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#2e7d4f] shrink-0" />
                              <span>Alamat Pengiriman</span>
                            </span>
                            {order.user?.phone && (
                              <span className="text-[#2e7d4f] font-medium tabular-nums">
                                {order.user.phone}
                              </span>
                            )}
                          </div>
                          <p className="text-[#555] leading-relaxed">
                            {order.user?.address || "-"}
                          </p>
                          <div className="pt-1 text-[#757575]">
                            Pembayaran:{" "}
                            <span className="text-[#222] font-medium">
                              {order.payment_method === "tunai"
                                ? "Tunai (COD)"
                                : order.payment_provider || "Transfer"}
                            </span>
                          </div>
                          {order.courier && (
                            <div className="pt-2 mt-2 border-t border-[#e5e5e5] flex items-center justify-between gap-2 text-[#1f5c39]">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-6 h-6 rounded-full bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] text-[10.5px] font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                                  {hasAssignedCourierAvatar ? (
                                    <img
                                      src={assignedCourierAvatar}
                                      alt={order.courier.name || "Kurir"}
                                      className="w-full h-full object-cover"
                                      onError={() =>
                                        setFailedCourierAvatars((prev) => ({
                                          ...prev,
                                          [assignedCourierAvatar]: true,
                                        }))
                                      }
                                    />
                                  ) : order.courier.name ? (
                                    order.courier.name.charAt(0).toUpperCase()
                                  ) : (
                                    "K"
                                  )}
                                </div>
                                <span className="font-medium truncate">
                                  Kurir: {order.courier.name}
                                </span>
                              </div>
                              {order.courier.phone && (
                                <span className="shrink-0 tabular-nums">
                                  {order.courier.phone}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* PANEL INFO KOMPLAIN & KEPUTUSAN ADMIN */}
                      {order.dispute && (
                        <div
                          className={`mx-3.5 md:mx-5 mb-3.5 md:mb-4 rounded-[4px] border p-3.5 md:p-4 flex flex-col sm:flex-row items-start justify-between gap-3.5 ${
                            order.dispute.status === "open"
                              ? "bg-[#fffbeb] border-[#fde68a]"
                              : order.dispute.status === "resolved_seller"
                              ? "bg-[#f4faf6] border-[#cde3d5]"
                              : "bg-red-50/75 border-red-200"
                          }`}
                        >
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex items-start gap-1.5">
                              <AlertTriangle
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  order.dispute.status === "open"
                                    ? "text-[#b45309]"
                                    : order.dispute.status === "resolved_seller"
                                    ? "text-[#2e7d4f]"
                                    : "text-red-600"
                                }`}
                              />
                              <span
                                className={`text-[13px] font-semibold ${
                                  order.dispute.status === "open"
                                    ? "text-[#92400e]"
                                    : order.dispute.status === "resolved_seller"
                                    ? "text-[#1f5c39]"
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
                              <span className="text-[#757575]">
                                Alasan Komplain:
                              </span>{" "}
                              <strong className="font-medium">
                                {order.dispute.reason}
                              </strong>
                            </div>

                            {order.dispute.description && (
                              <p className="text-[12px] text-[#555] leading-relaxed">
                                Keterangan Pembeli: "{order.dispute.description}"
                              </p>
                            )}

                            {order.dispute.admin_note && (
                              <div className="mt-1.5 bg-white/90 border border-[#e5e5e5] rounded-[4px] px-3 py-2 text-[12px] text-[#222]">
                                <span className="font-semibold text-[#2e7d4f]">
                                  Catatan Admin:
                                </span>{" "}
                                {order.dispute.admin_note}
                              </div>
                            )}

                            {disputeEvidenceUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  openDisputeEvidenceModal(order, invoiceCode)
                                }
                                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2e7d4f] hover:underline pt-0.5"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                <span>Lihat foto bukti komplain pembeli</span>
                              </button>
                            )}
                          </div>

                          {disputeEvidenceUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                openDisputeEvidenceModal(order, invoiceCode)
                              }
                              className="shrink-0 cursor-zoom-in"
                              title="Klik untuk memperbesar foto bukti komplain"
                            >
                              {failedProofUrls[disputeEvidenceUrl] ? (
                                <div className="w-16 h-16 md:w-20 md:h-20 rounded-[4px] border border-[#dcdcdc] bg-white flex items-center justify-center text-[#999]">
                                  <ImageOff className="w-5 h-5" />
                                </div>
                              ) : (
                                <img
                                  src={disputeEvidenceUrl}
                                  alt="Foto Bukti Komplain"
                                  onError={() =>
                                    markProofFailed(disputeEvidenceUrl)
                                  }
                                  className="w-16 h-16 md:w-20 md:h-20 rounded-[4px] object-cover border border-[#dcdcdc] hover:opacity-90 bg-white"
                                />
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {/* BUKTI FOTO PENGANTARAN / PENERIMAAN BARANG DARI KURIR */}
                      {proofInfo.photoUrl && (
                        <div className="mx-3.5 md:mx-5 mb-3.5 md:mb-4 bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] p-3 md:p-3.5 flex items-center justify-between gap-3 md:gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1f5c39]">
                              <Camera className="w-4 h-4 shrink-0" />
                              <span>
                                Bukti Pengantaran & Penerimaan Barang (Kurir)
                              </span>
                            </div>
                            {order.courier?.name && (
                              <div className="text-[12px] text-[#2e7d4f]">
                                Kurir pengantar: {order.courier.name}
                              </div>
                            )}
                            {proofInfo.note && (
                              <p className="text-[12px] text-[#444] italic">
                                "{proofInfo.note}"
                              </p>
                            )}
                            {proofInfo.receivedAt && (
                              <div className="text-[12px] text-[#757575]">
                                Diterima pada{" "}
                                {formatDateTime(proofInfo.receivedAt, "long")}
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                openDeliveryProofModal(
                                  order,
                                  invoiceCode,
                                  proofInfo
                                )
                              }
                              className="inline-block text-[12px] font-medium text-[#2e7d4f] hover:underline pt-0.5"
                            >
                              Lihat foto bukti pengantaran
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              openDeliveryProofModal(
                                order,
                                invoiceCode,
                                proofInfo
                              )
                            }
                            className="shrink-0 cursor-zoom-in focus:outline-none"
                            title="Klik untuk memperbesar foto bukti pengantaran"
                          >
                            {failedProofUrls[proofInfo.photoUrl] ? (
                              <div className="w-16 h-16 md:w-20 md:h-20 rounded-[4px] border border-[#cde3d5] bg-white flex items-center justify-center text-[#999]">
                                <ImageOff className="w-5 h-5" />
                              </div>
                            ) : (
                              <img
                                src={proofInfo.photoUrl}
                                alt="Bukti Pengantaran Kurir"
                                onError={() =>
                                  markProofFailed(proofInfo.photoUrl)
                                }
                                className="w-16 h-16 md:w-20 md:h-20 rounded-[4px] object-cover border border-[#cde3d5] hover:opacity-90 bg-white"
                              />
                            )}
                          </button>
                        </div>
                      )}

                      <div className="bg-[#fafafa] px-3.5 md:px-5 py-3 md:py-3.5 border-t border-[#efefef] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                        <div className="text-[12px] text-[#757575] leading-relaxed">
                          {isRefunded ? (
                            "Sengketa selesai dengan pengembalian dana (refund) ke pembeli."
                          ) : (
                            <>
                              {order.status === "pending" &&
                                (order.payment_method === "tunai"
                                  ? "Pesanan COD siap dikemas & diserahkan ke kurir."
                                  : "Menunggu pembayaran dari pembeli.")}
                              {order.status === "dibayar" &&
                                "Pembayaran diterima. Pilih kurir KebunKita untuk menjemput pesanan."}
                              {order.status === "dikirim" &&
                                (order.courier
                                  ? `Sedang diantar oleh kurir ${order.courier.name}.`
                                  : "Pesanan dalam perjalanan ke alamat pembeli.")}
                              {order.status === "selesai" &&
                                "Pesanan telah dikonfirmasi selesai."}
                            </>
                          )}
                        </div>

                        <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-2 sm:gap-2.5 shrink-0">
                          <div className="flex sm:block items-baseline justify-between sm:text-right sm:mr-1.5">
                            <span className="text-[11.5px] text-[#757575] sm:block">
                              Total Pesanan
                            </span>
                            <span
                              className={`text-[18px] font-bold tabular-nums leading-tight whitespace-nowrap ${
                                isRefunded
                                  ? "text-red-600 line-through"
                                  : "text-[#1f1f1f]"
                              }`}
                            >
                              {formatRupiah(order.total_price)}
                            </span>
                          </div>

                          {proofInfo.photoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                openDeliveryProofModal(
                                  order,
                                  invoiceCode,
                                  proofInfo
                                )
                              }
                              className={secondaryBtn}
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Bukti Pengantaran</span>
                            </button>
                          )}

                          {order.status === "pending" &&
                            order.payment_method === "tunai" && (
                              <button
                                type="button"
                                onClick={() => openAssignCourierModal(order)}
                                className={actionBtn}
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>Pilih Kurir & Kirim</span>
                              </button>
                            )}

                          {order.status === "pending" &&
                            order.payment_method !== "tunai" && (
                              <button
                                type="button"
                                onClick={() =>
                                  openConfirmStatusModal(order, "dibayar")
                                }
                                disabled={updatingStatusId === order.id}
                                className={actionBtn}
                              >
                                {updatingStatusId === order.id ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Memproses...</span>
                                  </>
                                ) : (
                                  "Konfirmasi Pembayaran"
                                )}
                              </button>
                            )}

                          {order.status === "dibayar" && (
                            <button
                              type="button"
                              onClick={() => openAssignCourierModal(order)}
                              className={actionBtn}
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Pilih Kurir & Kirim</span>
                            </button>
                          )}

                          {order.status === "dikirim" && (
                            <>
                              <button
                                type="button"
                                onClick={() => openAssignCourierModal(order)}
                                className={secondaryBtn}
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>
                                  {order.courier
                                    ? "Ganti Kurir"
                                    : "Tugaskan Kurir"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openConfirmStatusModal(order, "selesai")
                                }
                                disabled={updatingStatusId === order.id}
                                className={actionBtn}
                              >
                                {updatingStatusId === order.id ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Memproses...</span>
                                  </>
                                ) : (
                                  "Selesaikan Pesanan"
                                )}
                              </button>
                            </>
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

      <footer className="bg-white border-t border-[#e5e5e5] mt-8 py-4 px-4 text-center text-[12px] text-[#888]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      <MobileBottomNav />
    </div>
  );
}
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ShoppingCart,
  ShoppingBag,
  Store,
  MessageCircle,
  Clock,
  Banknote,
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Star,
  ImagePlus,
  X,
  Loader2,
  RotateCcw,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SUPABASE_PUBLIC_BASE =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";
const ACTIVE_COURIER_HOST =
  "https://manufacturers-cfr-containers-event.trycloudflare.com";

function resolveStorageUrl(path) {
  if (!path) return "";
  const raw = String(path).trim();
  if (!raw) return "";

  // Biarkan URL Supabase Storage apa adanya
  if (raw.toLowerCase().includes("/storage/v1/object/")) {
    return raw;
  }

  // Jika URL berasal dari backend kurir (trycloudflare.com lama/aktif atau localhost:8000)
  const tunnelMatch = raw.match(
    /^https?:\/\/[^/]+(?:\/api)?(\/(?:storage\/)?(?:courier-photos|delivery-proofs|delivery_proofs|proofs)\/.+)$/i
  );
  if (tunnelMatch) {
    const subPath = tunnelMatch[1];
    const normalized = subPath.replace(/^\/storage\//i, "/");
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
  const cleanNoStorage = clean.replace(/^(?:storage\/|api\/)+/i, "");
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

  return `${SUPABASE_PUBLIC_BASE}/${clean}`;
}

function getDeliveryProofInfo(order) {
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
    rawPhoto: rawPhoto ? String(rawPhoto).trim() : "",
    photoUrl: rawPhoto ? resolveStorageUrl(rawPhoto) : "",
    note,
    receivedAt,
  };
}

function getPaymentDeadlineInfo(createdAt, nowMs) {
  if (!createdAt) {
    return { isExpired: false, countdownText: "24:00:00", deadlineLabel: "-" };
  }

  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) {
    return { isExpired: false, countdownText: "24:00:00", deadlineLabel: "-" };
  }

  const deadlineMs = createdMs + ONE_DAY_MS;
  const diffMs = deadlineMs - nowMs;

  const deadlineLabel = new Date(deadlineMs).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (diffMs <= 0) {
    return {
      isExpired: true,
      countdownText: "00:00:00",
      deadlineLabel,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(
    2,
    "0"
  );
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return {
    isExpired: false,
    countdownText: `${hours}:${minutes}:${seconds}`,
    deadlineLabel,
  };
}

function formatDate(value, withTime = false, monthStyle = "long") {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  if (withTime) {
    return d.toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: monthStyle,
    year: "numeric",
  });
}

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [reviewedKeys, setReviewedKeys] = useState([]);
  const [fallbackProofIds, setFallbackProofIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("semua");
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // State Modal Konfirmasi Pesanan Diterima + Upload Bukti Sampai
  const [receiptModalOrder, setReceiptModalOrder] = useState(null);
  const [receiptProofFile, setReceiptProofFile] = useState(null);
  const [receiptProofPreview, setReceiptProofPreview] = useState(null);
  const [receiptNote, setReceiptNote] = useState("");
  const [submittingReceipt, setSubmittingReceipt] = useState(false);

  // State Modal Ajukan Pengembalian / Sengketa
  const [disputeModalOrder, setDisputeModalOrder] = useState(null);
  const [disputeReason, setDisputeReason] = useState(
    "Tanaman layu, patah, atau mati saat diterima"
  );
  const [disputeDescription, setDisputeDescription] = useState("");
  const [disputeEvidence, setDisputeEvidence] = useState(null);
  const [disputePreview, setDisputePreview] = useState(null);
  const [submittingDispute, setSubmittingDispute] = useState(false);

  // State Modal Pilih Produk
  const [selectReviewOrder, setSelectReviewOrder] = useState(null);

  // State Modal Penilaian / Ulasan Produk (Maksimal 4 Foto)
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImages, setReviewImages] = useState([]);
  const [reviewPreviews, setReviewPreviews] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);

  const toastTimer = useRef(null);
  const menuRef = useRef(null);
  const receiptInputRef = useRef(null);
  const disputeInputRef = useRef(null);
  const reviewInputRef = useRef(null);
  const receiptPreviewRef = useRef(null);
  const disputePreviewRef = useRef(null);
  const reviewPreviewsRef = useRef([]);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  useEffect(() => {
    receiptPreviewRef.current = receiptProofPreview;
  }, [receiptProofPreview]);

  useEffect(() => {
    disputePreviewRef.current = disputePreview;
  }, [disputePreview]);

  useEffect(() => {
    reviewPreviewsRef.current = reviewPreviews;
  }, [reviewPreviews]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (receiptPreviewRef.current) {
        URL.revokeObjectURL(receiptPreviewRef.current);
      }
      if (disputePreviewRef.current) {
        URL.revokeObjectURL(disputePreviewRef.current);
      }
      reviewPreviewsRef.current.forEach((url) => URL.revokeObjectURL(url));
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

  const closeReceiptModal = (force = false) => {
    if (submittingReceipt && !force) return;
    if (receiptProofPreview) URL.revokeObjectURL(receiptProofPreview);
    setReceiptModalOrder(null);
    setReceiptProofFile(null);
    setReceiptProofPreview(null);
    setReceiptNote("");
    if (receiptInputRef.current) receiptInputRef.current.value = "";
  };

  const closeReviewModal = (force = false) => {
    if (submittingReview && !force) return;
    reviewPreviews.forEach((url) => URL.revokeObjectURL(url));
    setReviewModal(null);
    setReviewImages([]);
    setReviewPreviews([]);
    if (reviewInputRef.current) reviewInputRef.current.value = "";
  };

  const closeDisputeModal = (force = false) => {
    if (submittingDispute && !force) return;
    if (disputePreview) URL.revokeObjectURL(disputePreview);
    setDisputeModalOrder(null);
    setDisputeEvidence(null);
    setDisputePreview(null);
    if (disputeInputRef.current) disputeInputRef.current.value = "";
  };

  useEffect(() => {
    if (
      !receiptModalOrder &&
      !selectReviewOrder &&
      !reviewModal &&
      !disputeModalOrder
    ) {
      return;
    }
    const handleEsc = (e) => {
      if (e.key !== "Escape") return;
      if (reviewModal && !submittingReview) {
        closeReviewModal();
      } else if (selectReviewOrder) {
        setSelectReviewOrder(null);
      } else if (receiptModalOrder && !submittingReceipt) {
        closeReceiptModal();
      } else if (disputeModalOrder && !submittingDispute) {
        closeDisputeModal();
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [
    receiptModalOrder,
    selectReviewOrder,
    reviewModal,
    disputeModalOrder,
    submittingReceipt,
    submittingReview,
    submittingDispute,
    receiptProofPreview,
    reviewPreviews,
    disputePreview,
  ]);

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3200);
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const fetchOrdersAndDisputes = async () => {
    try {
      const [orderRes, disputeRes, reviewRes] = await Promise.all([
        fetch(`${API_BASE}/orders`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch(`${API_BASE}/my-disputes`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch(`${API_BASE}/my-reviews`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }).catch(() => null),
      ]);

      const orderResult = await orderRes.json().catch(() => ({}));
      const disputeResult = await disputeRes.json().catch(() => ({}));

      if (orderResult.success && Array.isArray(orderResult.data)) {
        setOrders(orderResult.data);
      } else {
        setOrders([]);
      }

      if (disputeResult.success && Array.isArray(disputeResult.data)) {
        setDisputes(disputeResult.data);
      }

      if (reviewRes && reviewRes.ok) {
        const reviewResult = await reviewRes.json().catch(() => ({}));
        if (reviewResult.success && Array.isArray(reviewResult.data)) {
          setReviewedKeys(reviewResult.data);
        }
      }
    } catch (err) {
      console.error("Gagal memuat riwayat:", err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchOrdersAndDisputes();
  }, [token, navigate]);

  // Timer 1 detik untuk menghitung mundur batas pembayaran 1 hari (24 jam)
  useEffect(() => {
    const hasPending = orders.some(
      (o) => o?.status === "pending" && o?.payment_method !== "tunai"
    );
    if (!hasPending) return;

    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [orders]);

  const handlePayNow = async (order) => {
    const deadlineInfo = getPaymentDeadlineInfo(order.created_at, Date.now());
    if (deadlineInfo.isExpired) {
      showToast("Batas waktu pembayaran 1 hari telah berakhir.", "error");
      return;
    }

    if (!window.snap) {
      showToast(
        "Layanan pembayaran Midtrans belum siap. Silakan muat ulang halaman.",
        "error"
      );
      return;
    }

    setPayingOrderId(order.id);
    try {
      const res = await fetch(`${API_BASE}/orders/${order.id}/pay`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const data = await res.json();

      if (res.ok && data.success && data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: async function () {
            try {
              await fetch(`${API_BASE}/orders/${order.id}/status`, {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                  Accept: "application/json",
                },
                body: JSON.stringify({ status: "dibayar" }),
              });
            } catch {
              // Status akan ikut tersinkron via webhook Midtrans / refresh
            }
            setPayingOrderId(null);
            showToast(
              "Pembayaran berhasil. Pesananmu segera dikemas penjual.",
              "success"
            );
            fetchOrdersAndDisputes();
          },
          onPending: function () {
            setPayingOrderId(null);
            showToast(
              "Selesaikan pembayaranmu sebelum batas waktu 1 hari berakhir ya.",
              "success"
            );
          },
          onError: function () {
            setPayingOrderId(null);
            showToast("Transaksi pembayaran gagal.", "error");
          },
          onClose: function () {
            setPayingOrderId(null);
            showToast(
              "Jendela pembayaran ditutup. Kamu bisa lanjutkan sebelum batas waktu berakhir.",
              "error"
            );
          },
        });
      } else {
        setPayingOrderId(null);
        showToast(data.message || "Gagal memproses pembayaran.", "error");
      }
    } catch {
      setPayingOrderId(null);
      showToast("Terjadi kesalahan jaringan saat membuka pembayaran.", "error");
    }
  };

  const openReceiptModal = (order) => {
    if (receiptProofPreview) URL.revokeObjectURL(receiptProofPreview);
    setReceiptModalOrder(order);
    setReceiptProofFile(null);
    setReceiptProofPreview(null);
    setReceiptNote("");
    if (receiptInputRef.current) receiptInputRef.current.value = "";
  };

  const handleReceiptProofChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      showToast("Ukuran foto bukti maksimal 3MB.", "error");
      e.target.value = "";
      return;
    }

    if (receiptProofPreview) URL.revokeObjectURL(receiptProofPreview);
    setReceiptProofFile(file);
    setReceiptProofPreview(URL.createObjectURL(file));
  };

  const handleSubmitConfirmReceipt = async (e) => {
    e.preventDefault();
    if (!receiptModalOrder) return;

    if (!receiptProofFile) {
      showToast(
        "Unggah foto bukti tanaman sudah sampai terlebih dahulu.",
        "error"
      );
      return;
    }

    setSubmittingReceipt(true);
    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("status", "selesai");
    formData.append("delivery_proof", receiptProofFile);
    if (receiptNote.trim()) {
      formData.append("delivery_note", receiptNote.trim());
    }

    try {
      const response = await fetch(
        `${API_BASE}/orders/${receiptModalOrder.id}/status`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: formData,
        }
      );

      const data = await response.json();
      if (response.ok && data.success) {
        showToast(
          "Pesanan dikonfirmasi selesai. Status di penjual otomatis diperbarui.",
          "success"
        );
        closeReceiptModal(true);
        fetchOrdersAndDisputes();
      } else {
        const firstError = data.errors
          ? Object.values(data.errors)[0][0]
          : null;
        showToast(
          firstError || data.message || "Gagal mengonfirmasi pesanan.",
          "error"
        );
      }
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setSubmittingReceipt(false);
    }
  };

  const openReviewModal = (orderId, product) => {
    reviewPreviews.forEach((url) => URL.revokeObjectURL(url));
    setSelectReviewOrder(null);
    setReviewModal({ orderId, product });
    setReviewRating(5);
    setReviewComment("");
    setReviewImages([]);
    setReviewPreviews([]);
    if (reviewInputRef.current) reviewInputRef.current.value = "";
  };

  const handleQuickRateOrder = (order) => {
    const unreviewedItems = (order.items || []).filter(
      (item) =>
        item.product?.id &&
        !reviewedKeys.includes(`${order.id}-${item.product.id}`)
    );
    if (unreviewedItems.length === 1) {
      openReviewModal(order.id, unreviewedItems[0].product);
    } else if (unreviewedItems.length > 1) {
      setSelectReviewOrder(order);
    }
  };

  const handleReviewImagesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remainingSlots = 4 - reviewImages.length;
    if (remainingSlots <= 0) {
      showToast("Maksimal 4 foto untuk setiap ulasan.", "error");
      e.target.value = "";
      return;
    }

    const validFiles = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`Ukuran "${file.name}" melebihi 2MB.`, "error");
        continue;
      }
      validFiles.push(file);
    }

    if (files.length > remainingSlots) {
      showToast(
        "Hanya 4 foto pertama yang dipilih (maksimal 4 foto).",
        "error"
      );
    }

    if (validFiles.length > 0) {
      const newPreviews = validFiles.map((file) => URL.createObjectURL(file));
      setReviewImages((prev) => [...prev, ...validFiles]);
      setReviewPreviews((prev) => [...prev, ...newPreviews]);
    }

    e.target.value = "";
  };

  const handleRemoveReviewImage = (index) => {
    setReviewImages((prev) => prev.filter((_, idx) => idx !== index));
    setReviewPreviews((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;

    setSubmittingReview(true);
    const formData = new FormData();
    formData.append("order_id", reviewModal.orderId);
    formData.append("product_id", reviewModal.product.id);
    formData.append("rating", reviewRating);
    if (reviewComment.trim()) {
      formData.append("comment", reviewComment);
    }
    if (reviewImages.length > 0) {
      formData.append("image", reviewImages[0]);
      reviewImages.forEach((file) => {
        formData.append("images[]", file);
      });
    }

    try {
      const res = await fetch(`${API_BASE}/reviews`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: formData,
      });
      const result = await res.json();

      if (res.ok && result.success) {
        showToast(result.message || "Ulasan berhasil dikirim.", "success");
        setReviewedKeys((prev) => [
          ...prev,
          `${reviewModal.orderId}-${reviewModal.product.id}`,
        ]);
        closeReviewModal(true);
      } else {
        const firstError = result.errors
          ? Object.values(result.errors)[0][0]
          : null;
        showToast(
          firstError || result.message || "Gagal mengirim ulasan.",
          "error"
        );
      }
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const openDisputeModal = (order) => {
    if (disputePreview) URL.revokeObjectURL(disputePreview);
    setDisputeModalOrder(order);
    setDisputeReason("Tanaman layu, patah, atau mati saat diterima");
    setDisputeDescription("");
    setDisputeEvidence(null);
    setDisputePreview(null);
    if (disputeInputRef.current) disputeInputRef.current.value = "";
  };

  const handleEvidenceChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (disputePreview) URL.revokeObjectURL(disputePreview);
    setDisputeEvidence(file);
    setDisputePreview(URL.createObjectURL(file));
  };

  const handleSubmitDispute = async (e) => {
    e.preventDefault();
    if (!disputeModalOrder || !disputeDescription.trim()) return;

    setSubmittingDispute(true);
    const formData = new FormData();
    formData.append("order_id", disputeModalOrder.id);
    formData.append("reason", disputeReason);
    formData.append("description", disputeDescription);
    if (disputeEvidence) {
      formData.append("evidence_image", disputeEvidence);
    }

    try {
      const res = await fetch(`${API_BASE}/disputes`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: formData,
      });
      const result = await res.json();

      if (res.ok && result.success) {
        showToast(
          result.message || "Pengajuan pengembalian berhasil dikirim ke Admin.",
          "success"
        );
        closeDisputeModal(true);
        fetchOrdersAndDisputes();
      } else {
        showToast(
          result.message || "Gagal mengirim pengajuan pengembalian.",
          "error"
        );
      }
    } catch {
      showToast("Terjadi kesalahan koneksi ke server.", "error");
    } finally {
      setSubmittingDispute(false);
    }
  };

  const tabs = [
    { key: "semua", label: "Semua" },
    { key: "pending", label: "Belum Bayar" },
    { key: "dibayar", label: "Dikemas" },
    { key: "dikirim", label: "Dikirim" },
    { key: "selesai", label: "Selesai" },
  ];

  const filteredOrders = orders.filter((order) => {
    if (!order || !order.id) return false;
    if (activeTab === "semua") return true;
    return order.status === activeTab;
  });

  const getStatusBadge = (status, isExpired = false) => {
    const s = String(status || "").toLowerCase().trim();
    switch (s) {
      case "pending":
        return isExpired
          ? {
              label: "Kadaluarsa",
              style: "text-red-700 bg-red-50 border-red-200",
              Icon: XCircle,
            }
          : {
              label: "Belum Bayar",
              style: "text-amber-700 bg-amber-50 border-amber-200",
              Icon: Clock,
            };
      case "dibayar":
        return {
          label: "Sedang Dikemas",
          style: "text-sky-700 bg-sky-50 border-sky-200",
          Icon: Banknote,
        };
      case "dikirim":
        return {
          label: "Sedang Dikirim",
          style: "text-indigo-700 bg-indigo-50 border-indigo-200",
          Icon: Truck,
        };
      case "selesai":
        return {
          label: "Selesai",
          style: "text-[#2e7d4f] bg-[#eef6f1] border-[#cde3d5]",
          Icon: CheckCircle2,
        };
      case "dibatalkan":
      case "batal":
      case "cancelled":
      case "canceled":
      case "ditolak":
        return {
          label: "Dibatalkan",
          style: "text-red-600 bg-red-50 border-red-200",
          Icon: XCircle,
        };
      default:
        return {
          label: status ? String(status) : "Proses",
          style: "text-[#555] bg-[#f5f5f5] border-[#e0e0e0]",
          Icon: Package,
        };
    }
  };

  const getDisputeStatusInfo = (status) => {
    if (status === "open") {
      return {
        label: "Pengajuan Pengembalian Sedang Ditinjau Admin KebunKita",
        style: "bg-[#fffbeb] border-[#fde68a] text-[#92400e]",
      };
    }
    if (status === "resolved_refund") {
      return {
        label: "Putusan Admin: Dana Dikembalikan (Refund) ke Pembeli",
        style: "bg-sky-50 border-sky-200 text-sky-800",
      };
    }
    return {
      label: "Putusan Admin: Dana Diteruskan ke Penjual (Nursery)",
      style: "bg-[#f4faf6] border-[#cde3d5] text-[#1f5c39]",
    };
  };

  const getOrderShopInfo = (order) => {
    const shopNames = [];
    let primarySellerId =
      order.farmer_id ||
      order.items?.[0]?.product?.farmer_id ||
      order.items?.[0]?.product?.user_id ||
      null;

    (order.items || []).forEach((item) => {
      const prod = item.product;
      if (!prod) return;

      const sName =
        prod.shop?.shop_name ||
        prod.farmer?.shop?.shop_name ||
        prod.farmer?.name ||
        "";

      if (sName && !shopNames.includes(sName)) {
        shopNames.push(sName);
      }
      if (!primarySellerId) {
        primarySellerId = prod.farmer_id || prod.user_id || null;
      }
    });

    return {
      shopName: shopNames.length > 0 ? shopNames.join(", ") : "KebunKita",
      sellerId: primarySellerId,
    };
  };

  const ratingLabels = {
    1: "Sangat Buruk",
    2: "Kurang Segar / Layu",
    3: "Cukup Baik",
    4: "Subur & Packing Rapi",
    5: "Sangat Sehat, Rimbun & Memuaskan!",
  };

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8]";
  const btnPrimary =
    "px-4 h-9 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const btnOutline =
    "px-3.5 h-9 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const btnDangerOutline =
    "px-3.5 h-9 bg-white border border-[#f0c7c7] hover:bg-red-50 text-red-600 text-[13px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] text-[13px] text-[#222] focus:outline-none";
  const dropZone =
    "border border-dashed border-[#c8c8c8] hover:border-[#2e7d4f] bg-[#fafafa] hover:bg-[#f4faf6] rounded-[4px] flex flex-col items-center justify-center cursor-pointer overflow-hidden text-[#757575] hover:text-[#2e7d4f] transition-colors";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-20 md:pb-0">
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

      {/* HEADER (seragam dengan ManageProducts.jsx & Analytics.jsx) */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        <div className="hidden md:block border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
            <div className="flex items-center gap-4">
              <Link to="/" className={topLink}>
                Beranda
              </Link>
              {user?.role === "petani" && (
                <>
                  <Link to="/manage-products" className={topLink}>
                    Seller Centre
                  </Link>
                  <Link to="/incoming-orders" className={topLink}>
                    Pesanan Masuk
                  </Link>
                  <Link to="/analytics" className={topLink}>
                    Statistik Toko
                  </Link>
                </>
              )}
              {user?.role === "admin" && (
                <Link to="/admin" className={topLink}>
                  Admin Centre
                </Link>
              )}
            </div>

            <div className="flex items-center gap-5">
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
                    {user?.name ? user.name.charAt(0).toUpperCase() : "A"}
                  </span>
                  <span className="max-w-[150px] truncate">
                    {user?.name || "Akun"}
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
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5] font-medium text-[#2e7d4f]"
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

                    {user?.role === "petani" && (
                      <>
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
                          className="block px-3.5 py-2 hover:bg-[#f5f5f5]"
                        >
                          Statistik Toko
                        </Link>
                      </>
                    )}

                    {user?.role === "admin" && (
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
              Pesanan Saya
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>
            <Link
              to="/cart"
              className="p-1.5 hover:opacity-80 transition-opacity"
              title="Keranjang Belanja"
              aria-label="Keranjang Belanja"
            >
              <ShoppingCart className="w-6 h-6" strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1000px] mx-auto px-2.5 md:px-4 pt-3 md:pt-5">
        {/* TAB FILTER STATUS */}
        <div className={`${card} mb-3 overflow-x-auto no-scrollbar`}>
          <div className="flex min-w-max">
            {tabs.map((tab) => {
              const count =
                tab.key === "semua"
                  ? orders.length
                  : orders.filter((o) => o?.status === tab.key).length;
              const isActive = activeTab === tab.key;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 px-4 md:px-6 py-3 text-[13px] transition-colors border-b-2 whitespace-nowrap tabular-nums ${
                    isActive
                      ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                      : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                  }`}
                >
                  {tab.label}
                  {count > 0 && (
                    <span
                      className={`ml-1.5 text-[12px] ${
                        isActive ? "text-[#2e7d4f]" : "text-[#999]"
                      }`}
                    >
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* DAFTAR PESANAN */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`${card} p-5 animate-pulse space-y-4`}>
                <div className="flex justify-between border-b border-[#efefef] pb-3">
                  <div className="h-4 bg-[#eaeaea] rounded w-1/4" />
                  <div className="h-4 bg-[#eaeaea] rounded w-1/5" />
                </div>
                <div className="h-14 bg-[#eaeaea] rounded-[4px] w-full" />
                <div className="flex justify-end gap-2 pt-2">
                  <div className="h-9 bg-[#eaeaea] rounded-[4px] w-24" />
                  <div className="h-9 bg-[#eaeaea] rounded-[4px] w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className={`${card} py-16 px-4 text-center`}>
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#f5f5f5] border border-[#e8e8e8] flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-[#999]" strokeWidth={1.6} />
            </div>
            <h3 className="text-[15px] font-semibold text-[#1f1f1f] mb-1">
              Belum ada pesanan
            </h3>
            <p className="text-[#757575] text-[13px] mb-5 max-w-sm mx-auto">
              {activeTab === "semua"
                ? "Kamu belum pernah berbelanja. Yuk percantik halamanmu dengan koleksi bunga dan tanaman hias pertamamu."
                : "Tidak ada pesanan dengan status ini."}
            </p>
            <Link to="/" className={btnPrimary}>
              Jelajahi Bunga & Tanaman
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const isOnlinePending =
                order.status === "pending" && order.payment_method !== "tunai";
              const deadlineInfo = isOnlinePending
                ? getPaymentDeadlineInfo(order.created_at, nowMs)
                : { isExpired: false, countdownText: "", deadlineLabel: "" };

              const statusInfo = getStatusBadge(
                order.status,
                deadlineInfo.isExpired
              );
              const StatusIcon = statusInfo.Icon;
              const existingDispute = disputes.find(
                (d) => String(d.order_id) === String(order.id)
              );
              const disputeBadge = existingDispute
                ? getDisputeStatusInfo(existingDispute.status)
                : null;

              const { shopName, sellerId: sellerUserId } =
                getOrderShopInfo(order);

              const proofInfo = getDeliveryProofInfo(order);
              const canFallbackSupabase =
                Boolean(proofInfo.rawPhoto) &&
                !/^https?:\/\//i.test(proofInfo.rawPhoto);
              const supabaseProofUrl = canFallbackSupabase
                ? `${SUPABASE_PUBLIC_BASE}/${proofInfo.rawPhoto.replace(
                    /^\/+/,
                    ""
                  )}`
                : "";
              const proofHref =
                fallbackProofIds[order.id] && supabaseProofUrl
                  ? supabaseProofUrl
                  : proofInfo.photoUrl;

              const unreviewedItems = (order.items || []).filter(
                (item) =>
                  item.product?.id &&
                  !reviewedKeys.includes(`${order.id}-${item.product.id}`)
              );
              const hasUnreviewedItems =
                order.status === "selesai" && unreviewedItems.length > 0;
              const allItemsReviewed =
                order.status === "selesai" &&
                Array.isArray(order.items) &&
                order.items.length > 0 &&
                unreviewedItems.length === 0;

              return (
                <div key={order.id} className={`${card} overflow-hidden`}>
                  {/* BARIS ATAS KARTU */}
                  <div className="px-4 md:px-5 py-3 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px] min-w-0 flex-wrap">
                      {sellerUserId ? (
                        <Link
                          to={`/shop/${sellerUserId}`}
                          className="inline-flex items-center gap-1 bg-[#2e7d4f] hover:bg-[#24663f] text-white text-[11px] font-medium px-2 py-0.5 rounded-[3px] shrink-0 transition-colors max-w-[180px]"
                          title={`Kunjungi toko ${shopName}`}
                        >
                          <Store className="w-3 h-3 shrink-0" />
                          <span className="truncate">{shopName}</span>
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-[#2e7d4f] text-white text-[11px] font-medium px-2 py-0.5 rounded-[3px] shrink-0 max-w-[180px]">
                          <Store className="w-3 h-3 shrink-0" />
                          <span className="truncate">{shopName}</span>
                        </span>
                      )}

                      <span className="font-mono font-semibold text-[#1f1f1f] text-[12.5px] tabular-nums">
                        INV-KK-{String(order.id).padStart(4, "0")}
                      </span>

                      {sellerUserId &&
                        Number(sellerUserId) !== Number(user?.id) && (
                          <Link
                            to={`/chat/${sellerUserId}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#eef6f1] hover:bg-[#e1efe6] border border-[#cde3d5] text-[#2e7d4f] text-[11.5px] font-medium rounded-[3px] transition-colors"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>Chat Penjual</span>
                          </Link>
                        )}

                      <span className="hidden sm:inline text-[#dcdcdc]">|</span>
                      <span className="hidden sm:inline text-[12px] text-[#757575]">
                        {formatDate(order.created_at)}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-[3px] border shrink-0 ${statusInfo.style}`}
                    >
                      <StatusIcon className="w-3 h-3" />
                      <span>{statusInfo.label}</span>
                    </span>
                  </div>

                  {/* ITEM PESANAN */}
                  <div className="px-4 md:px-5 py-3.5 space-y-3">
                    {Array.isArray(order.items) && order.items.length > 0 ? (
                      <div className="divide-y divide-[#f0f0f0]">
                        {order.items.map((item) => {
                          const productObj = item.product;
                          const reviewKey = `${order.id}-${productObj?.id}`;
                          const isReviewed = reviewedKeys.includes(reviewKey);
                          const itemShopName =
                            productObj?.shop?.shop_name ||
                            productObj?.farmer?.shop?.shop_name ||
                            productObj?.farmer?.name;

                          return (
                            <div
                              key={item.id}
                              className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-16 h-16 rounded-[4px] bg-[#f2f2f2] border border-[#e8e8e8] overflow-hidden shrink-0">
                                  {productObj?.image ? (
                                    <img
                                      src={resolveStorageUrl(productObj.image)}
                                      alt={productObj?.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#999]">
                                      <Package
                                        className="w-5 h-5"
                                        strokeWidth={1.6}
                                      />
                                    </div>
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <Link
                                    to={
                                      productObj?.id
                                        ? `/product/${productObj.id}`
                                        : "#"
                                    }
                                    className="text-[13.5px] font-medium text-[#1f1f1f] hover:text-[#2e7d4f] line-clamp-2 leading-snug transition-colors"
                                  >
                                    {productObj?.name ||
                                      "Tanaman & Bunga Taman"}
                                  </Link>
                                  {itemShopName && (
                                    <div className="text-[11.5px] text-[#2e7d4f] mt-0.5 truncate">
                                      Toko: {itemShopName}
                                    </div>
                                  )}
                                  <div className="text-[12px] text-[#757575] mt-0.5 tabular-nums">
                                    {item.quantity} x {formatRupiah(item.price)}
                                  </div>

                                  {order.status === "selesai" && isReviewed && (
                                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#2e7d4f] bg-[#eef6f1] border border-[#cde3d5] px-2 py-0.5 rounded-[3px]">
                                      <Star className="w-3 h-3 fill-current" />
                                      <span>Sudah Diulas</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="text-[13.5px] font-semibold text-[#1f1f1f] shrink-0 tabular-nums whitespace-nowrap">
                                {formatRupiah(
                                  (item.price || 0) * (item.quantity || 1)
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[13px] text-[#555]">
                        <span>
                          Pesanan Tanaman & Bunga Taman (
                          {order.items_count || "1"} paket)
                        </span>
                        <span className="text-[12px] text-[#888]">
                          Klik Lihat Nota untuk detail item
                        </span>
                      </div>
                    )}

                    {/* METODE PEMBAYARAN & BATAS WAKTU 1 HARI */}
                    <div className="pt-2.5 border-t border-dashed border-[#e5e5e5] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#757575]">
                      <div>
                        <span>Metode Pembayaran: </span>
                        <span className="text-[#222] font-medium">
                          {order.payment_method === "tunai"
                            ? "Bayar di Tempat (COD)"
                            : order.payment_provider || "Transfer"}
                        </span>
                      </div>

                      {isOnlinePending && (
                        <div
                          className={`text-[12px] inline-flex items-center gap-1.5 tabular-nums ${
                            deadlineInfo.isExpired
                              ? "text-red-600 font-medium"
                              : "text-[#b45309]"
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Batas bayar 1 hari:</span>
                          <span className="font-semibold">
                            {deadlineInfo.isExpired
                              ? `Berakhir (${deadlineInfo.deadlineLabel})`
                              : `${deadlineInfo.deadlineLabel} (${deadlineInfo.countdownText})`}
                          </span>
                        </div>
                      )}

                      {!isOnlinePending && (
                        <span className="sm:hidden text-[11.5px] text-[#888]">
                          {formatDate(order.created_at, false, "short")}
                        </span>
                      )}
                    </div>

                    {/* BUKTI PENERIMAAN */}
                    {proofInfo.photoUrl && (
                      <div className="bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] p-3 flex items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#1f5c39]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#2e7d4f] shrink-0" />
                            <span>Bukti Tanaman Diterima Pembeli</span>
                          </div>
                          {proofInfo.note && (
                            <p className="text-[12px] text-[#444] italic truncate">
                              "{proofInfo.note}"
                            </p>
                          )}
                          {proofInfo.receivedAt && (
                            <div className="text-[11px] text-[#757575]">
                              Dikonfirmasi pada{" "}
                              {formatDate(proofInfo.receivedAt, true)}
                            </div>
                          )}
                        </div>

                        <a
                          href={proofHref}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0"
                          title="Klik untuk memperbesar foto bukti"
                        >
                          <img
                            src={proofHref}
                            onError={() => {
                              if (
                                canFallbackSupabase &&
                                !fallbackProofIds[order.id]
                              ) {
                                setFallbackProofIds((prev) => ({
                                  ...prev,
                                  [order.id]: true,
                                }));
                              }
                            }}
                            alt="Bukti Tanaman Sampai"
                            className="w-14 h-14 rounded-[4px] object-cover border border-[#cde3d5] hover:opacity-90 bg-white"
                          />
                        </a>
                      </div>
                    )}

                    {/* STATUS PENGAJUAN PENGEMBALIAN / SENGKETA */}
                    {existingDispute && disputeBadge && (
                      <div
                        className={`p-3 rounded-[4px] border text-[12px] space-y-1 ${disputeBadge.style}`}
                      >
                        <div className="flex items-start gap-1.5 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{disputeBadge.label}</span>
                        </div>
                        <div className="pl-5">
                          Alasan pengajuan:{" "}
                          <strong>{existingDispute.reason}</strong>
                        </div>
                        {existingDispute.admin_note && (
                          <div className="pl-5 pt-1 border-t border-black/10 italic">
                            Catatan Admin: "{existingDispute.admin_note}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* FOOTER KARTU & AKSI */}
                  <div className="bg-[#fafafa] px-4 md:px-5 py-3.5 border-t border-[#efefef] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-[12px] text-[#757575] leading-relaxed">
                      {order.status === "pending" &&
                        (deadlineInfo.isExpired ? (
                          <span className="text-red-600 font-medium">
                            Batas waktu pembayaran 1 hari telah habis. Silakan
                            buat pesanan baru.
                          </span>
                        ) : (
                          `Selesaikan pembayaran dalam 1 hari (sebelum ${deadlineInfo.deadlineLabel}) agar tanaman segera disiapkan penjual.`
                        ))}
                      {order.status === "dibayar" &&
                        "Penjual sedang mengemas tanaman pilihanmu dengan aman."}
                      {order.status === "dikirim" &&
                        "Tanaman dalam perjalanan. Unggah foto bukti & konfirmasi jika sudah sampai."}
                      {order.status === "selesai" &&
                        (allItemsReviewed
                          ? "Terima kasih telah memberikan ulasan untuk tanaman ini."
                          : "Pesanan selesai. Klik Nilai Produk untuk memberikan ulasan.")}
                    </div>

                    <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
                      <div className="flex items-baseline justify-between sm:justify-end gap-2">
                        <span className="text-[12px] text-[#666]">
                          Total Pesanan:
                        </span>
                        <span className="text-[16px] md:text-[18px] font-bold text-[#1f1f1f] tabular-nums whitespace-nowrap">
                          {formatRupiah(order.total_price)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {order.status !== "pending" && !existingDispute && (
                          <button
                            type="button"
                            onClick={() => openDisputeModal(order)}
                            className={btnDangerOutline}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Ajukan Pengembalian</span>
                          </button>
                        )}

                        <Link to={`/invoice/${order.id}`} className={btnOutline}>
                          <FileText className="w-3.5 h-3.5" />
                          <span>Lihat Nota</span>
                        </Link>

                        {isOnlinePending && (
                          <button
                            type="button"
                            disabled={
                              payingOrderId === order.id ||
                              deadlineInfo.isExpired
                            }
                            onClick={() => handlePayNow(order)}
                            className={btnPrimary}
                          >
                            {deadlineInfo.isExpired ? (
                              "Waktu Habis"
                            ) : payingOrderId === order.id ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Membuka...</span>
                              </>
                            ) : (
                              "Bayar Sekarang"
                            )}
                          </button>
                        )}

                        {order.status === "dikirim" && (
                          <button
                            type="button"
                            onClick={() => openReceiptModal(order)}
                            className={btnPrimary}
                          >
                            Pesanan Diterima
                          </button>
                        )}

                        {hasUnreviewedItems && (
                          <button
                            type="button"
                            onClick={() => handleQuickRateOrder(order)}
                            className="px-4 h-9 bg-amber-500 hover:bg-amber-600 text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>Nilai Produk</span>
                          </button>
                        )}

                        {order.status === "selesai" && (
                          <Link
                            to={
                              order.items?.[0]?.product?.id
                                ? `/product/${order.items[0].product.id}`
                                : "/"
                            }
                            className={
                              hasUnreviewedItems ? btnOutline : btnPrimary
                            }
                          >
                            Beli Lagi
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#e5e5e5] mt-8 py-4 px-4 text-center text-[12px] text-[#888]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      {/* MODAL KONFIRMASI PESANAN DITERIMA */}
      {receiptModalOrder && (
        <div
          onClick={() => closeReceiptModal()}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitConfirmReceipt}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[4px] max-w-md w-full max-h-[90vh] overflow-y-auto shadow-lg"
          >
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-[15px]">
                  Konfirmasi Tanaman Diterima
                </h3>
                <p className="text-[12px] text-white/80 tabular-nums">
                  INV-KK-{String(receiptModalOrder.id).padStart(4, "0")} •
                  Unggah foto bukti sampai
                </p>
              </div>
              <button
                type="button"
                disabled={submittingReceipt}
                onClick={() => closeReceiptModal()}
                aria-label="Tutup"
                className="w-7 h-7 rounded-[4px] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[13px]">
              <div className="bg-[#f4faf6] border border-[#cde3d5] rounded-[4px] p-3 text-[#1f5c39] leading-relaxed text-[12px]">
                Dengan mengonfirmasi selesai, status pesanan di akun penjual
                juga akan otomatis berubah menjadi <strong>Selesai</strong>.
              </div>

              <div>
                <label className="block text-[#444] font-medium mb-1.5">
                  <span className="text-red-500 mr-1">*</span>Foto Bukti Tanaman
                  Sudah Sampai
                </label>

                <label
                  htmlFor="receiptProofInput"
                  className={`${dropZone} w-full h-44`}
                >
                  {receiptProofPreview ? (
                    <img
                      src={receiptProofPreview}
                      alt="Preview Bukti Sampai"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-4 space-y-1.5 flex flex-col items-center">
                      <ImagePlus className="w-6 h-6" strokeWidth={1.6} />
                      <span className="text-[13px] font-medium text-[#444]">
                        Klik untuk Ambil / Pilih Foto Tanaman
                      </span>
                      <span className="text-[11px] text-[#888]">
                        Format JPG, PNG, WEBP (Maks. 3 MB)
                      </span>
                    </div>
                  )}
                </label>
                <input
                  ref={receiptInputRef}
                  id="receiptProofInput"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleReceiptProofChange}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-[#444] font-medium mb-1.5">
                  Catatan Penerimaan (Opsional)
                </label>
                <input
                  type="text"
                  value={receiptNote}
                  onChange={(e) => setReceiptNote(e.target.value)}
                  placeholder="Contoh: Tanaman sampai segar, akar & daun aman..."
                  className={inputBase}
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#efefef] flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingReceipt}
                onClick={() => closeReceiptModal()}
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingReceipt || !receiptProofFile}
                className={btnPrimary}
              >
                {submittingReceipt ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  "Konfirmasi Selesai"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PILIH PRODUK YANG INGIN DIULAS */}
      {selectReviewOrder && (
        <div
          onClick={() => setSelectReviewOrder(null)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[4px] max-w-md w-full overflow-hidden shadow-lg"
          >
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-[15px]">
                  Pilih Tanaman untuk Dinilai
                </h3>
                <p className="text-[12px] text-white/80 tabular-nums">
                  INV-KK-{String(selectReviewOrder.id).padStart(4, "0")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectReviewOrder(null)}
                aria-label="Tutup"
                className="w-7 h-7 rounded-[4px] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 divide-y divide-[#efefef] max-h-80 overflow-y-auto">
              {(selectReviewOrder.items || []).map((item) => {
                const prod = item.product;
                if (!prod?.id) return null;
                const isDone = reviewedKeys.includes(
                  `${selectReviewOrder.id}-${prod.id}`
                );

                return (
                  <div
                    key={item.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {prod.image ? (
                        <img
                          src={resolveStorageUrl(prod.image)}
                          alt={prod.name}
                          className="w-12 h-12 rounded-[4px] object-cover border border-[#e8e8e8] shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-[#f2f2f2] border border-[#e8e8e8] rounded-[4px] flex items-center justify-center text-[#999] shrink-0">
                          <Package className="w-4 h-4" strokeWidth={1.6} />
                        </div>
                      )}
                      <span className="text-[13px] font-medium text-[#222] truncate">
                        {prod.name}
                      </span>
                    </div>

                    {isDone ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2e7d4f] bg-[#eef6f1] border border-[#cde3d5] px-2.5 h-7 rounded-[3px] shrink-0">
                        <Star className="w-3 h-3 fill-current" />
                        <span>Sudah Diulas</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          openReviewModal(selectReviewOrder.id, prod)
                        }
                        className="px-3.5 h-8 bg-amber-500 hover:bg-amber-600 text-white text-[12px] font-semibold rounded-[4px] shrink-0 transition-colors"
                      >
                        Nilai
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PENILAIAN / ULASAN PRODUK */}
      {reviewModal && (
        <div
          onClick={() => closeReviewModal()}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitReview}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[4px] max-w-md w-full max-h-[90vh] overflow-y-auto shadow-lg"
          >
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-[15px]">Nilai Tanaman</h3>
                <p className="text-[12px] text-white/80">
                  Bagikan pengalamanmu untuk membantu pembeli lain
                </p>
              </div>
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => closeReviewModal()}
                aria-label="Tutup"
                className="w-7 h-7 rounded-[4px] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[13px]">
              <div className="flex items-center gap-3 bg-[#fafafa] p-3 rounded-[4px] border border-[#e8e8e8]">
                {reviewModal.product.image ? (
                  <img
                    src={resolveStorageUrl(reviewModal.product.image)}
                    alt={reviewModal.product.name}
                    className="w-12 h-12 rounded-[4px] object-cover border border-[#e8e8e8] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 bg-[#f2f2f2] border border-[#e8e8e8] rounded-[4px] flex items-center justify-center text-[#999] shrink-0">
                    <Package className="w-4 h-4" strokeWidth={1.6} />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-medium text-[13.5px] text-[#1f1f1f] truncate">
                    {reviewModal.product.name}
                  </div>
                  <div className="text-[11.5px] text-[#757575] font-mono tabular-nums">
                    INV-KK-{String(reviewModal.orderId).padStart(4, "0")}
                  </div>
                </div>
              </div>

              <div className="text-center py-2 space-y-2">
                <div className="text-[13px] text-[#555]">
                  Kesehatan & Kesegaran Tanaman
                </div>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Beri ${star} bintang`}
                      className={`p-0.5 transition-transform hover:scale-110 focus:outline-none ${
                        star <= reviewRating
                          ? "text-amber-400"
                          : "text-[#dcdcdc]"
                      }`}
                    >
                      <Star
                        className="w-7 h-7"
                        fill={star <= reviewRating ? "currentColor" : "none"}
                        strokeWidth={1.6}
                      />
                    </button>
                  ))}
                </div>
                <div className="text-[#b45309] text-[12px] font-medium">
                  {ratingLabels[reviewRating]}
                </div>
              </div>

              <div>
                <label className="block text-[#444] font-medium mb-1.5">
                  Ulasan Tanaman
                </label>
                <textarea
                  rows="3"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Ceritakan kesegaran daun & bunga, ukuran tanaman, keamanan packing, dan kecepatan pengiriman..."
                  className={inputBase}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[#444] font-medium">
                    Tambah Foto Tanaman (Opsional)
                  </label>
                  <span className="text-[11.5px] text-[#888] tabular-nums">
                    {reviewPreviews.length}/4 foto
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  {reviewPreviews.map((src, idx) => (
                    <div
                      key={src}
                      className="relative aspect-square rounded-[4px] border border-[#e8e8e8] overflow-hidden bg-[#fafafa]"
                    >
                      <img
                        src={src}
                        alt={`Preview Ulasan ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveReviewImage(idx)}
                        title="Hapus foto"
                        aria-label="Hapus foto"
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {reviewPreviews.length < 4 && (
                    <label
                      htmlFor="reviewImageInput"
                      className={`${dropZone} aspect-square`}
                    >
                      <div className="text-center p-1.5 flex flex-col items-center gap-1">
                        <ImagePlus className="w-4 h-4" strokeWidth={1.7} />
                        <span className="text-[10.5px] font-medium leading-tight">
                          Pilih Foto
                        </span>
                      </div>
                    </label>
                  )}
                </div>

                <input
                  ref={reviewInputRef}
                  id="reviewImageInput"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleReviewImagesChange}
                  className="hidden"
                />
                <p className="text-[11.5px] text-[#757575] mt-1.5">
                  Unggah hingga 4 foto asli bunga atau tanaman di halamanmu
                  (maks. 2MB/foto).
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#efefef] flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => closeReviewModal()}
                className={btnOutline}
              >
                Nanti Saja
              </button>
              <button
                type="submit"
                disabled={submittingReview}
                className={btnPrimary}
              >
                {submittingReview ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  "Kirim Ulasan"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PENGAJUAN PENGEMBALIAN / SENGKETA PESANAN */}
      {disputeModalOrder && (
        <div
          onClick={() => closeDisputeModal()}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitDispute}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[4px] max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-lg"
          >
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-[15px] tabular-nums">
                  Ajukan Pengembalian INV-KK-
                  {String(disputeModalOrder.id).padStart(4, "0")}
                </h3>
                <p className="text-[12px] text-white/80">
                  Pengajuan akan ditinjau langsung oleh Admin KebunKita
                </p>
              </div>
              <button
                type="button"
                disabled={submittingDispute}
                onClick={() => closeDisputeModal()}
                aria-label="Tutup"
                className="w-7 h-7 rounded-[4px] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[13px]">
              <div>
                <label className="block text-[#444] font-medium mb-1.5">
                  <span className="text-red-500 mr-1">*</span>Pilih Alasan
                  Pengembalian
                </label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className={`${inputBase} bg-white`}
                >
                  <option value="Tanaman layu, patah, atau mati saat diterima">
                    Tanaman layu, patah, atau mati saat diterima
                  </option>
                  <option value="Ukuran tanaman atau jumlah polybag/pot tidak sesuai">
                    Ukuran tanaman atau jumlah polybag/pot tidak sesuai
                  </option>
                  <option value="Jenis bunga / varietas yang dikirim salah">
                    Jenis bunga / varietas yang dikirim salah
                  </option>
                  <option value="Pot pecah atau media tanam tumpah parah akibat packing">
                    Pot pecah atau media tanam tumpah parah akibat packing
                  </option>
                  <option value="Pesanan belum sampai melewati batas waktu">
                    Pesanan belum sampai melewati batas waktu
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[#444] font-medium mb-1.5">
                  <span className="text-red-500 mr-1">*</span>Jelaskan Kronologi
                  Masalah
                </label>
                <textarea
                  value={disputeDescription}
                  onChange={(e) => setDisputeDescription(e.target.value)}
                  placeholder="Tuliskan detail kondisi tanaman/bunga saat paket dibuka agar Admin mudah mengambil keputusan..."
                  rows="3"
                  required
                  className={inputBase}
                />
              </div>

              <div>
                <label className="block text-[#444] font-medium mb-1.5">
                  Foto Bukti Kondisi Tanaman (Sangat Disarankan)
                </label>
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="disputeEvidenceInput"
                    className={`${dropZone} w-32 h-24 shrink-0`}
                  >
                    {disputePreview ? (
                      <img
                        src={disputePreview}
                        alt="Bukti"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-2 flex flex-col items-center gap-1">
                        <ImagePlus className="w-5 h-5" strokeWidth={1.6} />
                        <span className="text-[11px] font-medium">
                          Pilih Foto
                        </span>
                      </div>
                    )}
                  </label>
                  <input
                    ref={disputeInputRef}
                    id="disputeEvidenceInput"
                    type="file"
                    accept="image/*"
                    onChange={handleEvidenceChange}
                    className="hidden"
                  />
                  <p className="text-[12px] text-[#757575] leading-relaxed">
                    Unggah foto kondisi batang, daun, atau bunga saat paket
                    dibuka sebagai bukti untuk Admin.
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#efefef] flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingDispute}
                onClick={() => closeDisputeModal()}
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingDispute}
                className="px-4 h-9 bg-red-600 hover:bg-red-700 disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {submittingDispute ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  "Kirim Pengajuan Pengembalian"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      <MobileBottomNav />
    </div>
  );
}
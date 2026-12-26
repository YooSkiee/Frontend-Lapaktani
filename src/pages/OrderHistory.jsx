import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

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
  const toastTimer = useRef(null);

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

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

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

  const fetchOrdersAndDisputes = async () => {
    try {
      const [orderRes, disputeRes, reviewRes] = await Promise.all([
        fetch("https://lapaktani-backend.wasmer.app/api/orders", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch("https://lapaktani-backend.wasmer.app/api/my-disputes", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch("https://lapaktani-backend.wasmer.app/api/my-reviews", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }).catch(() => null),
      ]);

      const orderResult = await orderRes.json();
      const disputeResult = await disputeRes.json();

      if (orderResult.success && Array.isArray(orderResult.data)) {
        setOrders(orderResult.data);
      } else {
        setOrders([]);
      }

      if (disputeResult.success && Array.isArray(disputeResult.data)) {
        setDisputes(disputeResult.data);
      }

      if (reviewRes && reviewRes.ok) {
        const reviewResult = await reviewRes.json();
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
    fetchOrdersAndDisputes();
  }, [token]);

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
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/orders/${order.id}/pay`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const data = await res.json();

      if (res.ok && data.success && data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: async function () {
            try {
              await fetch(
                `https://lapaktani-backend.wasmer.app/api/orders/${order.id}/status`,
                {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                  },
                  body: JSON.stringify({ status: "dibayar" }),
                }
              );
            } catch (e) {}
            setPayingOrderId(null);
            showToast(
              "Pembayaran berhasil! Pesananmu segera dikemas penjual.",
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
            showToast("Transaksi pembayaran gagal!", "error");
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
    } catch (err) {
      setPayingOrderId(null);
      showToast("Terjadi kesalahan jaringan saat membuka pembayaran.", "error");
    }
  };

  const openReceiptModal = (order) => {
    setReceiptModalOrder(order);
    setReceiptProofFile(null);
    setReceiptProofPreview(null);
    setReceiptNote("");
  };

  const handleReceiptProofChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      showToast("Ukuran foto bukti maksimal 3MB!", "error");
      return;
    }

    setReceiptProofFile(file);
    setReceiptProofPreview(URL.createObjectURL(file));
  };

  const handleSubmitConfirmReceipt = async (e) => {
    e.preventDefault();
    if (!receiptModalOrder) return;

    if (!receiptProofFile) {
      showToast(
        "Unggah foto bukti tanaman sudah sampai terlebih dahulu!",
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
        `https://lapaktani-backend.wasmer.app/api/orders/${receiptModalOrder.id}/status`,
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
          "Pesanan dikonfirmasi selesai! Status di penjual otomatis diperbarui.",
          "success"
        );
        setReceiptModalOrder(null);
        fetchOrdersAndDisputes();
      } else {
        const firstError = data.errors
          ? Object.values(data.errors)[0][0]
          : null;
        showToast(
          firstError || data.message || "Gagal mengonfirmasi pesanan",
          "error"
        );
      }
    } catch (err) {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setSubmittingReceipt(false);
    }
  };

  const openReviewModal = (orderId, product) => {
    setSelectReviewOrder(null);
    setReviewModal({ orderId, product });
    setReviewRating(5);
    setReviewComment("");
    setReviewImages([]);
    setReviewPreviews([]);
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
      return;
    }

    const validFiles = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`Ukuran "${file.name}" melebihi 2MB!`, "error");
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
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/reviews",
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
        showToast(result.message || "Ulasan berhasil dikirim!", "success");
        setReviewedKeys((prev) => [
          ...prev,
          `${reviewModal.orderId}-${reviewModal.product.id}`,
        ]);
        setReviewModal(null);
      } else {
        const firstError = result.errors
          ? Object.values(result.errors)[0][0]
          : null;
        showToast(
          firstError || result.message || "Gagal mengirim ulasan.",
          "error"
        );
      }
    } catch (err) {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const openDisputeModal = (order) => {
    setDisputeModalOrder(order);
    setDisputeReason("Tanaman layu, patah, atau mati saat diterima");
    setDisputeDescription("");
    setDisputeEvidence(null);
    setDisputePreview(null);
  };

  const handleEvidenceChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setDisputeEvidence(file);
      setDisputePreview(URL.createObjectURL(file));
    }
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
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/disputes",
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
          result.message || "Pengajuan pengembalian berhasil dikirim ke Admin!",
          "success"
        );
        setDisputeModalOrder(null);
        fetchOrdersAndDisputes();
      } else {
        showToast(
          result.message || "Gagal mengirim pengajuan pengembalian.",
          "error"
        );
      }
    } catch (err) {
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
    switch (status) {
      case "pending":
        return isExpired
          ? {
              label: "KADALUARSA",
              style: "text-red-700 bg-red-50 border-red-200",
            }
          : {
              label: "BELUM BAYAR",
              style: "text-amber-700 bg-amber-50 border-amber-200",
            };
      case "dibayar":
        return {
          label: "SEDANG DIKEMAS",
          style: "text-blue-700 bg-blue-50 border-blue-200",
        };
      case "dikirim":
        return {
          label: "SEDANG DIKIRIM",
          style: "text-purple-700 bg-purple-50 border-purple-200",
        };
      case "selesai":
        return {
          label: "SELESAI",
          style: "text-[#2e7d4f] bg-[#e6f2ea] border-[#cde5d6]",
        };
      default:
        return {
          label: (status || "PROSES").toUpperCase(),
          style: "text-[#555] bg-[#f5f5f5] border-[#e0e0e0]",
        };
    }
  };

  const getDisputeStatusInfo = (status) => {
    if (status === "open") {
      return {
        label: "Pengajuan Pengembalian Sedang Ditinjau Admin KebunKita",
        style: "bg-amber-50 border-amber-200 text-amber-800",
      };
    }
    if (status === "resolved_refund") {
      return {
        label: "Putusan Admin: Dana Dikembalikan (Refund) ke Pembeli",
        style: "bg-blue-50 border-blue-200 text-blue-800",
      };
    }
    return {
      label: "Putusan Admin: Dana Diteruskan ke Penjual (Nursery)",
      style: "bg-[#e6f2ea] border-[#cde5d6] text-[#2e7d4f]",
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

  const topLink = "hover:opacity-75 transition-opacity";
  const card = "bg-white rounded-[3px] border border-[#ececec]";
  const btnPrimary =
    "px-4 py-2 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13px] rounded-[3px] transition-colors";
  const btnPayNow =
    "px-4 py-2 bg-[#c2336f] hover:bg-[#a82a5e] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-medium rounded-[3px] transition-colors";
  const btnOutline =
    "px-4 py-2 bg-white border border-[#d0d0d0] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] rounded-[3px] transition-colors";
  const btnDangerOutline =
    "px-3.5 py-2 bg-white border border-[#e5b4b4] hover:bg-red-50 text-red-600 text-[13px] rounded-[3px] transition-colors";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d0d0d0] focus:border-[#2e7d4f] rounded-[3px] text-[13px] text-[#222] focus:outline-none";
  const dropZone =
    "border-2 border-dashed border-[#d0d0d0] hover:border-[#2e7d4f] bg-[#fafafa] rounded-[3px] flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-colors";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-20 md:pb-0">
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
        <div className="hidden md:block">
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
              <Link to="/profile" className={topLink}>
                {user?.name || "Akun"}
              </Link>
              <button onClick={handleLogout} className={topLink}>
                Keluar
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2.5 md:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <Link
              to="/"
              className="md:hidden w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-base shrink-0"
              title="Kembali"
            >
              ←
            </Link>
            <Link
              to="/"
              className="hidden md:inline-block text-[28px] font-bold tracking-tight leading-none text-white shrink-0"
            >
              KebunKita
            </Link>
            <span className="hidden md:inline-block h-6 w-px bg-white/30"></span>
            <span className="text-[16px] md:text-[18px] text-white md:text-white/90 truncate">
              Pesanan Saya
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>
            <Link to="/cart" className="p-1.5" title="Keranjang Belanja">
              <svg
                className="w-7 h-7"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                ></path>
              </svg>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1000px] mx-auto px-3 md:px-4 pt-3 md:pt-5">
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
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 px-4 md:px-6 py-3 text-[13px] transition-colors border-b-2 whitespace-nowrap ${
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
                  <div className="h-4 bg-[#e9e9e9] rounded w-1/4"></div>
                  <div className="h-4 bg-[#e9e9e9] rounded w-1/5"></div>
                </div>
                <div className="h-14 bg-[#e9e9e9] rounded w-full"></div>
                <div className="flex justify-end gap-2 pt-2">
                  <div className="h-9 bg-[#e9e9e9] rounded w-24"></div>
                  <div className="h-9 bg-[#e9e9e9] rounded w-32"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className={`${card} py-16 px-4 text-center`}>
            <h3 className="text-[16px] font-semibold text-[#222] mb-1">
              Belum ada pesanan
            </h3>
            <p className="text-[#777] text-[13px] mb-5 max-w-sm mx-auto">
              {activeTab === "semua"
                ? "Kamu belum pernah berbelanja. Yuk percantik halamanmu dengan koleksi bunga dan tanaman hias pertamamu!"
                : "Tidak ada pesanan dengan status ini."}
            </p>
            <Link to="/" className={`${btnPrimary} inline-block`}>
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
              const existingDispute = disputes.find(
                (d) => d.order_id == order.id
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
                ? `${SUPABASE_PUBLIC_BASE}/${proofInfo.rawPhoto.replace(/^\/+/, "")}`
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
                  <div className="px-4 md:px-5 py-3 border-b border-[#efefef] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-[13px] min-w-0 flex-wrap">
                      {sellerUserId ? (
                        <Link
                          to={`/shop/${sellerUserId}`}
                          className="bg-[#2e7d4f] hover:bg-[#256640] text-white text-[11px] font-medium px-2.5 leading-5 rounded-[2px] shrink-0 transition-colors truncate max-w-[180px]"
                          title={`Kunjungi toko ${shopName}`}
                        >
                          {shopName}
                        </Link>
                      ) : (
                        <span className="bg-[#2e7d4f] text-white text-[11px] font-medium px-2.5 leading-5 rounded-[2px] shrink-0 truncate max-w-[180px]">
                          {shopName}
                        </span>
                      )}

                      <span className="font-semibold text-[#222]">
                        INV-KK-{String(order.id).padStart(4, "0")}
                      </span>

                      {sellerUserId &&
                        Number(sellerUserId) !== Number(user?.id) && (
                          <Link
                            to={`/chat/${sellerUserId}`}
                            className="px-2.5 leading-6 bg-[#e6f2ea] hover:bg-[#d7ebde] border border-[#cde5d6] text-[#2e7d4f] text-[12px] rounded-[2px] transition-colors"
                          >
                            Chat Penjual
                          </Link>
                        )}

                      <span className="hidden sm:inline text-[#e0e0e0]">|</span>
                      <span className="hidden sm:inline text-[12px] text-[#888]">
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              }
                            )
                          : "-"}
                      </span>
                    </div>

                    <span
                      className={`text-[11px] font-medium px-2.5 leading-5 rounded-[2px] border tracking-wide shrink-0 ${statusInfo.style}`}
                    >
                      {statusInfo.label}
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
                                <div className="w-16 h-16 rounded-[3px] bg-[#f0f0ee] border border-[#ececec] overflow-hidden shrink-0">
                                  {productObj?.image ? (
                                    <img
                                      src={resolveStorageUrl(productObj.image)}
                                      alt={productObj?.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[10px] text-[#999]">
                                      No foto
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
                                    className="text-[14px] text-[#222] hover:text-[#2e7d4f] truncate block"
                                  >
                                    {productObj?.name ||
                                      "Tanaman & Bunga Taman"}
                                  </Link>
                                  {itemShopName && (
                                    <div className="text-[11.5px] text-[#2e7d4f] mt-0.5 truncate">
                                      Toko: {itemShopName}
                                    </div>
                                  )}
                                  <div className="text-[12px] text-[#888] mt-0.5">
                                    {item.quantity} x Rp{" "}
                                    {Number(item.price || 0).toLocaleString(
                                      "id-ID"
                                    )}
                                  </div>

                                  {order.status === "selesai" && isReviewed && (
                                    <span className="mt-1 inline-block text-[11px] text-[#2e7d4f] bg-[#e6f2ea] border border-[#cde5d6] px-2 leading-5 rounded-[2px]">
                                      Sudah Diulas
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="text-[14px] font-medium text-[#222] shrink-0">
                                Rp{" "}
                                {Number(
                                  (item.price || 0) * (item.quantity || 1)
                                ).toLocaleString("id-ID")}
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
                        <span className="text-[12px] text-[#999]">
                          Klik Lihat Nota untuk detail item
                        </span>
                      </div>
                    )}

                    {/* METODE PEMBAYARAN & BATAS WAKTU 1 HARI */}
                    <div className="pt-2.5 border-t border-dashed border-[#efefef] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#777]">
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
                          className={`text-[12px] flex items-center gap-1.5 ${
                            deadlineInfo.isExpired
                              ? "text-red-600 font-medium"
                              : "text-amber-700"
                          }`}
                        >
                          <span>Batas bayar 1 hari:</span>
                          <span className="font-semibold">
                            {deadlineInfo.isExpired
                              ? `Berakhir (${deadlineInfo.deadlineLabel})`
                              : `${deadlineInfo.deadlineLabel} (${deadlineInfo.countdownText})`}
                          </span>
                        </div>
                      )}

                      {!isOnlinePending && (
                        <span className="sm:hidden text-[11px] text-[#999]">
                          {order.created_at
                            ? new Date(order.created_at).toLocaleDateString(
                                "id-ID",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )
                            : ""}
                        </span>
                      )}
                    </div>

                    {/* BUKTI PENERIMAAN */}
                    {proofInfo.photoUrl && (
                      <div className="bg-[#f1f8f3] border border-[#cde5d6] rounded-[3px] p-3 flex items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-[12px] font-medium text-[#1f5c39]">
                            Bukti Tanaman Diterima Pembeli
                          </div>
                          {proofInfo.note && (
                            <p className="text-[12px] text-[#555] italic truncate">
                              "{proofInfo.note}"
                            </p>
                          )}
                          {proofInfo.receivedAt && (
                            <div className="text-[11px] text-[#888]">
                              Dikonfirmasi pada{" "}
                              {new Date(proofInfo.receivedAt).toLocaleString(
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
                            className="w-14 h-14 rounded-[3px] object-cover border border-[#cde5d6] hover:opacity-90 bg-white"
                          />
                        </a>
                      </div>
                    )}

                    {/* STATUS PENGAJUAN PENGEMBALIAN / SENGKETA */}
                    {existingDispute && disputeBadge && (
                      <div
                        className={`p-3 rounded-[3px] border text-[12px] space-y-1 ${disputeBadge.style}`}
                      >
                        <div className="font-semibold">
                          {disputeBadge.label}
                        </div>
                        <div>
                          Alasan pengajuan:{" "}
                          <strong>{existingDispute.reason}</strong>
                        </div>
                        {existingDispute.admin_note && (
                          <div className="pt-1 border-t border-current/15 italic">
                            Catatan Admin: "{existingDispute.admin_note}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* FOOTER KARTU & AKSI */}
                  <div className="bg-[#fafafa] px-4 md:px-5 py-3.5 border-t border-[#efefef] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-[12px] text-[#777]">
                      {order.status === "pending" &&
                        (deadlineInfo.isExpired ? (
                          <span className="text-red-600">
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
                          : "Pesanan selesai. Klik Nilai untuk memberikan ulasan produk.")}
                    </div>

                    <div className="flex flex-col items-end gap-2.5 shrink-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[12px] text-[#666]">
                          Total Pesanan:
                        </span>
                        <span className="text-[16px] md:text-[18px] font-semibold text-[#c2336f]">
                          Rp{" "}
                          {Number(order.total_price || 0).toLocaleString(
                            "id-ID"
                          )}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {order.status !== "pending" && !existingDispute && (
                          <button
                            type="button"
                            onClick={() => openDisputeModal(order)}
                            className={btnDangerOutline}
                          >
                            Ajukan Pengembalian
                          </button>
                        )}

                        <Link
                          to={`/invoice/${order.id}`}
                          className={btnOutline}
                        >
                          Lihat Nota
                        </Link>

                        {isOnlinePending && (
                          <button
                            type="button"
                            disabled={
                              payingOrderId === order.id ||
                              deadlineInfo.isExpired
                            }
                            onClick={() => handlePayNow(order)}
                            className={btnPayNow}
                          >
                            {deadlineInfo.isExpired
                              ? "Waktu Habis"
                              : payingOrderId === order.id
                              ? "Membuka Pembayaran..."
                              : "Bayar Sekarang"}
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
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-[13px] rounded-[3px] transition-colors"
                          >
                            Nilai Produk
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
      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>

      {/* MODAL KONFIRMASI PESANAN DITERIMA */}
      {receiptModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitConfirmReceipt}
            className="bg-white rounded-[3px] max-w-md w-full max-h-[90vh] overflow-y-auto shadow-xl"
          >
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[15px]">
                  Konfirmasi Tanaman Diterima
                </h3>
                <p className="text-[12px] text-white/80">
                  INV-KK-{String(receiptModalOrder.id).padStart(4, "0")} •
                  Unggah foto bukti sampai
                </p>
              </div>
              <button
                type="button"
                disabled={submittingReceipt}
                onClick={() => setReceiptModalOrder(null)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-[13px]">
              <div className="bg-[#f1f8f3] border border-[#cde5d6] rounded-[3px] p-3 text-[#1f5c39] leading-relaxed text-[12px]">
                Dengan mengonfirmasi selesai, status pesanan di akun penjual
                juga akan otomatis berubah menjadi <strong>Selesai</strong>.
              </div>

              <div>
                <label className="block text-[#444] mb-1.5">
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
                    <div className="text-center p-4 space-y-1">
                      <span className="text-[20px] text-[#999] block leading-none">
                        +
                      </span>
                      <span className="text-[13px] text-[#555] block">
                        Klik untuk Ambil / Pilih Foto Tanaman
                      </span>
                      <span className="text-[11px] text-[#999] block">
                        Format JPG, PNG, WEBP (Maks. 3 MB)
                      </span>
                    </div>
                  )}
                </label>
                <input
                  id="receiptProofInput"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleReceiptProofChange}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-[#444] mb-1.5">
                  Catatan Penerimaan (Opsional)
                </label>
                <input
                  type="text"
                  value={receiptNote}
                  onChange={(e) => setReceiptNote(e.target.value)}
                  placeholder="Contoh: Tanaman sampai dalam kondisi segar, akar & daun aman..."
                  className={inputBase}
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#efefef] flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingReceipt}
                onClick={() => setReceiptModalOrder(null)}
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingReceipt || !receiptProofFile}
                className={btnPrimary}
              >
                {submittingReceipt ? "Menyimpan..." : "Konfirmasi Selesai"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PILIH PRODUK YANG INGIN DIULAS */}
      {selectReviewOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[3px] max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[15px]">
                  Pilih Tanaman untuk Dinilai
                </h3>
                <p className="text-[12px] text-white/80">
                  INV-KK-{String(selectReviewOrder.id).padStart(4, "0")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectReviewOrder(null)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs"
              >
                ✕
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
                          className="w-12 h-12 rounded-[3px] object-cover border border-[#ececec] shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-[#f0f0ee] rounded-[3px] flex items-center justify-center text-[10px] text-[#999] shrink-0">
                          No foto
                        </div>
                      )}
                      <span className="text-[13px] text-[#222] truncate">
                        {prod.name}
                      </span>
                    </div>

                    {isDone ? (
                      <span className="text-[11px] text-[#2e7d4f] bg-[#e6f2ea] border border-[#cde5d6] px-2.5 leading-6 rounded-[2px] shrink-0">
                        Sudah Diulas
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          openReviewModal(selectReviewOrder.id, prod)
                        }
                        className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-[12px] rounded-[3px] shrink-0"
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white rounded-[3px] max-w-md w-full max-h-[90vh] overflow-y-auto shadow-xl"
          >
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[15px]">Nilai Tanaman</h3>
                <p className="text-[12px] text-white/80">
                  Bagikan pengalamanmu untuk membantu pembeli lain
                </p>
              </div>
              <button
                type="button"
                onClick={() => !submittingReview && setReviewModal(null)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-[13px]">
              <div className="flex items-center gap-3 bg-[#fafafa] p-3 rounded-[3px] border border-[#ececec]">
                {reviewModal.product.image ? (
                  <img
                    src={resolveStorageUrl(reviewModal.product.image)}
                    alt={reviewModal.product.name}
                    className="w-12 h-12 rounded-[3px] object-cover border border-[#ececec] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 bg-[#f0f0ee] rounded-[3px] flex items-center justify-center text-[10px] text-[#999] shrink-0">
                    No foto
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-medium text-[14px] text-[#222] truncate">
                    {reviewModal.product.name}
                  </div>
                  <div className="text-[11px] text-[#888]">
                    INV-KK-{String(reviewModal.orderId).padStart(4, "0")}
                  </div>
                </div>
              </div>

              <div className="text-center py-2 space-y-1">
                <div className="text-[13px] text-[#555]">
                  Kesehatan & Kesegaran Tanaman
                </div>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className={`text-3xl transition-transform hover:scale-110 focus:outline-none ${
                        star <= reviewRating
                          ? "text-amber-400"
                          : "text-[#e0e0e0]"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <div className="text-amber-600 text-[12px] font-medium">
                  {ratingLabels[reviewRating]}
                </div>
              </div>

              <div>
                <label className="block text-[#444] mb-1.5">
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
                  <label className="block text-[#444]">
                    Tambah Foto Tanaman (Opsional)
                  </label>
                  <span className="text-[11.5px] text-[#888]">
                    {reviewPreviews.length}/4 foto
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  {reviewPreviews.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-square rounded-[3px] border border-[#ececec] overflow-hidden bg-[#fafafa] group"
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
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-red-600 text-white text-[11px] flex items-center justify-center transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  {reviewPreviews.length < 4 && (
                    <label
                      htmlFor="reviewImageInput"
                      className={`${dropZone} aspect-square`}
                    >
                      <div className="text-center p-1.5">
                        <span className="text-[18px] text-[#999] block leading-none">
                          +
                        </span>
                        <span className="text-[10.5px] text-[#666] mt-1 block leading-tight">
                          Pilih Foto
                        </span>
                      </div>
                    </label>
                  )}
                </div>

                <input
                  id="reviewImageInput"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleReviewImagesChange}
                  className="hidden"
                />
                <p className="text-[11.5px] text-[#888] mt-1.5">
                  Unggah hingga 4 foto asli bunga atau tanaman di halamanmu
                  (maks. 2MB/foto).
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#efefef] flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => setReviewModal(null)}
                className={btnOutline}
              >
                Nanti Saja
              </button>
              <button
                type="submit"
                disabled={submittingReview}
                className={btnPrimary}
              >
                {submittingReview ? "Mengirim..." : "Kirim Ulasan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PENGAJUAN PENGEMBALIAN / SENGKETA PESANAN */}
      {disputeModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitDispute}
            className="bg-white rounded-[3px] max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl"
          >
            <div className="px-5 py-4 bg-[#2e7d4f] text-white flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[15px]">
                  Ajukan Pengembalian INV-KK-
                  {String(disputeModalOrder.id).padStart(4, "0")}
                </h3>
                <p className="text-[12px] text-white/80">
                  Pengajuan akan ditinjau langsung oleh Admin KebunKita
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDisputeModalOrder(null)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-[13px]">
              <div>
                <label className="block text-[#444] mb-1.5">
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
                <label className="block text-[#444] mb-1.5">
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
                ></textarea>
              </div>

              <div>
                <label className="block text-[#444] mb-1.5">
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
                      <div className="text-center p-2">
                        <span className="text-[18px] text-[#999] block leading-none">
                          +
                        </span>
                        <span className="text-[11px] text-[#666] mt-1 block">
                          Pilih Foto
                        </span>
                      </div>
                    )}
                  </label>
                  <input
                    id="disputeEvidenceInput"
                    type="file"
                    accept="image/*"
                    onChange={handleEvidenceChange}
                    className="hidden"
                  />
                  <p className="text-[12px] text-[#888]">
                    Unggah foto kondisi batang, daun, atau bunga saat paket
                    dibuka sebagai bukti untuk Admin.
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#efefef] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeModalOrder(null)}
                className={btnOutline}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingDispute}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:bg-[#cfcfcf] text-white text-[13px] rounded-[3px] transition-colors"
              >
                {submittingDispute
                  ? "Mengirim Pengajuan..."
                  : "Kirim Pengajuan Pengembalian"}
              </button>
            </div>
          </form>
        </div>
      )}

      <MobileBottomNav />
    </div>
  );
}
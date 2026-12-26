import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const ACTIVE_COURIER_HOST =
  "https://bell-worldwide-referral-informational.trycloudflare.com";

export default function IncomingOrders() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNotification, setShowNotification] = useState(false);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [assignModalOrder, setAssignModalOrder] = useState(null);
  const [selectedCourierId, setSelectedCourierId] = useState("");
  const [assigningCourier, setAssigningCourier] = useState(false);

  // Track URL foto kurir yang gagal muat agar fallback ke inisial tanpa loop request
  const [failedCourierAvatars, setFailedCourierAvatars] = useState({});

  // Modal pratinjau foto bukti pengantaran kurir
  const [proofModal, setProofModal] = useState(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() =>
    JSON.parse(localStorage.getItem("user"))
  );
  const [shopInfo, setShopInfo] = useState(null);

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

  const showToast = (message, type) => {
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

    return `https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${clean.replace(
      /^storage\//i,
      ""
    )}`;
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
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/couriers${query}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const data = await res.json();

      // Abaikan response lama jika ada request lebih baru
      if (reqId !== courierReqSeq.current) return;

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
            (c, idx) =>
              getCourierKey(c, idx) === selectedCourierIdRef.current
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
        const activeUserId = currentUserRef.current?.id;
        const processedOrders = result.data
          .map((order) => {
            const myItems = order.items.filter(
              (item) =>
                activeUserId != null &&
                String(item.product?.farmer_id) === String(activeUserId)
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

        ordersRef.current = processedOrders;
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
          const prevUserId = currentUserRef.current?.id;
          currentUserRef.current = u;
          setCurrentUser(u);
          localStorage.setItem("user", JSON.stringify(u));
          if (prevUserId == null && u?.id != null) {
            fetchOrders(true);
          }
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

      fetchCouriers();
    }

    fetchOrders();

    const interval = setInterval(() => {
      fetchOrders(true);
      if (assignModalOrderRef.current) {
        fetchCouriers(false, assignModalOrderRef.current.id);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [token]);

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
        `https://lapaktani-backend.wasmer.app/api/orders/${assignModalOrder.id}/assign-courier`,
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

      const data = await response.json();
      if (response.ok && data.success) {
        showToast(
          data.message || "Pesanan berhasil diteruskan ke aplikasi Kurir!",
          "success"
        );
        closeAssignCourierModal();
        await fetchOrders(true);
        await fetchCouriers(false);
      } else {
        showToast(data.message || "Gagal menugaskan kurir.", "error");
        fetchCouriers(true, assignModalOrder.id);
      }
    } catch (err) {
      showToast("Terjadi kesalahan jaringan saat menghubungi kurir.", "error");
    } finally {
      setAssigningCourier(false);
    }
  };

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
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o))
        );
        showToast("Status pesanan berhasil diperbarui!", "success");
        await fetchOrders(true);
        await fetchCouriers(false);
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

  const topLink = "hover:opacity-75 transition-opacity";
  const sideLink =
    "block px-3 py-2 rounded-[3px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";
  const actionBtn =
    "w-full sm:w-auto px-4 py-2 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#b8d9c7] text-white text-[13px] font-medium rounded-[3px] transition-colors";
  const secondaryBtn =
    "w-full sm:w-auto px-3.5 py-2 border border-[#2e7d4f] text-[#2e7d4f] hover:bg-[#e6f2ea] disabled:opacity-50 text-[13px] font-medium rounded-[3px] transition-colors";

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

      {/* MODAL PRATINJAU FOTO BUKTI PENGANTARAN KURIR */}
      {proofModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setProofModal(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-[4px] border border-[#e5e5e5] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#efefef] flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-semibold text-[#222]">
                  Bukti Pengantaran Kurir — {proofModal.invoiceCode}
                </h3>
                {proofModal.courierName && (
                  <p className="text-[12px] text-[#666] mt-0.5">
                    Diantar oleh: {proofModal.courierName}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setProofModal(null)}
                className="text-[#888] hover:text-[#222] text-xl leading-none px-2 py-1"
              >
                ×
              </button>
            </div>

            <div className="p-4 bg-[#fafafa] flex items-center justify-center">
              <img
                src={proofModal.photoUrl}
                alt={`Bukti pengantaran ${proofModal.invoiceCode}`}
                className="max-h-[65vh] w-auto rounded-[3px] border border-[#e5e5e5] object-contain bg-white"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-[#efefef] space-y-2">
              {proofModal.note && (
                <div className="text-[12.5px] text-[#333] bg-[#f2f8f4] border border-[#cfe5d8] rounded-[3px] px-3 py-2">
                  <span className="font-medium text-[#1b4d30]">
                    Catatan Kurir:
                  </span>{" "}
                  "{proofModal.note}"
                </div>
              )}
              {proofModal.receivedAt && (
                <div className="text-[12px] text-[#777]">
                  Waktu diterima:{" "}
                  {new Date(proofModal.receivedAt).toLocaleString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-1">
                <a
                  href={proofModal.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 border border-[#2e7d4f] text-[#2e7d4f] hover:bg-[#e6f2ea] text-[12.5px] font-medium rounded-[3px]"
                >
                  Buka di Tab Baru
                </a>
                <button
                  type="button"
                  onClick={() => setProofModal(null)}
                  className="px-4 py-1.5 bg-[#2e7d4f] hover:bg-[#276b43] text-white text-[12.5px] font-medium rounded-[3px]"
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4px] border border-[#e5e5e5] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#efefef] flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-semibold text-[#222]">
                  Pilih Kurir KebunKita
                </h3>
                <p className="text-[12px] text-[#777] mt-0.5">
                  Invoice INV-KK-{String(assignModalOrder.id).padStart(4, "0")} •{" "}
                  {assignModalOrder.user?.name || "Pembeli"}
                </p>
              </div>
              <button
                type="button"
                onClick={closeAssignCourierModal}
                className="text-[#888] hover:text-[#222] text-lg leading-none px-2 py-1"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAssignCourier} className="p-5 space-y-4">
              <div className="bg-[#f7faf8] border border-[#dcebe2] rounded-[3px] p-3 text-[12px] space-y-1">
                <div className="font-medium text-[#1f5c39]">
                  Tujuan Pengantaran
                </div>
                <p className="text-[#444] leading-relaxed">
                  {assignModalOrder.user?.address || "Alamat pembeli"}
                </p>
                <div className="text-[#666] pt-0.5">
                  Metode:{" "}
                  <span className="font-medium text-[#222]">
                    {assignModalOrder.payment_method === "tunai"
                      ? `COD (Tagih Rp ${Number(
                          assignModalOrder.total_price
                        ).toLocaleString("id-ID")})`
                      : "Sudah Lunas (Non-Tunai)"}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#333] mb-2">
                  Mitra Kurir Tersedia ({availableCouriersCount} dari{" "}
                  {couriers.length})
                </label>

                {couriers.length === 0 ? (
                  <div className="p-4 border border-dashed border-[#d9d9d9] rounded-[3px] text-center text-[12.5px] text-[#777]">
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
                          className={`flex items-center justify-between gap-3 p-3 rounded-[3px] border transition-colors ${
                            !selectable
                              ? "border-[#ececec] bg-[#fafafa] opacity-60 cursor-not-allowed"
                              : isSelected
                              ? "border-[#2e7d4f] ring-1 ring-[#2e7d4f] bg-[#f2f8f4] cursor-pointer"
                              : "border-[#e5e5e5] hover:bg-[#fafafa] cursor-pointer"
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
                                  ? "bg-[#e6f2ea] border border-[#cde5d6]"
                                  : busy
                                  ? "bg-amber-600"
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
                                  <span className="px-1.5 py-0.5 text-[10.5px] font-medium rounded-[2px] border bg-amber-50 text-amber-800 border-amber-300">
                                    Sedang Bertugas
                                  </span>
                                ) : (
                                  <span
                                    className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded-[2px] border ${
                                      online
                                        ? "bg-[#e6f2ea] text-[#2e7d4f] border-[#bfe0cc]"
                                        : "bg-gray-100 text-gray-500 border-gray-200"
                                    }`}
                                  >
                                    {online ? "Online" : "Offline"}
                                  </span>
                                )}
                              </div>
                              <div className="text-[12px] text-[#666] truncate">
                                {c.phone || c.email}
                              </div>
                            </div>
                          </div>

                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              !selectable
                                ? "border-[#d4d4d4] bg-[#efefef]"
                                : isSelected
                                ? "border-[#2e7d4f] bg-white"
                                : "border-[#b5b5b5] bg-white"
                            }`}
                          >
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-[#2e7d4f]" />
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {couriers.length > 0 && availableCouriersCount === 0 && (
                  <p className="text-[12px] text-amber-700 mt-2">
                    Semua mitra kurir sedang bertugas atau Offline saat ini.
                    Tunggu kurir menyelesaikan pengantaran terlebih dahulu.
                  </p>
                )}

                {isSelectedCourierValid && selectedCourier && (
                  <p className="text-[12px] text-[#1f5c39] bg-[#f2f8f4] border border-[#cfe5d8] rounded-[3px] px-3 py-1.5 mt-2">
                    Kurir dipilih:{" "}
                    <span className="font-semibold">
                      {selectedCourier.name}
                    </span>
                    {selectedCourier.phone ? ` (${selectedCourier.phone})` : ""}
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-[#efefef] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeAssignCourierModal}
                  className="px-4 py-2 border border-[#d9d9d9] text-[#555] hover:bg-[#f5f5f5] text-[13px] rounded-[3px]"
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
                  className="px-4 py-2 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#b8d9c7] text-white text-[13px] font-medium rounded-[3px] transition-colors"
                >
                  {assigningCourier
                    ? "Mengirim ke Kurir..."
                    : "Tugaskan & Kirim Kurir"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                  Pantau pembayaran, tugaskan kurir KebunKita, serta cek bukti
                  penerimaan pembeli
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
                  const invoiceCode = `INV-KK-${String(order.id).padStart(
                    4,
                    "0"
                  )}`;
                  const proofInfo = getDeliveryProofInfo(order);
                  const assignedCourierAvatar = order.courier
                    ? getCourierAvatarUrl(order.courier)
                    : "";
                  const hasAssignedCourierAvatar =
                    Boolean(assignedCourierAvatar) &&
                    !failedCourierAvatars[assignedCourierAvatar];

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
                            {invoiceCode}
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
                                  src={resolveStorageUrl(item.product?.image)}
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
                          {order.courier && (
                            <div className="pt-1.5 mt-1.5 border-t border-[#e8e8e8] flex items-center justify-between gap-2 text-[#1f5c39]">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-6 h-6 rounded-full bg-[#e6f2ea] border border-[#cde5d6] text-[#2e7d4f] text-[10.5px] font-semibold flex items-center justify-center shrink-0 overflow-hidden">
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
                                <span className="shrink-0">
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
                                Keterangan Pembeli: "{order.dispute.description}"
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
                                href={resolveStorageUrl(
                                  order.dispute.evidence_image
                                )}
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
                              href={resolveStorageUrl(
                                order.dispute.evidence_image
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0"
                              title="Klik untuk memperbesar foto bukti komplain"
                            >
                              <img
                                src={resolveStorageUrl(
                                  order.dispute.evidence_image
                                )}
                                alt="Foto Bukti Komplain"
                                className="w-16 h-16 md:w-20 md:h-20 rounded-[3px] object-cover border border-[#dcdcdc] hover:opacity-90 bg-white"
                              />
                            </a>
                          )}
                        </div>
                      )}

                      {/* BUKTI FOTO PENGANTARAN / PENERIMAAN BARANG DARI KURIR */}
                      {proofInfo.photoUrl && (
                        <div className="mx-3.5 md:mx-5 mb-3.5 md:mb-4 bg-[#f2f8f4] border border-[#cfe5d8] rounded-[3px] p-3 md:p-3.5 flex items-center justify-between gap-3 md:gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="text-[13px] font-semibold text-[#1b4d30]">
                              Bukti Pengantaran & Penerimaan Barang (Kurir)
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
                              <div className="text-[12px] text-[#777]">
                                Diterima pada{" "}
                                {new Date(proofInfo.receivedAt).toLocaleString(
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
                            <button
                              type="button"
                              onClick={() =>
                                setProofModal({
                                  invoiceCode,
                                  photoUrl: proofInfo.photoUrl,
                                  note: proofInfo.note,
                                  receivedAt: proofInfo.receivedAt,
                                  courierName: order.courier?.name || "",
                                })
                              }
                              className="inline-block text-[12px] font-medium text-[#2e7d4f] hover:underline pt-0.5"
                            >
                              Lihat foto bukti pengantaran
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setProofModal({
                                invoiceCode,
                                photoUrl: proofInfo.photoUrl,
                                note: proofInfo.note,
                                receivedAt: proofInfo.receivedAt,
                                courierName: order.courier?.name || "",
                              })
                            }
                            className="shrink-0 focus:outline-none"
                            title="Klik untuk memperbesar foto bukti pengantaran"
                          >
                            <img
                              src={proofInfo.photoUrl}
                              alt="Bukti Pengantaran Kurir"
                              className="w-16 h-16 md:w-20 md:h-20 rounded-[3px] object-cover border border-[#cfe5d8] hover:opacity-90 bg-white"
                            />
                          </button>
                        </div>
                      )}

                      <div className="px-3.5 md:px-5 py-3 md:py-3.5 border-t border-[#efefef] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                        <div className="text-[12px] text-[#777]">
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

                        <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
                          <div className="flex sm:block items-baseline justify-between sm:text-right sm:mr-1">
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

                          {proofInfo.photoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setProofModal({
                                  invoiceCode,
                                  photoUrl: proofInfo.photoUrl,
                                  note: proofInfo.note,
                                  receivedAt: proofInfo.receivedAt,
                                  courierName: order.courier?.name || "",
                                })
                              }
                              className={secondaryBtn}
                            >
                              Bukti Pengantaran
                            </button>
                          )}

                          {order.status === "pending" &&
                            order.payment_method === "tunai" && (
                              <button
                                type="button"
                                onClick={() => openAssignCourierModal(order)}
                                className={actionBtn}
                              >
                                Pilih Kurir & Kirim
                              </button>
                            )}

                          {order.status === "pending" &&
                            order.payment_method !== "tunai" && (
                              <button
                                type="button"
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
                              type="button"
                              onClick={() => openAssignCourierModal(order)}
                              className={actionBtn}
                            >
                              Pilih Kurir & Kirim
                            </button>
                          )}

                          {order.status === "dikirim" && (
                            <>
                              <button
                                type="button"
                                onClick={() => openAssignCourierModal(order)}
                                className={secondaryBtn}
                              >
                                {order.courier ? "Ganti Kurir" : "Tugaskan Kurir"}
                              </button>
                              <button
                                type="button"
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

      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>

      <MobileBottomNav />
    </div>
  );
}
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const PAYMENT_LOGOS = {
  BRI: "https://upload.wikimedia.org/wikipedia/commons/6/68/BANK_BRI_logo.svg",
  BCA: "https://upload.wikimedia.org/wikipedia/commons/5/5c/Bank_Central_Asia.svg",
  Mandiri:
    "https://upload.wikimedia.org/wikipedia/commons/a/ad/Bank_Mandiri_logo_2016.svg",
  BSI: "https://upload.wikimedia.org/wikipedia/commons/a/a0/Bank_Syariah_Indonesia.svg",
  DANA: "https://upload.wikimedia.org/wikipedia/commons/7/72/Logo_dana_blue.svg",
  OVO: "https://upload.wikimedia.org/wikipedia/commons/e/eb/Logo_ovo_purple.svg",
  ShopeePay: "https://upload.wikimedia.org/wikipedia/commons/f/fe/Shopee.svg",
  QRIS: "https://upload.wikimedia.org/wikipedia/commons/a/a2/Logo_QRIS.svg",
};

function GoPayLogo({ size = "sm" }) {
  const isXs = size === "xs";
  return (
    <span className="inline-flex items-center gap-1 shrink-0 select-none">
      <svg
        className={isXs ? "w-3.5 h-3.5" : "w-4 h-4"}
        viewBox="0 0 24 24"
        fill="none"
      >
        <circle cx="12" cy="12" r="11" fill="#00AED6" />
        <path
          d="M7.5 10.5C7.5 9.67 8.17 9 9 9H15C15.83 9 16.5 9.67 16.5 10.5V14.5C16.5 15.33 15.83 16 15 16H9C8.17 16 7.5 15.33 7.5 14.5V10.5Z"
          fill="#FFFFFF"
        />
        <circle cx="13.8" cy="12.5" r="1.2" fill="#00AED6" />
      </svg>
      <span
        className={`font-extrabold tracking-tight text-[#00AED6] ${
          isXs ? "text-[12px]" : "text-[14px]"
        }`}
      >
        gopay
      </span>
    </span>
  );
}

function PaymentLogo({ provider, size = "sm" }) {
  const [imgError, setImgError] = useState(false);

  if (provider === "GoPay") {
    return <GoPayLogo size={size} />;
  }

  const logoUrl = PAYMENT_LOGOS[provider];
  const heightClass = size === "xs" ? "h-3.5 max-w-[56px]" : "h-4 max-w-[78px]";

  if (!logoUrl || imgError) {
    return (
      <span className="text-[12px] font-semibold text-[#333]">{provider}</span>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={provider}
      onError={() => setImgError(true)}
      className={`${heightClass} w-auto object-contain shrink-0`}
    />
  );
}

function getShippingZoneInfo(address = "") {
  const addr = address.toLowerCase();
  if (addr.includes("medan")) {
    return {
      zoneName: "Zona 1 • Dalam Kota Medan",
      options: [
        {
          code: "reguler",
          name: "Kurir Kebun Reguler",
          eta: "Estimasi 1–2 hari",
          cost: 10000,
        },
        {
          code: "instan",
          name: "Kurir Kebun Instan",
          eta: "Tiba hari ini",
          cost: 20000,
        },
      ],
    };
  }
  if (addr.includes("sumatera utara") || addr.includes("north sumatra")) {
    return {
      zoneName: "Zona 2 • Sumatera Utara",
      options: [
        {
          code: "reguler",
          name: "Reguler Antar Kota",
          eta: "Estimasi 2–3 hari",
          cost: 20000,
        },
        {
          code: "kargo",
          name: "Kargo Tanaman",
          eta: "Estimasi 2–4 hari",
          cost: 35000,
        },
      ],
    };
  }
  return {
    zoneName: "Zona 3 • Luar Provinsi Sumut",
    options: [
      {
        code: "reguler",
        name: "Reguler Nasional",
        eta: "Estimasi 3–6 hari",
        cost: 38000,
      },
      {
        code: "kargo",
        name: "Kargo Nasional",
        eta: "Estimasi 4–7 hari",
        cost: 55000,
      },
    ],
  };
}

export default function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const [shippingCourier, setShippingCourier] = useState("reguler");
  const [paymentMethod, setPaymentMethod] = useState("tunai");
  const [paymentProvider, setPaymentProvider] = useState("");

  // State promo otomatis (Pengguna Pertama 10%, Milestone 2%-5%, Win-Back >=30 hari 8%)
  const [promoInfo, setPromoInfo] = useState({
    promo_percent: 0,
    promo_discount: 0,
    promo_label: null,
    completed_orders: 0,
    next_order_number: 1,
  });

  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetch("https://lapaktani-backend.wasmer.app/api/cart", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => res.json())
        .then((result) => {
          if (result.success) {
            const items = result.data || [];
            setCartItems(items);

            const firstShop = items[0]?.product?.shop;
            if (
              firstShop &&
              firstShop.accept_cod === false &&
              firstShop.accept_transfer !== false
            ) {
              setPaymentMethod("ewallet");
              setPaymentProvider("QRIS");
            }
          }
        })
        .catch((err) => console.error("Gagal memuat keranjang:", err))
        .finally(() => setLoading(false));
    }, 400);

    return () => clearTimeout(timer);
  }, [token]);

  const subtotalPrice = cartItems.reduce((total, item) => {
    return total + item.product.price * item.quantity;
  }, 0);

  // Ambil estimasi promo pembeli setiap kali subtotal berubah
  useEffect(() => {
    if (!token || subtotalPrice <= 0) {
      setPromoInfo((prev) => ({
        ...prev,
        promo_percent: 0,
        promo_discount: 0,
        promo_label: null,
      }));
      return;
    }

    const timer = setTimeout(() => {
      fetch(
        `https://lapaktani-backend.wasmer.app/api/checkout/promo-preview?subtotal=${subtotalPrice}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      )
        .then((res) => res.json())
        .then((result) => {
          if (result.success && result.data) {
            setPromoInfo(result.data);
          }
        })
        .catch(() => {});
    }, 250);

    return () => clearTimeout(timer);
  }, [token, subtotalPrice]);

  const primaryShop = cartItems[0]?.product?.shop || null;
  const isCodAllowed = primaryShop ? primaryShop.accept_cod ?? true : true;
  const isTransferAllowed = primaryShop
    ? primaryShop.accept_transfer ?? true
    : true;

  const handleRemoveItem = async (id) => {
    try {
      const response = await fetch(
        `https://lapaktani-backend.wasmer.app/api/cart/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setCartItems(cartItems.filter((item) => item.id !== id));
        showToast("Produk dihapus dari keranjang", "success");
      }
    } catch (err) {
      showToast("Gagal menghapus item", "error");
    }
  };

  const handleUpdateQuantity = async (id, currentQty, change) => {
    const newQty = currentQty + change;
    if (newQty < 1) return;

    setCartItems(
      cartItems.map((item) =>
        item.id === id ? { ...item, quantity: newQty } : item
      )
    );

    try {
      const response = await fetch(
        `https://lapaktani-backend.wasmer.app/api/cart/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({ quantity: newQty }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setCartItems(
          cartItems.map((item) =>
            item.id === id ? { ...item, quantity: currentQty } : item
          )
        );
        showToast("Gagal mengubah jumlah di server.", "error");
      }
    } catch (err) {
      setCartItems(
        cartItems.map((item) =>
          item.id === id ? { ...item, quantity: currentQty } : item
        )
      );
      showToast("Koneksi terputus saat mengubah jumlah.", "error");
    }
  };

  const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const shippingZone = getShippingZoneInfo(user?.address || "");
  const activeShippingOption =
    shippingZone.options.find((opt) => opt.code === shippingCourier) ||
    shippingZone.options[0];

  const shippingCost = cartItems.length > 0 ? activeShippingOption.cost : 0;
  const shippingDiscount =
    subtotalPrice >= 150000 ? Math.min(10000, shippingCost) : 0;
  const promoDiscount =
    cartItems.length > 0 ? Number(promoInfo.promo_discount || 0) : 0;
  const netShippingCost = shippingCost - shippingDiscount;
  const serviceFee = cartItems.length > 0 ? 1000 : 0;
  const grandTotal = Math.max(
    0,
    subtotalPrice - promoDiscount + netShippingCost + serviceFee
  );

  const handleSelectMethod = (methodId) => {
    setPaymentMethod(methodId);
    if (methodId === "tunai") {
      setPaymentProvider("");
    } else if (methodId === "ewallet") {
      setPaymentProvider("QRIS");
    } else {
      setPaymentProvider("");
    }
  };

  const handleCheckout = async () => {
    const currentUser = JSON.parse(localStorage.getItem("user"));

    if (!currentUser?.phone || !currentUser?.address) {
      showToast("Wajib lengkapi No HP dan Alamat di Profil dulu ya!", "error");
      setTimeout(() => navigate("/profile"), 2000);
      return;
    }

    setCheckoutLoading(true);
    try {
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/checkout",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({
            shipping_courier: activeShippingOption.code,
            payment_method: paymentMethod,
            payment_provider:
              paymentMethod === "tunai" ? "Cash" : paymentProvider,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        if (paymentMethod === "tunai" || !data.snap_token) {
          showToast(data.message || "Pesanan COD berhasil dibuat!", "success");
          setCartItems([]);
          setTimeout(() => navigate(`/invoice/${data.order_id}`), 1500);
        } else {
          window.snap.pay(data.snap_token, {
            onSuccess: async function () {
              try {
                await fetch(
                  `https://lapaktani-backend.wasmer.app/api/orders/${data.order_id}/status`,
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
              } catch (error) {}
              showToast("Pembayaran berhasil!", "success");
              setCartItems([]);
              setTimeout(() => navigate(`/invoice/${data.order_id}`), 1500);
            },
            onPending: function () {
              showToast("Selesaikan pembayaranmu ya.", "success");
              setCartItems([]);
              setTimeout(() => navigate(`/invoice/${data.order_id}`), 1500);
            },
            onError: function () {
              showToast("Transaksi gagal!", "error");
              setCheckoutLoading(false);
            },
            onClose: function () {
              showToast("Jendela ditutup sebelum dibayar.", "error");
              setCheckoutLoading(false);
            },
          });
        }
      } else {
        showToast("Gagal checkout: " + data.message, "error");
        setCheckoutLoading(false);
      }
    } catch (err) {
      showToast("Terjadi kesalahan jaringan.", "error");
      setCheckoutLoading(false);
    }
  };

  const isCheckoutDisabled =
    checkoutLoading ||
    cartItems.length === 0 ||
    (paymentMethod !== "tunai" && !paymentProvider);

  const topLink = "hover:opacity-75 transition-opacity";
  const card = "bg-white rounded-[3px] border border-[#ececec]";
  const chip = (active) =>
    `inline-flex items-center justify-center gap-2 h-10 px-4 text-[13px] rounded-[4px] border transition-all whitespace-nowrap ${
      active
        ? "border-[#2e7d4f] bg-[#e6f2ea]/80 text-[#2e7d4f] font-semibold ring-1 ring-[#2e7d4f]"
        : "border-[#e0e0e0] bg-white text-[#444] hover:border-[#2e7d4f]"
    }`;

  const logoChip = (active) =>
    `inline-flex items-center justify-center h-10 px-5 rounded-[4px] border transition-all ${
      active
        ? "border-[#2e7d4f] bg-[#e6f2ea]/80 ring-1 ring-[#2e7d4f]"
        : "border-[#e0e0e0] bg-white hover:border-[#2e7d4f]"
    }`;

  return (
    <div
      className={`min-h-screen bg-[#f5f5f5] text-[#222] ${
        cartItems.length > 0 ? "pb-40 md:pb-16" : "pb-24 md:pb-16"
      }`}
    >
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
        <div className="hidden md:flex max-w-[1200px] mx-auto px-4 h-8 justify-between items-center text-[12px]">
          <div className="flex items-center gap-4">
            <Link to="/" className={topLink}>
              Beranda
            </Link>
            {user?.role === "petani" && (
              <>
                <Link to="/incoming-orders" className={topLink}>
                  Pesanan Masuk
                </Link>
                <Link to="/analytics" className={topLink}>
                  Statistik Toko
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            <Link to="/my-orders" className={topLink}>
              Pesanan Saya
            </Link>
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

        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <Link
              to="/"
              className="md:hidden w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-lg shrink-0"
              title="Kembali"
            >
              ←
            </Link>
            <Link
              to="/"
              className="hidden md:inline-block text-[28px] font-bold tracking-tight leading-none shrink-0"
            >
              KebunKita
            </Link>
            <span className="hidden md:inline-block h-6 w-px bg-white/30"></span>
            <span className="text-[16px] md:text-[18px] md:text-white/90 truncate">
              Keranjang Saya {cartItems.length > 0 && `(${cartItems.length})`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>
            <Link
              to="/chat"
              className="md:hidden p-1.5 text-white hover:opacity-85 transition-opacity"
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
            <Link
              to="/"
              className="hidden md:inline-block text-[13px] border border-white/50 hover:bg-white/10 px-4 py-1.5 rounded-[3px] transition-colors"
            >
              Lanjut Belanja
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-3 md:px-4 pt-3 md:pt-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`${card} p-5 flex gap-4 animate-pulse`}>
                <div className="w-20 h-20 bg-[#e9e9e9] rounded-[3px]"></div>
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 bg-[#e9e9e9] rounded w-1/3"></div>
                  <div className="h-3 bg-[#e9e9e9] rounded w-1/4"></div>
                  <div className="h-8 bg-[#e9e9e9] rounded w-28"></div>
                </div>
              </div>
            ))}
          </div>
        ) : cartItems.length === 0 ? (
          <div className={`${card} py-16 md:py-20 px-4 text-center`}>
            <h3 className="text-[16px] md:text-[18px] font-semibold mb-1.5">
              Keranjang belanjamu masih kosong
            </h3>
            <p className="text-[#777] mb-6 text-[13px] max-w-md mx-auto">
              Temukan bunga dan tanaman hias pilihanmu langsung dari kebun
              penjualnya.
            </p>
            <Link
              to="/"
              className="inline-block bg-[#2e7d4f] hover:bg-[#276b43] text-white py-2 px-7 rounded-[3px] text-[13px] transition-colors"
            >
              Belanja Sekarang
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {/* ALAMAT PENGIRIMAN */}
            <div
              className={`${card} p-4 md:px-6 md:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-[#2e7d4f]">
                  <span>Alamat Pengiriman</span>
                  <span className="px-2 py-0.5 text-[11px] font-normal bg-[#e6f2ea] text-[#2e7d4f] rounded-[2px]">
                    {shippingZone.zoneName}
                  </span>
                </div>
                {user?.address ? (
                  <p className="text-[13px] text-[#333] mt-1 leading-relaxed">
                    <span className="font-medium">{user.name}</span> (
                    {user.phone || "-"}) — {user.address}
                  </p>
                ) : (
                  <p className="text-[13px] text-amber-700 mt-1">
                    Alamat pengiriman belum diatur. Lengkapi alamat di Profil
                    untuk menghitung ongkir otomatis.
                  </p>
                )}
              </div>
              <Link
                to="/profile"
                className="text-[12px] text-[#2e7d4f] hover:underline shrink-0 font-medium"
              >
                Ubah Alamat
              </Link>
            </div>

            {/* HEADER KOLOM (DESKTOP) */}
            <div
              className={`hidden md:grid md:grid-cols-12 ${card} px-6 py-3 text-[13px] text-[#777]`}
            >
              <div className="col-span-5">Produk</div>
              <div className="col-span-2 text-center">Harga Satuan</div>
              <div className="col-span-2 text-center">Kuantitas</div>
              <div className="col-span-2 text-right">Total Harga</div>
              <div className="col-span-1 text-center">Aksi</div>
            </div>

            {/* DAFTAR ITEM */}
            <div className={`${card} divide-y divide-[#f0f0f0]`}>
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 md:px-6 md:py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-4"
                >
                  <div className="md:col-span-5 flex items-start md:items-center gap-3">
                    <Link
                      to={`/product/${item.product.id}`}
                      className="w-20 h-20 bg-[#f0f0ee] rounded-[3px] overflow-hidden border border-[#ececec] shrink-0"
                    >
                      {item.product.image ? (
                        <img
                          src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${item.product.image}`}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[11px] text-[#aaa]">
                          Tanpa Foto
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link to={`/product/${item.product.id}`}>
                        <h3 className="text-[14px] hover:text-[#2e7d4f] transition-colors line-clamp-2 leading-snug">
                          {item.product.name}
                        </h3>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[12px] text-[#777]">
                        <span className="px-2 leading-5 bg-[#e6f2ea] text-[#2e7d4f] rounded-[2px]">
                          {item.product.category?.name || "Produk"}
                        </span>
                        {item.product.shop?.shop_name && (
                          <span className="truncate">
                            {item.product.shop.shop_name}
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] text-[#c2336f] mt-1 md:hidden">
                        Rp {Number(item.product.price).toLocaleString("id-ID")}
                        <span className="text-[12px] text-[#999]">
                          {" "}
                          /{item.product.unit || "pcs"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="md:hidden text-[12px] text-[#999] hover:text-red-600 px-1.5 py-1 shrink-0"
                    >
                      Hapus
                    </button>
                  </div>

                  <div className="hidden md:block md:col-span-2 text-center text-[13px]">
                    Rp {Number(item.product.price).toLocaleString("id-ID")}
                    <span className="text-[12px] text-[#999] block">
                      /{item.product.unit || "pcs"}
                    </span>
                  </div>

                  <div className="md:col-span-2 flex items-center justify-between md:justify-center pt-2 md:pt-0 border-t md:border-t-0 border-[#f0f0f0]">
                    <div className="md:hidden text-[12px] text-[#777]">
                      Subtotal:{" "}
                      <span className="text-[#c2336f]">
                        Rp{" "}
                        {(item.product.price * item.quantity).toLocaleString(
                          "id-ID"
                        )}
                      </span>
                    </div>
                    <div className="flex items-center border border-[#d9d9d9] rounded-[3px] overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateQuantity(item.id, item.quantity, -1)
                        }
                        disabled={item.quantity <= 1}
                        className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] disabled:opacity-40 disabled:cursor-not-allowed border-r border-[#d9d9d9]"
                      >
                        −
                      </button>
                      <span className="w-11 h-8 flex items-center justify-center text-[13px] bg-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateQuantity(item.id, item.quantity, 1)
                        }
                        className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] border-l border-[#d9d9d9]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="hidden md:flex md:col-span-2 items-center justify-end">
                    <span className="text-[15px] font-medium text-[#c2336f]">
                      Rp{" "}
                      {(item.product.price * item.quantity).toLocaleString(
                        "id-ID"
                      )}
                    </span>
                  </div>

                  <div className="hidden md:flex md:col-span-1 justify-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-[13px] text-[#777] hover:text-red-600 transition-colors px-2 py-1"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* OPSI PENGIRIMAN (ONGKIR ZONA) */}
            <div className={`${card} p-4 md:px-6 md:py-5`}>
              <div className="flex flex-col md:flex-row md:items-start gap-3 md:gap-4">
                <div className="md:w-44 shrink-0">
                  <span className="text-[14px] font-semibold block">
                    Opsi Pengiriman
                  </span>
                  <span className="text-[11px] text-[#888]">
                    Gratis ongkir Rp 10.000 min. belanja Rp 150.000
                  </span>
                </div>

                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {shippingZone.options.map((opt) => {
                    const isSelected = activeShippingOption.code === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setShippingCourier(opt.code)}
                        className={`p-3 rounded-[4px] border text-left transition-all flex items-center justify-between gap-3 ${
                          isSelected
                            ? "border-[#2e7d4f] bg-[#e6f2ea]/75 ring-1 ring-[#2e7d4f]"
                            : "border-[#e0e0e0] bg-white hover:border-[#2e7d4f]"
                        }`}
                      >
                        <div>
                          <div
                            className={`text-[13px] font-semibold ${
                              isSelected ? "text-[#2e7d4f]" : "text-[#222]"
                            }`}
                          >
                            {opt.name}
                          </div>
                          <div className="text-[11px] text-[#777] mt-0.5">
                            {opt.eta}
                          </div>
                        </div>
                        <div className="text-[13px] font-bold text-[#222] shrink-0">
                          Rp {opt.cost.toLocaleString("id-ID")}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* BANNER PROMO PEMBELI (JIKA MEMENUHI SYARAT) */}
            {promoDiscount > 0 && (
              <div className="bg-[#e6f2ea] border border-[#cde5d6] rounded-[3px] px-4 py-3 md:px-6 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg shrink-0">🎁</span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#1f5c39]">
                      {promoInfo.promo_label}
                    </div>
                    <div className="text-[11.5px] text-[#2e7d4f]">
                      Potongan otomatis diterapkan pada transaksi ke-
                      {promoInfo.next_order_number} kamu!
                    </div>
                  </div>
                </div>
                <span className="text-[13px] md:text-[14px] font-bold text-[#2e7d4f] shrink-0 whitespace-nowrap">
                  Hemat Rp {promoDiscount.toLocaleString("id-ID")}
                </span>
              </div>
            )}

            {/* METODE PEMBAYARAN, RINCIAN BIAYA & CHECKOUT */}
            <div className={`${card} overflow-hidden`}>
              <div className="p-4 md:px-6 md:py-5">
                <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                  <span className="text-[14px] font-semibold shrink-0 md:w-44">
                    Metode Pembayaran
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {[
                      {
                        id: "tunai",
                        label: "Tunai (COD)",
                        enabled: isCodAllowed,
                      },
                      {
                        id: "bank",
                        label: "Virtual Account Bank",
                        enabled: isTransferAllowed,
                      },
                      {
                        id: "ewallet",
                        label: "QRIS (Semua E-Wallet)",
                        enabled: isTransferAllowed,
                        icon: "QRIS",
                      },
                    ].map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        disabled={!method.enabled}
                        onClick={() => handleSelectMethod(method.id)}
                        className={
                          !method.enabled
                            ? "inline-flex items-center gap-2 h-10 px-4 text-[13px] rounded-[4px] border border-[#ececec] bg-[#f5f5f5] text-[#bbb] cursor-not-allowed line-through whitespace-nowrap"
                            : chip(paymentMethod === method.id)
                        }
                      >
                        {method.icon && (
                          <PaymentLogo provider={method.icon} size="xs" />
                        )}
                        <span>{method.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === "bank" && (
                  <div className="mt-4 pt-4 border-t border-[#efefef] flex flex-col md:flex-row md:items-center gap-2.5 md:gap-4">
                    <span className="text-[13px] text-[#777] md:w-44">
                      Pilih bank tujuan
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {["BRI", "BCA", "Mandiri", "BSI"].map((bank) => (
                        <button
                          key={bank}
                          type="button"
                          title={bank}
                          onClick={() => setPaymentProvider(bank)}
                          className={logoChip(paymentProvider === bank)}
                        >
                          <PaymentLogo provider={bank} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {paymentMethod === "ewallet" && (
                  <div className="mt-4 pt-4 border-t border-[#efefef] flex flex-col md:flex-row md:items-start gap-2.5 md:gap-4">
                    <span className="text-[13px] text-[#777] md:w-44 md:pt-1.5">
                      Pembayaran QRIS
                    </span>
                    <div className="flex-1 bg-[#e6f2ea]/55 border border-[#cde5d6] rounded-[4px] p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PaymentLogo provider="QRIS" size="xs" />
                          <span className="text-[13px] font-semibold text-[#2e7d4f]">
                            QRIS Universal (Semua E-Wallet & M-Banking)
                          </span>
                        </div>
                        <span className="text-[11px] text-[#2e7d4f] bg-white px-2 py-0.5 rounded-[3px] border border-[#cde5d6]">
                          Otomatis Terverifikasi
                        </span>
                      </div>
                      <p className="text-[12px] text-[#555] leading-relaxed">
                        Satu kode QRIS otomatis dapat dibayar melalui DANA,
                        GoPay, OVO, ShopeePay, maupun aplikasi Mobile Banking.
                      </p>
                      <div className="flex flex-wrap items-center gap-3 bg-white border border-[#e6e6e6] rounded-[3px] px-3 py-2 w-fit">
                        <PaymentLogo provider="GoPay" size="xs" />
                        <span className="text-[#ddd]">|</span>
                        <PaymentLogo provider="DANA" size="xs" />
                        <span className="text-[#ddd]">|</span>
                        <PaymentLogo provider="OVO" size="xs" />
                        <span className="text-[#ddd]">|</span>
                        <PaymentLogo provider="ShopeePay" size="xs" />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod !== "tunai" && (
                  <div className="mt-3 text-[12px] text-[#666] md:pl-48">
                    Pembayaran diproses otomatis dan aman melalui sistem
                    rekening bersama{" "}
                    <span className="font-semibold text-[#2e7d4f]">
                      KebunKita
                    </span>
                    . Dana diteruskan ke penjual setelah pesanan diterima.
                  </div>
                )}

                {/* RINCIAN BIAYA MARKETPLACE */}
                <div className="mt-4 pt-4 border-t border-[#efefef] flex justify-end">
                  <div className="w-full sm:w-96 space-y-1.5 text-[13px]">
                    <div className="flex justify-between text-[#666]">
                      <span>Subtotal Produk ({totalUnits} item)</span>
                      <span className="text-[#222]">
                        Rp {subtotalPrice.toLocaleString("id-ID")}
                      </span>
                    </div>
                    {promoDiscount > 0 && (
                      <div className="flex justify-between text-[#2e7d4f] font-medium gap-3">
                        <span className="truncate">
                          {promoInfo.promo_label || "Diskon Promo Pembeli"}
                        </span>
                        <span className="shrink-0">
                          - Rp {promoDiscount.toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#666]">
                      <span>Ongkos Kirim ({activeShippingOption.name})</span>
                      <span className="text-[#222]">
                        Rp {shippingCost.toLocaleString("id-ID")}
                      </span>
                    </div>
                    {shippingDiscount > 0 && (
                      <div className="flex justify-between text-[#2e7d4f] font-medium">
                        <span>Subsidi Gratis Ongkir</span>
                        <span>
                          - Rp {shippingDiscount.toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#666]">
                      <span>Biaya Layanan Aplikasi</span>
                      <span className="text-[#222]">
                        Rp {serviceFee.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BARIS CHECKOUT */}
              <div className="fixed md:static bottom-[56px] left-0 right-0 z-30 bg-white border-t border-[#efefef] shadow-[0_-2px_8px_rgba(0,0,0,0.05)] md:shadow-none px-3.5 py-2.5 md:px-6 md:py-4 flex items-center justify-between gap-3">
                <div className="hidden sm:block text-[13px] text-[#777]">
                  Total {cartItems.length} jenis produk ({totalUnits} item)
                  {paymentMethod === "bank" && !paymentProvider && (
                    <span className="block text-amber-700 mt-0.5">
                      Pilih bank tujuan terlebih dahulu
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 md:gap-5 w-full sm:w-auto">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                    <span className="text-[12px] md:text-[13px] text-[#777]">
                      Total Pembayaran
                    </span>
                    <span className="text-[18px] md:text-[24px] font-bold text-[#c2336f]">
                      Rp {grandTotal.toLocaleString("id-ID")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={isCheckoutDisabled}
                    className={`px-6 sm:w-44 h-10 md:h-11 rounded-[4px] text-[14px] font-medium text-white transition-colors flex items-center justify-center shrink-0 ${
                      isCheckoutDisabled
                        ? "bg-[#cfcfcf] cursor-not-allowed"
                        : "bg-[#c2336f] hover:bg-[#a82a5e]"
                    }`}
                  >
                    {checkoutLoading ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="animate-spin h-4 w-4 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Memproses...
                      </span>
                    ) : (
                      "Checkout"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <MobileBottomNav />

      <footer className="bg-white border-t border-[#ececec] py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>
    </div>
  );
}

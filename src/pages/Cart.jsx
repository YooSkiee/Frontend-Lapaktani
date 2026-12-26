import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShoppingCart,
  ChevronDown,
  ChevronRight,
  MapPin,
  Store,
  Truck,
  Ticket,
  Check,
  Info,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";
const STORAGE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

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

/**
 * Badge tiket bergerigi kecil di baris Voucher
 */
function VoucherTicketBadge({ text, variant = "green" }) {
  const isGreen = variant === "green";
  const borderColor = isGreen
    ? "border-[#2e7d4f] text-[#2e7d4f] bg-[#f4faf6]"
    : "border-[#b45309] text-[#b45309] bg-[#fffbeb]";
  const notchBorder = isGreen ? "border-[#2e7d4f]" : "border-[#b45309]";

  return (
    <span
      className={`relative inline-flex items-center px-2 py-0.5 text-[11px] font-medium border rounded-[2px] tabular-nums ${borderColor}`}
    >
      <span
        className={`w-1.5 h-2.5 bg-white border-r ${notchBorder} rounded-r-full absolute -left-[1px] top-1/2 -translate-y-1/2`}
      />
      <span>{text}</span>
      <span
        className={`w-1.5 h-2.5 bg-white border-l ${notchBorder} rounded-l-full absolute -right-[1px] top-1/2 -translate-y-1/2`}
      />
    </span>
  );
}

/**
 * Kartu Voucher Tiket bergerigi (Radio untuk Gratis Ongkir, Checkbox untuk Potongan Harga)
 */
function VoucherTicketCard({ voucher, selected, onSelect }) {
  const isFreeShip = voucher.type === "free_shipping";
  const eligible = Boolean(voucher.eligible);

  const leftStubBg = eligible
    ? isFreeShip
      ? "bg-[#2e7d4f]"
      : "bg-[#b45309]"
    : isFreeShip
    ? "bg-[#a9ceb8]"
    : "bg-[#e2c2a2]";

  return (
    <div
      onClick={() => eligible && onSelect()}
      onKeyDown={(e) => {
        if (eligible && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect();
        }
      }}
      role={eligible ? "button" : undefined}
      tabIndex={eligible ? 0 : -1}
      className={`relative rounded-[4px] border overflow-hidden transition-all ${
        eligible
          ? selected
            ? isFreeShip
              ? "border-[#2e7d4f] bg-[#f4faf6] cursor-pointer shadow-sm"
              : "border-[#b45309] bg-[#fffbeb] cursor-pointer shadow-sm"
            : "border-[#e4e4e4] bg-white hover:border-[#2e7d4f] cursor-pointer"
          : "border-[#ececec] bg-white opacity-75 cursor-not-allowed select-none"
      }`}
    >
      <div className="flex items-stretch">
        {/* Stub Kiri Bergerigi */}
        <div
          className={`relative w-24 sm:w-28 shrink-0 ${leftStubBg} text-white flex flex-col items-center justify-center px-2 py-3 text-center`}
        >
          <div
            className="absolute left-0 top-0 bottom-0 w-[5px]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 0 5px, #f5f5f5 2.5px, transparent 2.8px)",
              backgroundSize: "5px 10px",
            }}
          />

          {isFreeShip ? (
            <Truck className="w-5 h-5 mb-1 opacity-95" strokeWidth={1.9} />
          ) : (
            <Ticket className="w-5 h-5 mb-1 opacity-95" strokeWidth={1.9} />
          )}

          <span className="text-[10.5px] font-bold tracking-wide leading-tight uppercase">
            {isFreeShip ? "GRATIS ONGKIR" : `DISKON ${voucher.percent}%`}
          </span>
          <span className="text-[8.5px] tracking-wider uppercase opacity-90 mt-0.5">
            {voucher.category_tag}
          </span>
        </div>

        {/* Isi Kanan */}
        <div className="flex-1 min-w-0 p-2.5 sm:p-3 flex items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <div
              className={`text-[13px] font-semibold leading-snug ${
                eligible ? "text-[#222]" : "text-[#888]"
              }`}
            >
              {voucher.title}
            </div>
            <div
              className={`text-[11.5px] ${
                eligible ? "text-[#555]" : "text-[#999]"
              }`}
            >
              {voucher.min_spend_label}
            </div>
            <div className="pt-0.5">
              <span
                className={`inline-block text-[10px] px-1.5 py-0.5 rounded-[2px] border ${
                  eligible
                    ? isFreeShip
                      ? "border-[#2e7d4f] text-[#2e7d4f] bg-[#f4faf6]"
                      : "border-[#b45309] text-[#b45309] bg-[#fffbeb]"
                    : "border-[#dcdcdc] text-[#999] bg-[#fafafa]"
                }`}
              >
                {isFreeShip ? "Potongan Ongkos Kirim" : "Potongan Harga Produk"}
              </span>
            </div>
          </div>

          {/* Indikator Pilihan */}
          {isFreeShip ? (
            <span
              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                !eligible
                  ? "border-[#d6d6d6] bg-[#efefef]"
                  : selected
                  ? "border-[#2e7d4f] bg-[#2e7d4f]"
                  : "border-[#bfbfbf] bg-white"
              }`}
            >
              {eligible && selected && (
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </span>
          ) : (
            <span
              className={`w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 ${
                !eligible
                  ? "border-[#d6d6d6] bg-[#efefef]"
                  : selected
                  ? "border-[#b45309] bg-[#b45309]"
                  : "border-[#bfbfbf] bg-white"
              }`}
            >
              {eligible && selected && (
                <Check className="w-3 h-3 text-white" strokeWidth={3} />
              )}
            </span>
          )}
        </div>
      </div>

      {!eligible && voucher.ineligible_reason && (
        <div className="px-3 py-1.5 bg-[#fafafa] border-t border-[#f0f0f0] text-[11px] text-[#777] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#999] shrink-0" />
          <span>{voucher.ineligible_reason}</span>
        </div>
      )}
    </div>
  );
}

function buildFallbackVoucherCatalog(
  completedOrders = 0,
  subtotal = 0,
  shippingCost = 0
) {
  const isNewUserEligible = Number(completedOrders) === 0;

  const minSpend100k = 100000;
  const isMin100kEligible = subtotal >= minSpend100k;
  const shortfall100k = Math.max(0, minSpend100k - subtotal);
  const discount3PctAmount = Math.round((subtotal * 3) / 100);

  const minSpend150k = 150000;
  const isMin150kEligible = subtotal >= minSpend150k;
  const shortfall150k = Math.max(0, minSpend150k - subtotal);

  return [
    {
      code: "NEW_USER_FREE_SHIPPING",
      type: "free_shipping",
      category_tag: "PENGGUNA BARU",
      badge: "Gratis Ongkir",
      title: "Gratis Ongkir Pengguna Baru",
      min_spend_label: "Min. Blj Rp 0",
      description: "Gratis 100% ongkos kirim khusus pesanan pertamamu.",
      percent: 0,
      amount: Math.max(0, shippingCost),
      eligible: isNewUserEligible,
      ineligible_reason: isNewUserEligible
        ? null
        : "Voucher khusus pengguna baru pada transaksi pertama.",
    },
    {
      code: "DISCOUNT_3PCT_100K",
      type: "product_discount",
      category_tag: "SEMUA KATEGORI",
      badge: "Diskon 3%",
      title: "Diskon 3%",
      min_spend_label: "Min. Blj Rp 100RB",
      description: "Potongan 3% untuk pembelian minimal Rp 100.000 ke atas.",
      percent: 3,
      amount: discount3PctAmount,
      eligible: isMin100kEligible,
      ineligible_reason: isMin100kEligible
        ? null
        : `Belanja Rp ${shortfall100k.toLocaleString(
            "id-ID"
          )} lagi untuk memakai voucher ini.`,
    },
    {
      code: "FREE_SHIPPING_150K",
      type: "free_shipping",
      category_tag: "SEMUA KATEGORI",
      badge: "Gratis Ongkir s.d. Rp 10RB",
      title: "Gratis Ongkir s.d. Rp 10.000",
      min_spend_label: "Min. Blj Rp 150RB",
      description:
        "Potongan ongkos kirim hingga Rp 10.000 untuk belanja min. Rp 150.000.",
      percent: 0,
      amount: Math.min(10000, Math.max(0, shippingCost)),
      eligible: isMin150kEligible,
      ineligible_reason: isMin150kEligible
        ? null
        : `Belanja Rp ${shortfall150k.toLocaleString(
            "id-ID"
          )} lagi untuk memakai voucher ini.`,
    },
  ];
}

function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function parseAddressParts(addr = "") {
  const lower = addr.toLowerCase();
  const kelMatch = lower.match(/(?:kel\.?|kelurahan|desa)\s+([^,]+)/);
  const kecMatch = lower.match(/(?:kec\.?|kecamatan)\s+([^,]+)/);
  const kotaMatch = lower.match(/(?:kota|kab\.?|kabupaten)\s+([^,]+)/);

  return {
    kel: kelMatch ? kelMatch[1].trim() : "",
    kec: kecMatch ? kecMatch[1].trim() : "",
    kota: kotaMatch ? kotaMatch[1].trim() : "",
    raw: lower,
  };
}

function getShippingZoneInfo(
  buyerAddress = "",
  sellerAddress = "",
  buyerCoords = null,
  sellerCoords = null
) {
  let distanceKm = null;
  let hasExactCoords = false;

  if (
    buyerCoords?.lat &&
    buyerCoords?.lng &&
    sellerCoords?.lat &&
    sellerCoords?.lng
  ) {
    distanceKm = calculateHaversineKm(
      Number(buyerCoords.lat),
      Number(buyerCoords.lng),
      Number(sellerCoords.lat),
      Number(sellerCoords.lng)
    );
    hasExactCoords = true;
  } else if (buyerAddress && sellerAddress) {
    const b = parseAddressParts(buyerAddress);
    const s = parseAddressParts(sellerAddress);

    if (b.kel && s.kel && b.kel === s.kel) {
      distanceKm = 2.0;
    } else if (b.kec && s.kec && b.kec === s.kec) {
      distanceKm = 3.8;
    } else if (
      (b.kota && s.kota && b.kota === s.kota) ||
      (b.raw.includes("medan") && s.raw.includes("medan"))
    ) {
      distanceKm = 9.5;
    } else if (
      (b.raw.includes("medan") ||
        b.raw.includes("deli serdang") ||
        b.raw.includes("binjai")) &&
      (s.raw.includes("medan") ||
        s.raw.includes("deli serdang") ||
        s.raw.includes("binjai"))
    ) {
      distanceKm = 22.0;
    }
  } else if (buyerAddress.toLowerCase().includes("medan") && !sellerAddress) {
    distanceKm = 4.2;
  }

  const distanceSuffix =
    hasExactCoords && distanceKm !== null
      ? ` • ±${distanceKm.toFixed(1)} km`
      : "";

  if (distanceKm !== null && distanceKm <= 5) {
    return {
      distanceKm,
      zoneName: `Zona Dekat (≤ 5 km)${distanceSuffix}`,
      options: [
        {
          code: "reguler",
          name: "Kurir Kebun Hemat",
          eta: "Estimasi tiba 1 hari",
          cost: 3000,
        },
        {
          code: "instan",
          name: "Kurir Kebun Instan",
          eta: "Tiba dalam 1–2 jam",
          cost: 4500,
        },
      ],
    };
  }

  if (distanceKm !== null && distanceKm <= 15) {
    return {
      distanceKm,
      zoneName: `Zona Dalam Kota (≤ 15 km)${distanceSuffix}`,
      options: [
        {
          code: "reguler",
          name: "Kurir Kebun Reguler",
          eta: "Estimasi tiba 1–2 hari",
          cost: 8000,
        },
        {
          code: "instan",
          name: "Kurir Kebun Instan",
          eta: "Estimasi tiba hari ini",
          cost: 14000,
        },
      ],
    };
  }

  if (distanceKm !== null && distanceKm <= 40) {
    return {
      distanceKm,
      zoneName: `Zona Antar Wilayah${distanceSuffix}`,
      options: [
        {
          code: "reguler",
          name: "Reguler Antar Wilayah",
          eta: "Estimasi tiba 1–2 hari",
          cost: 15000,
        },
        {
          code: "instan",
          name: "Express Sehari Sampai",
          eta: "Estimasi tiba hari ini",
          cost: 24000,
        },
      ],
    };
  }

  const addrLower = buyerAddress.toLowerCase();
  if (
    addrLower.includes("sumatera utara") ||
    addrLower.includes("north sumatra") ||
    addrLower.includes("medan")
  ) {
    return {
      distanceKm,
      zoneName: `Zona Sumatera Utara${distanceSuffix}`,
      options: [
        {
          code: "reguler",
          name: "Reguler Antar Kota",
          eta: "Estimasi tiba 2–3 hari",
          cost: 22000,
        },
        {
          code: "kargo",
          name: "Kargo Tanaman & Bibit",
          eta: "Estimasi tiba 2–4 hari",
          cost: 35000,
        },
      ],
    };
  }

  return {
    distanceKm,
    zoneName: `Zona Nasional${distanceSuffix}`,
    options: [
      {
        code: "reguler",
        name: "Reguler Nasional",
        eta: "Estimasi tiba 3–6 hari",
        cost: 38000,
      },
      {
        code: "kargo",
        name: "Kargo Nasional",
        eta: "Estimasi tiba 4–7 hari",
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

  // State Dual-Slot Voucher Pembeli (1 Gratis Ongkir + 1 Potongan Harga)
  const [showVoucherPicker, setShowVoucherPicker] = useState(false);
  const [selectedShippingVoucherCode, setSelectedShippingVoucherCode] =
    useState(null);
  const [selectedDiscountVoucherCode, setSelectedDiscountVoucherCode] =
    useState(null);
  const [completedOrdersCount, setCompletedOrdersCount] = useState(0);
  const [serverPromoData, setServerPromoData] = useState(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimerRef = useRef(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();
  const isLoggedIn = Boolean(token && user);

  const showToast = (message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, message, type });
    toastTimerRef.current = setTimeout(
      () => setToast({ show: false, message: "", type: "" }),
      3000
    );
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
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

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetch(`${API_BASE}/cart`, {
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
    return total + Number(item.product?.price || 0) * item.quantity;
  }, 0);

  const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const primaryProduct = cartItems[0]?.product || null;
  const primaryShop = primaryProduct?.shop || null;
  const isCodAllowed = primaryShop ? primaryShop.accept_cod ?? true : true;
  const isTransferAllowed = primaryShop
    ? primaryShop.accept_transfer ?? true
    : true;

  const sellerAddress =
    primaryShop?.address ||
    primaryProduct?.farmer?.address ||
    primaryProduct?.user?.address ||
    "";
  const buyerCoords =
    user?.latitude && user?.longitude
      ? { lat: user.latitude, lng: user.longitude }
      : null;
  const sellerCoords =
    primaryShop?.latitude && primaryShop?.longitude
      ? { lat: primaryShop.latitude, lng: primaryShop.longitude }
      : primaryProduct?.farmer?.latitude && primaryProduct?.farmer?.longitude
      ? {
          lat: primaryProduct.farmer.latitude,
          lng: primaryProduct.farmer.longitude,
        }
      : null;

  const shippingZone = getShippingZoneInfo(
    user?.address || "",
    sellerAddress,
    buyerCoords,
    sellerCoords
  );
  const activeShippingOption =
    shippingZone.options.find((opt) => opt.code === shippingCourier) ||
    shippingZone.options[0];
  const shippingCost = cartItems.length > 0 ? activeShippingOption.cost : 0;

  useEffect(() => {
    if (!token || subtotalPrice <= 0) {
      setServerPromoData(null);
      return;
    }

    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        subtotal: String(subtotalPrice),
        shipping_cost: String(shippingCost),
      });
      if (selectedShippingVoucherCode) {
        params.set("shipping_voucher_code", selectedShippingVoucherCode);
      }
      if (selectedDiscountVoucherCode) {
        params.set("discount_voucher_code", selectedDiscountVoucherCode);
      }

      fetch(`${API_BASE}/checkout/promo-preview?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => res.json())
        .then((result) => {
          if (result.success && result.data) {
            setServerPromoData(result.data);
            if (typeof result.data.completed_orders === "number") {
              setCompletedOrdersCount(result.data.completed_orders);
            }
          }
        })
        .catch(() => {});
    }, 150);

    return () => clearTimeout(timer);
  }, [
    token,
    subtotalPrice,
    shippingCost,
    selectedShippingVoucherCode,
    selectedDiscountVoucherCode,
  ]);

  const resolvedVoucherState = useMemo(() => {
    if (cartItems.length === 0 || subtotalPrice <= 0) {
      return {
        eligibleVouchers: [],
        ineligibleVouchers: [],
        eligibleShippingVouchers: [],
        eligibleDiscountVouchers: [],
        activeShippingVoucher: null,
        activeDiscountVoucher: null,
        freeShippingDiscount: 0,
        promoDiscount: 0,
        shippingLabel: null,
        discountLabel: null,
        isNoneSelected: false,
      };
    }

    const backendList =
      Array.isArray(serverPromoData?.all_vouchers) &&
      serverPromoData.all_vouchers.some((v) => v.code === "DISCOUNT_3PCT_100K")
        ? serverPromoData.all_vouchers
        : [];

    const allVouchers =
      backendList.length > 0
        ? backendList
        : buildFallbackVoucherCatalog(
            completedOrdersCount,
            subtotalPrice,
            shippingCost
          );

    const eligibleVouchers = allVouchers.filter((v) => Boolean(v.eligible));
    const ineligibleVouchers = allVouchers.filter((v) => !v.eligible);

    const eligibleShippingVouchers = eligibleVouchers.filter(
      (v) => v.type === "free_shipping"
    );
    const eligibleDiscountVouchers = eligibleVouchers.filter(
      (v) => v.type === "product_discount"
    );

    let activeShippingVoucher = null;
    if (eligibleShippingVouchers.length > 0) {
      if (selectedShippingVoucherCode === "NONE") {
        activeShippingVoucher = null;
      } else if (selectedShippingVoucherCode) {
        activeShippingVoucher =
          eligibleShippingVouchers.find(
            (v) => v.code === selectedShippingVoucherCode
          ) || null;
      } else {
        activeShippingVoucher = [...eligibleShippingVouchers].sort(
          (a, b) => Number(b.amount) - Number(a.amount)
        )[0];
      }
    }

    let activeDiscountVoucher = null;
    if (eligibleDiscountVouchers.length > 0) {
      if (selectedDiscountVoucherCode === "NONE") {
        activeDiscountVoucher = null;
      } else if (selectedDiscountVoucherCode) {
        activeDiscountVoucher =
          eligibleDiscountVouchers.find(
            (v) => v.code === selectedDiscountVoucherCode
          ) || null;
      } else {
        activeDiscountVoucher = [...eligibleDiscountVouchers].sort(
          (a, b) => Number(b.amount) - Number(a.amount)
        )[0];
      }
    }

    const freeShippingDiscount = activeShippingVoucher
      ? Number(activeShippingVoucher.amount || 0)
      : 0;
    const promoDiscount = activeDiscountVoucher
      ? Number(activeDiscountVoucher.amount || 0)
      : 0;

    const isNoneSelected =
      !activeShippingVoucher &&
      !activeDiscountVoucher &&
      (eligibleShippingVouchers.length > 0 ||
        eligibleDiscountVouchers.length > 0);

    return {
      eligibleVouchers,
      ineligibleVouchers,
      eligibleShippingVouchers,
      eligibleDiscountVouchers,
      activeShippingVoucher,
      activeDiscountVoucher,
      freeShippingDiscount,
      promoDiscount,
      shippingLabel: activeShippingVoucher?.title || null,
      discountLabel: activeDiscountVoucher?.title || null,
      isNoneSelected,
    };
  }, [
    cartItems.length,
    serverPromoData,
    completedOrdersCount,
    subtotalPrice,
    shippingCost,
    selectedShippingVoucherCode,
    selectedDiscountVoucherCode,
  ]);

  const handleToggleVoucherItem = (voucher) => {
    if (!voucher?.eligible) return;

    if (voucher.type === "free_shipping") {
      if (resolvedVoucherState.activeShippingVoucher?.code === voucher.code) {
        setSelectedShippingVoucherCode("NONE");
      } else {
        setSelectedShippingVoucherCode(voucher.code);
      }
    } else {
      if (resolvedVoucherState.activeDiscountVoucher?.code === voucher.code) {
        setSelectedDiscountVoucherCode("NONE");
      } else {
        setSelectedDiscountVoucherCode(voucher.code);
      }
    }
  };

  const handleRemoveItem = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/cart/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setCartItems((prev) => prev.filter((item) => item.id !== id));
        showToast("Produk dihapus dari keranjang.", "success");
      }
    } catch {
      showToast("Gagal menghapus item.", "error");
    }
  };

  const handleUpdateQuantity = async (id, currentQty, change) => {
    const newQty = currentQty + change;
    if (newQty < 1) return;

    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: newQty } : item
      )
    );

    try {
      const response = await fetch(`${API_BASE}/cart/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify({ quantity: newQty }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setCartItems((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, quantity: currentQty } : item
          )
        );
        showToast("Gagal mengubah jumlah di server.", "error");
      }
    } catch {
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, quantity: currentQty } : item
        )
      );
      showToast("Koneksi terputus saat mengubah jumlah.", "error");
    }
  };

  const shippingDiscount =
    cartItems.length > 0 ? resolvedVoucherState.freeShippingDiscount : 0;
  const promoDiscount =
    cartItems.length > 0 ? resolvedVoucherState.promoDiscount : 0;
  const netShippingCost = Math.max(0, shippingCost - shippingDiscount);
  const serviceFee = cartItems.length > 0 ? 1000 : 0;
  const grandTotal = Math.max(
    0,
    subtotalPrice - promoDiscount + netShippingCost + serviceFee
  );
  const totalSaved = promoDiscount + shippingDiscount;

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
    let currentUser = null;
    try {
      currentUser = JSON.parse(localStorage.getItem("user"));
    } catch {}

    if (!currentUser?.phone || !currentUser?.address) {
      showToast("Wajib lengkapi No HP dan Alamat di Profil dulu ya!", "error");
      setTimeout(() => navigate("/profile"), 2000);
      return;
    }

    const effectiveShippingVoucherCode =
      selectedShippingVoucherCode === "NONE"
        ? "NONE"
        : resolvedVoucherState.activeShippingVoucher?.code || null;

    const effectiveDiscountVoucherCode =
      selectedDiscountVoucherCode === "NONE"
        ? "NONE"
        : resolvedVoucherState.activeDiscountVoucher?.code || null;

    setCheckoutLoading(true);
    try {
      const response = await fetch(`${API_BASE}/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify({
          shipping_courier: activeShippingOption.code,
          shipping_courier_label: `${activeShippingOption.name} (${activeShippingOption.eta})`,
          shipping_cost: shippingCost,
          distance_km: shippingZone.distanceKm,
          payment_method: paymentMethod,
          payment_provider:
            paymentMethod === "tunai" ? "Cash" : paymentProvider,
          shipping_voucher_code: effectiveShippingVoucherCode,
          discount_voucher_code: effectiveDiscountVoucherCode,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (paymentMethod === "tunai" || !data.snap_token) {
          showToast(data.message || "Pesanan COD berhasil dibuat!", "success");
          setCartItems([]);
          setTimeout(() => navigate(`/invoice/${data.order_id}`), 1500);
        } else if (!window.snap || typeof window.snap.pay !== "function") {
          showToast(
            "Layanan pembayaran Midtrans belum siap. Mengalihkan ke halaman invoice...",
            "error"
          );
          setCartItems([]);
          setTimeout(() => navigate(`/invoice/${data.order_id}`), 1200);
        } else {
          window.snap.pay(data.snap_token, {
            onSuccess: async function () {
              try {
                await fetch(`${API_BASE}/orders/${data.order_id}/status`, {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                  },
                  body: JSON.stringify({ status: "dibayar" }),
                });
              } catch {}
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
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
      setCheckoutLoading(false);
    }
  };

  const isCheckoutDisabled =
    checkoutLoading ||
    cartItems.length === 0 ||
    (paymentMethod !== "tunai" && !paymentProvider);

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8]";
  const chip = (active) =>
    `inline-flex items-center justify-center gap-2 h-10 px-4 text-[13px] rounded-[4px] border transition-colors whitespace-nowrap ${
      active
        ? "border-[#2e7d4f] bg-[#f4faf6] text-[#2e7d4f] font-semibold"
        : "border-[#e0e0e0] bg-white text-[#444] hover:border-[#2e7d4f]"
    }`;

  const logoChip = (active) =>
    `inline-flex items-center justify-center h-10 px-5 rounded-[4px] border transition-colors ${
      active
        ? "border-[#2e7d4f] bg-[#f4faf6]"
        : "border-[#e0e0e0] bg-white hover:border-[#2e7d4f]"
    }`;

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] ${
        cartItems.length > 0 ? "pb-36 md:pb-0" : "pb-16 md:pb-0"
      }`}
    >
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-[70] w-[90%] max-w-md transition-all duration-300 ${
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

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        <div className="hidden md:block border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
            <div className="flex items-center gap-4">
              <Link to="/" className={topLink}>
                Beranda
              </Link>
              {user?.role === "admin" ? (
                <Link to="/admin" className={topLink}>
                  Admin Centre
                </Link>
              ) : user?.role === "petani" ? (
                <>
                  <Link to="/incoming-orders" className={topLink}>
                    Pesanan Masuk
                  </Link>
                  <Link to="/analytics" className={topLink}>
                    Statistik Toko
                  </Link>
                  <Link to="/manage-products" className={topLink}>
                    Seller Centre
                  </Link>
                </>
              ) : (
                <Link
                  to={isLoggedIn ? "/open-shop" : "/register"}
                  className={topLink}
                >
                  Mulai Jual
                </Link>
              )}
            </div>

            {isLoggedIn ? (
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
                      {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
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
            ) : (
              <div className="flex items-center gap-3 font-medium">
                <Link to="/register" className={topLink}>
                  Daftar
                </Link>
                <span className="text-white/40">|</span>
                <Link to="/login" className={topLink}>
                  Masuk
                </Link>
              </div>
            )}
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
            <span className="text-[15px] md:text-[16px] text-white md:text-white/90 truncate tabular-nums">
              Keranjang Saya {cartItems.length > 0 && `(${cartItems.length})`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isLoggedIn && (
              <div className="md:hidden">
                <NotificationBell />
              </div>
            )}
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
              Lanjut Belanja
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-2.5 md:px-4 pt-3 md:pt-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`${card} p-4 md:p-5 flex gap-4 animate-pulse`}
              >
                <div className="w-20 h-20 bg-[#eaeaea] rounded-[4px] shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 bg-[#eaeaea] rounded w-1/3" />
                  <div className="h-3 bg-[#eaeaea] rounded w-1/4" />
                  <div className="h-8 bg-[#eaeaea] rounded w-28" />
                </div>
              </div>
            ))}
          </div>
        ) : cartItems.length === 0 ? (
          <div className={`${card} py-16 md:py-20 px-4 text-center`}>
            <div className="w-14 h-14 mx-auto mb-3.5 rounded-full bg-[#f5f5f5] border border-[#e8e8e8] flex items-center justify-center">
              <ShoppingCart className="w-7 h-7 text-[#999]" strokeWidth={1.6} />
            </div>
            <h3 className="text-[16px] md:text-[17px] font-semibold text-[#222] mb-1">
              Keranjang belanjamu masih kosong
            </h3>
            <p className="text-[#757575] mb-6 text-[13px] max-w-md mx-auto">
              Temukan bunga dan tanaman hias pilihanmu langsung dari kebun
              penjualnya.
            </p>
            <Link
              to="/"
              className="inline-block bg-[#2e7d4f] hover:bg-[#24663f] text-white font-medium py-2.5 px-7 rounded-[4px] text-[13px] transition-colors"
            >
              Belanja Sekarang
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {/* ALAMAT PENGIRIMAN */}
            <div className={`${card} overflow-hidden`}>
              <div
                className="h-[3px] w-full"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, #2e7d4f, #2e7d4f 16px, transparent 16px, transparent 22px, #d97706 22px, #d97706 38px, transparent 38px, transparent 44px)",
                }}
              />
              <div className="p-3.5 md:px-6 md:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-[#2e7d4f]">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>Alamat Pengiriman</span>
                    <span className="px-2 py-0.5 text-[11px] font-medium bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] rounded-[3px] tabular-nums">
                      {shippingZone.zoneName}
                    </span>
                  </div>
                  {user?.address ? (
                    <p className="pl-[22px] text-[13px] text-[#444] mt-1 leading-relaxed">
                      <span className="font-semibold text-[#222]">
                        {user.name}
                      </span>{" "}
                      <span className="text-[#666] tabular-nums">
                        | {user.phone || "-"}
                      </span>{" "}
                      — {user.address}
                    </p>
                  ) : (
                    <p className="pl-[22px] text-[12.5px] text-amber-700 mt-1">
                      Alamat pengiriman belum diatur. Lengkapi alamat di Profil
                      untuk menghitung ongkir otomatis.
                    </p>
                  )}
                </div>
                <Link
                  to="/profile"
                  className="pl-[22px] sm:pl-0 text-[12.5px] text-[#2e7d4f] hover:underline shrink-0 font-medium"
                >
                  Ubah Alamat
                </Link>
              </div>
            </div>

            {/* HEADER KOLOM (DESKTOP) */}
            <div
              className={`hidden md:grid md:grid-cols-12 ${card} px-6 py-3 text-[12.5px] font-medium text-[#757575]`}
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
                      className="w-20 h-20 bg-[#f2f2f2] rounded-[4px] overflow-hidden border border-[#e8e8e8] shrink-0"
                    >
                      {item.product.image ? (
                        <img
                          src={`${STORAGE_URL}/${item.product.image}`}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[11px] text-[#999]">
                          Tanpa Foto
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link to={`/product/${item.product.id}`}>
                        <h3 className="text-[13.5px] md:text-[14px] font-medium text-[#222] hover:text-[#2e7d4f] transition-colors line-clamp-2 leading-snug">
                          {item.product.name}
                        </h3>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11.5px] text-[#757575]">
                        <span className="px-1.5 py-0.5 bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] font-medium rounded-[3px]">
                          {item.product.category?.name || "Produk"}
                        </span>
                        {item.product.shop?.shop_name && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <Store className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {item.product.shop.shop_name}
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] font-semibold text-[#1f1f1f] tabular-nums mt-1.5 md:hidden">
                        Rp{Number(item.product.price).toLocaleString("id-ID")}
                        <span className="text-[11.5px] font-normal text-[#888]">
                          {" "}
                          / {item.product.unit || "pcs"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Hapus ${item.product.name}`}
                      className="md:hidden text-[#999] hover:text-red-600 p-1.5 rounded-[4px] hover:bg-red-50 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="hidden md:block md:col-span-2 text-center text-[13px] text-[#222] tabular-nums">
                    Rp{Number(item.product.price).toLocaleString("id-ID")}
                    <span className="text-[11.5px] text-[#888] block">
                      / {item.product.unit || "pcs"}
                    </span>
                  </div>

                  <div className="md:col-span-2 flex items-center justify-between md:justify-center pt-2.5 md:pt-0 border-t md:border-t-0 border-[#f0f0f0]">
                    <div className="md:hidden text-[12px] text-[#757575]">
                      Subtotal:{" "}
                      <span className="font-semibold text-[#1f1f1f] tabular-nums">
                        Rp
                        {(
                          Number(item.product.price) * item.quantity
                        ).toLocaleString("id-ID")}
                      </span>
                    </div>
                    <div className="inline-flex items-center border border-[#d4d4d4] rounded-[4px] overflow-hidden bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateQuantity(item.id, item.quantity, -1)
                        }
                        disabled={item.quantity <= 1}
                        aria-label="Kurangi jumlah"
                        className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] disabled:opacity-40 disabled:cursor-not-allowed border-r border-[#d4d4d4] transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 h-8 flex items-center justify-center text-[13px] font-medium tabular-nums text-[#222] bg-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateQuantity(item.id, item.quantity, 1)
                        }
                        aria-label="Tambah jumlah"
                        className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] border-l border-[#d4d4d4] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="hidden md:flex md:col-span-2 items-center justify-end">
                    <span className="text-[14.5px] font-bold text-[#1f1f1f] tabular-nums">
                      Rp
                      {(
                        Number(item.product.price) * item.quantity
                      ).toLocaleString("id-ID")}
                    </span>
                  </div>

                  <div className="hidden md:flex md:col-span-1 justify-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-[12.5px] text-[#757575] hover:text-red-600 transition-colors px-2 py-1"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* OPSI PENGIRIMAN (ONGKIR HAVERSINE) */}
            <div className={`${card} p-3.5 md:px-6 md:py-5`}>
              <div className="flex flex-col md:flex-row md:items-start gap-3 md:gap-4">
                <div className="md:w-44 shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#222]">
                    <Truck className="w-4 h-4 text-[#2e7d4f]" />
                    Opsi Pengiriman
                  </span>
                  <span className="block text-[11.5px] text-[#2e7d4f] mt-0.5">
                    Gratis Ongkir Rp10rb min. Rp150rb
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
                        className={`p-3 rounded-[4px] border text-left transition-colors flex items-start justify-between gap-2.5 ${
                          isSelected
                            ? "border-[#2e7d4f] bg-[#f4faf6]"
                            : "border-[#e2e2e2] bg-white hover:border-[#2e7d4f]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-[13px] font-semibold truncate ${
                              isSelected ? "text-[#2e7d4f]" : "text-[#222]"
                            }`}
                          >
                            {opt.name}
                          </div>
                          <div className="text-[11.5px] text-[#757575] mt-0.5">
                            {opt.eta}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[13px] font-bold text-[#1f1f1f] tabular-nums">
                            Rp{opt.cost.toLocaleString("id-ID")}
                          </span>
                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-[#2e7d4f]"
                              strokeWidth={2.5}
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* VOUCHER KEBUNKITA (DUAL-SLOT) */}
            <div className={`${card} overflow-hidden`}>
              <button
                type="button"
                onClick={() => setShowVoucherPicker((prev) => !prev)}
                className="w-full px-3.5 md:px-6 py-3.5 flex items-center justify-between gap-2 hover:bg-[#fafafa] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <Ticket className="w-4 h-4 text-[#2e7d4f] shrink-0" />
                  <span className="text-[13.5px] font-semibold text-[#222]">
                    Voucher KebunKita
                  </span>
                </div>

                <div className="flex items-center justify-end flex-wrap gap-1.5 min-w-0">
                  {resolvedVoucherState.activeShippingVoucher ||
                  resolvedVoucherState.activeDiscountVoucher ? (
                    <>
                      {resolvedVoucherState.activeShippingVoucher && (
                        <VoucherTicketBadge
                          text={`Gratis Ongkir (-Rp${shippingDiscount.toLocaleString(
                            "id-ID"
                          )})`}
                          variant="green"
                        />
                      )}
                      {resolvedVoucherState.activeDiscountVoucher && (
                        <VoucherTicketBadge
                          text={`${
                            resolvedVoucherState.activeDiscountVoucher.badge ||
                            "Diskon"
                          } (-Rp${promoDiscount.toLocaleString("id-ID")})`}
                          variant="amber"
                        />
                      )}
                    </>
                  ) : resolvedVoucherState.eligibleVouchers.length > 0 ? (
                    <span className="text-[12.5px] text-[#2e7d4f] font-medium">
                      {resolvedVoucherState.eligibleVouchers.length} Voucher
                      Tersedia
                    </span>
                  ) : (
                    <span className="text-[12.5px] text-[#888]">
                      Pilih / Lihat Voucher
                    </span>
                  )}

                  <ChevronRight
                    className={`w-4 h-4 text-[#888] shrink-0 transition-transform ${
                      showVoucherPicker ? "rotate-90" : ""
                    }`}
                  />
                </div>
              </button>

              {showVoucherPicker && (
                <div className="px-3.5 md:px-6 pb-4 pt-3 border-t border-[#f0f0f0] bg-[#f5f5f5] space-y-3">
                  {resolvedVoucherState.eligibleVouchers.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[#2e7d4f]">
                          Voucher Dapat Digunakan (
                          {resolvedVoucherState.eligibleVouchers.length})
                        </span>
                        <span className="text-[11px] text-[#777]">
                          Bisa gabung 1 Gratis Ongkir + 1 Diskon
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {resolvedVoucherState.eligibleVouchers.map((v) => {
                          const isSelected =
                            v.type === "free_shipping"
                              ? resolvedVoucherState.activeShippingVoucher
                                  ?.code === v.code
                              : resolvedVoucherState.activeDiscountVoucher
                                  ?.code === v.code;

                          return (
                            <VoucherTicketCard
                              key={v.code}
                              voucher={v}
                              selected={isSelected}
                              onSelect={() => handleToggleVoucherItem(v)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {resolvedVoucherState.ineligibleVouchers.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[12px] font-semibold text-[#555]">
                        Voucher Tidak Berlaku
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {resolvedVoucherState.ineligibleVouchers.map((v) => (
                          <VoucherTicketCard
                            key={v.code}
                            voucher={v}
                            selected={false}
                            onSelect={() => {}}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {resolvedVoucherState.eligibleVouchers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedShippingVoucherCode("NONE");
                        setSelectedDiscountVoucherCode("NONE");
                        setShowVoucherPicker(false);
                      }}
                      className={`w-full px-3 py-2 rounded-[4px] border text-[12px] text-center transition-colors ${
                        resolvedVoucherState.isNoneSelected
                          ? "border-[#2e7d4f] bg-[#eef6f1] text-[#2e7d4f] font-medium"
                          : "border-[#dcdcdc] bg-white text-[#666] hover:text-[#222]"
                      }`}
                    >
                      Jangan gunakan voucher
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* METODE PEMBAYARAN, RINCIAN BIAYA & CHECKOUT */}
            <div className={`${card} overflow-hidden`}>
              <div className="p-3.5 md:px-6 md:py-5">
                <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                  <span className="text-[13.5px] font-semibold text-[#222] shrink-0 md:w-44">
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
                            ? "inline-flex items-center gap-2 h-10 px-4 text-[13px] rounded-[4px] border border-[#e8e8e8] bg-[#f7f7f7] text-[#aaa] cursor-not-allowed line-through whitespace-nowrap"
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
                  <div className="mt-4 pt-4 border-t border-[#f0f0f0] flex flex-col md:flex-row md:items-center gap-2.5 md:gap-4">
                    <span className="text-[12.5px] text-[#757575] md:w-44">
                      Pilih bank tujuan
                    </span>
                    <div className="flex flex-wrap gap-2">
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
                  <div className="mt-4 pt-4 border-t border-[#f0f0f0] flex flex-col md:flex-row md:items-start gap-2.5 md:gap-4">
                    <span className="text-[12.5px] text-[#757575] md:w-44 md:pt-1.5">
                      Pembayaran QRIS
                    </span>
                    <div className="flex-1 bg-[#f8f8f8] border border-[#e8e8e8] rounded-[4px] p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PaymentLogo provider="QRIS" size="xs" />
                          <span className="text-[13px] font-semibold text-[#222]">
                            QRIS Universal (Semua E-Wallet & M-Banking)
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-[#2e7d4f] bg-[#eef6f1] px-2 py-0.5 rounded-[3px] border border-[#cde3d5]">
                          Otomatis Terverifikasi
                        </span>
                      </div>
                      <p className="text-[12px] text-[#666] leading-relaxed">
                        Satu kode QRIS otomatis dapat dibayar melalui DANA,
                        GoPay, OVO, ShopeePay, maupun aplikasi Mobile Banking.
                      </p>
                      <div className="flex flex-wrap items-center gap-3 bg-white border border-[#e8e8e8] rounded-[4px] px-3 py-2 w-fit">
                        <PaymentLogo provider="GoPay" size="xs" />
                        <span className="text-[#dcdcdc]">|</span>
                        <PaymentLogo provider="DANA" size="xs" />
                        <span className="text-[#dcdcdc]">|</span>
                        <PaymentLogo provider="OVO" size="xs" />
                        <span className="text-[#dcdcdc]">|</span>
                        <PaymentLogo provider="ShopeePay" size="xs" />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod !== "tunai" && (
                  <p className="mt-3 text-[11.5px] text-[#757575] md:pl-48 leading-relaxed">
                    Dana ditampung aman oleh sistem rekening bersama{" "}
                    <span className="font-medium text-[#2e7d4f]">
                      KebunKita
                    </span>{" "}
                    dan diteruskan ke penjual setelah pesanan diterima.
                  </p>
                )}

                {/* RINCIAN BIAYA */}
                <div className="mt-4 pt-4 border-t border-[#f0f0f0] flex justify-end">
                  <div className="w-full sm:w-96 space-y-1.5 text-[12.5px]">
                    <div className="flex justify-between text-[#666]">
                      <span>Subtotal Produk ({totalUnits} item)</span>
                      <span className="text-[#222] tabular-nums">
                        Rp{subtotalPrice.toLocaleString("id-ID")}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#666]">
                      <span>Ongkos Kirim ({activeShippingOption.name})</span>
                      <span className="text-[#222] tabular-nums">
                        Rp{shippingCost.toLocaleString("id-ID")}
                      </span>
                    </div>
                    {shippingDiscount > 0 && (
                      <div className="flex justify-between text-[#2e7d4f] gap-3">
                        <span className="truncate">
                          {resolvedVoucherState.shippingLabel ||
                            "Diskon Ongkos Kirim"}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          -Rp{shippingDiscount.toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                    {promoDiscount > 0 && (
                      <div className="flex justify-between text-[#b45309] gap-3">
                        <span className="truncate">
                          {resolvedVoucherState.discountLabel ||
                            "Diskon Produk"}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          -Rp{promoDiscount.toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#666]">
                      <span>Biaya Layanan Aplikasi</span>
                      <span className="text-[#222] tabular-nums">
                        Rp{serviceFee.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BARIS CHECKOUT */}
              <div className="fixed md:static bottom-[56px] left-0 right-0 z-30 bg-white border-t border-[#e5e5e5] shadow-[0_-2px_8px_rgba(0,0,0,0.06)] md:shadow-none px-3.5 py-2.5 md:px-6 md:py-4 flex items-center justify-between gap-3">
                <div className="hidden sm:block text-[12.5px] text-[#757575]">
                  Total{" "}
                  <span className="tabular-nums font-medium text-[#222]">
                    {cartItems.length}
                  </span>{" "}
                  jenis produk (
                  <span className="tabular-nums font-medium text-[#222]">
                    {totalUnits}
                  </span>{" "}
                  item)
                  {paymentMethod === "bank" && !paymentProvider && (
                    <span className="block text-amber-700 mt-0.5">
                      Pilih bank tujuan terlebih dahulu
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 md:gap-5 w-full sm:w-auto">
                  <div className="text-left sm:text-right">
                    <div className="text-[11.5px] text-[#666]">
                      Total Pembayaran
                    </div>
                    <div className="text-[18px] md:text-[22px] font-bold text-[#1f1f1f] tabular-nums leading-tight">
                      Rp{grandTotal.toLocaleString("id-ID")}
                    </div>
                    {totalSaved > 0 && (
                      <div className="text-[11px] text-[#2e7d4f] font-medium tabular-nums">
                        Hemat Rp{totalSaved.toLocaleString("id-ID")}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={isCheckoutDisabled}
                    className={`px-6 sm:w-44 h-10 md:h-11 rounded-[4px] text-[13.5px] font-semibold text-white transition-colors flex items-center justify-center shrink-0 ${
                      isCheckoutDisabled
                        ? "bg-[#cfcfcf] cursor-not-allowed"
                        : "bg-[#2e7d4f] hover:bg-[#24663f]"
                    }`}
                  >
                    {checkoutLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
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

      <footer className="bg-white border-t border-[#e5e5e5] mt-8 py-4 px-4 text-center text-[12px] text-[#888]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>
    </div>
  );
}
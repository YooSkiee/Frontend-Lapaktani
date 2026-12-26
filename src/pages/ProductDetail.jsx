import { useState, useEffect, useMemo, useRef } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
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
  X,
  Info,
  Star,
  MessageCircle,
  Minus,
  Plus,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";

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
  const heightClass = size === "xs" ? "h-3.5 max-w-[52px]" : "h-4 max-w-[74px]";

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

function StarRow({ rating = 0, size = "w-3.5 h-3.5" }) {
  const filledCount = Math.round(rating || 0);
  return (
    <span className="inline-flex items-center gap-0.5 shrink-0">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${
            star <= filledCount
              ? "fill-[#f59e0b] text-[#f59e0b]"
              : "fill-[#e5e7eb] text-[#e5e7eb]"
          }`}
        />
      ))}
    </span>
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

  if (distanceKm !== null && distanceKm <= 5) {
    return {
      distanceKm,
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

export default function ProductDetail() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [product, setProduct] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);

  const [reviewsData, setReviewsData] = useState({
    average_rating: 0,
    total_reviews: 0,
    data: [],
  });
  const [reviewFilter, setReviewFilter] = useState("all");

  const [showSellerProducts, setShowSellerProducts] = useState(false);
  const [sellerProducts, setSellerProducts] = useState([]);
  const [loadingSellerProducts, setLoadingSellerProducts] = useState(false);

  const [addingToCart, setAddingToCart] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);

  const [showBuyNowModal, setShowBuyNowModal] = useState(false);
  const [shippingCourier, setShippingCourier] = useState("reguler");
  const [paymentMethod, setPaymentMethod] = useState("tunai");
  const [paymentProvider, setPaymentProvider] = useState("");
  const [buyingNow, setBuyingNow] = useState(false);

  // State Dual-Slot Voucher Pembeli (1 Gratis Ongkir + 1 Potongan Harga)
  const [showVoucherPicker, setShowVoucherPicker] = useState(false);
  const [selectedShippingVoucherCode, setSelectedShippingVoucherCode] =
    useState(null);
  const [selectedDiscountVoucherCode, setSelectedDiscountVoucherCode] =
    useState(null);
  const [completedOrdersCount, setCompletedOrdersCount] = useState(0);
  const [serverPromoData, setServerPromoData] = useState(null);

  const [previewImage, setPreviewImage] = useState(null);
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
      3500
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

  useEffect(() => {
    if (!previewImage && !showBuyNowModal) return;
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        if (previewImage) setPreviewImage(null);
        else if (showBuyNowModal && !buyingNow) setShowBuyNowModal(false);
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [previewImage, showBuyNowModal, buyingNow]);

  const fetchCartCount = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/cart`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCartCount(data.data.length);
      }
    } catch {}
  };

  const fetchProductReviews = async () => {
    try {
      const res = await fetch(`${API_BASE}/products/${id}/reviews`, {
        headers: {
          Accept: "application/json",
        },
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setReviewsData({
          average_rating: result.average_rating || 0,
          total_reviews: result.total_reviews || 0,
          data: Array.isArray(result.data) ? result.data : [],
        });
      }
    } catch (err) {
      console.error("Gagal memuat ulasan produk:", err);
    }
  };

  useEffect(() => {
    setLoading(true);
    setSelectedImageIndex(0);
    const savedQty = Number(searchParams.get("qty"));
    setQuantity(savedQty > 0 ? savedQty : 1);
    setShowSellerProducts(false);
    setSellerProducts([]);
    setAddedSuccess(false);
    setReviewFilter("all");
    window.scrollTo({ top: 0, behavior: "smooth" });

    fetchCartCount();
    fetchProductReviews();

    fetch(`${API_BASE}/products/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    })
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          const prod = result.data;
          setProduct(prod);

          const shop = prod.shop;
          if (
            shop &&
            shop.accept_cod === false &&
            shop.accept_transfer !== false
          ) {
            setPaymentMethod("ewallet");
            setPaymentProvider("GoPay");
          }
        } else {
          showToast("Produk tidak ditemukan!", "error");
          setTimeout(() => navigate("/"), 1500);
        }
      })
      .catch((err) => console.error("Error memuat detail:", err))
      .finally(() => setLoading(false));
  }, [id, token, navigate]);

  useEffect(() => {
    if (!loading && product && searchParams.get("autobuy") === "1") {
      let latestUser = null;
      try {
        latestUser = JSON.parse(localStorage.getItem("user"));
      } catch {}
      if (latestUser?.phone && latestUser?.address) {
        setShowBuyNowModal(true);
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("autobuy");
      nextParams.delete("qty");
      setSearchParams(nextParams, { replace: true });
    }
  }, [loading, product, searchParams, setSearchParams]);

  const maxStock = product?.stock !== undefined ? Number(product.stock) : 99;
  const subtotalDirect = product ? Number(product.price) * quantity : 0;

  const sellerAddress =
    product?.shop?.address ||
    product?.farmer?.address ||
    product?.user?.address ||
    "";
  const buyerCoords =
    user?.latitude && user?.longitude
      ? { lat: user.latitude, lng: user.longitude }
      : null;
  const sellerCoords =
    product?.shop?.latitude && product?.shop?.longitude
      ? { lat: product.shop.latitude, lng: product.shop.longitude }
      : product?.farmer?.latitude && product?.farmer?.longitude
      ? { lat: product.farmer.latitude, lng: product.farmer.longitude }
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
  const shippingCostDirect = activeShippingOption.cost;

  useEffect(() => {
    if (!token || !showBuyNowModal || subtotalDirect <= 0) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        subtotal: String(subtotalDirect),
        shipping_cost: String(shippingCostDirect),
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
    showBuyNowModal,
    subtotalDirect,
    shippingCostDirect,
    selectedShippingVoucherCode,
    selectedDiscountVoucherCode,
  ]);

  const resolvedVoucherState = useMemo(() => {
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
            subtotalDirect,
            shippingCostDirect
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
    serverPromoData,
    completedOrdersCount,
    subtotalDirect,
    shippingCostDirect,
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

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const productImages = (() => {
    if (!product) return [];
    if (Array.isArray(product.images) && product.images.length > 0) {
      return product.images.filter(Boolean);
    }
    return product.image ? [product.image] : [];
  })();

  const activeImage =
    productImages[selectedImageIndex] || productImages[0] || null;

  const sellerUserId =
    product?.farmer_id ||
    product?.user_id ||
    product?.farmer?.id ||
    product?.shop?.user_id;
  const isOwnProduct =
    user && sellerUserId && Number(user.id) === Number(sellerUserId);

  const sellerAvatar =
    product?.shop?.logo ||
    product?.farmer?.avatar ||
    product?.user?.avatar ||
    product?.shop?.user?.avatar;

  const handleChatSeller = () => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (isOwnProduct) {
      showToast("Ini adalah toko/produk kamu sendiri.", "error");
      return;
    }
    if (!sellerUserId) {
      showToast("Akun penjual tidak ditemukan.", "error");
      return;
    }
    navigate(`/chat/${sellerUserId}`);
  };

  const handleToggleSellerProducts = async () => {
    const nextState = !showSellerProducts;
    setShowSellerProducts(nextState);

    if (nextState && sellerProducts.length === 0) {
      setLoadingSellerProducts(true);
      try {
        const response = await fetch(`${API_BASE}/products`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });
        const result = await response.json();
        if (result.success && Array.isArray(result.data)) {
          const otherProducts = result.data.filter(
            (item) =>
              (item.farmer_id || item.user_id) === sellerUserId &&
              item.id !== product.id
          );
          setSellerProducts(otherProducts);
        }
      } catch {
        showToast("Gagal memuat daftar produk penjual.", "error");
      } finally {
        setLoadingSellerProducts(false);
      }
    }
  };

  const handleAddToCartOnly = async () => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (isOwnProduct) {
      showToast("Penjual tidak bisa membeli produknya sendiri!", "error");
      return;
    }

    setAddingToCart(true);
    try {
      const response = await fetch(`${API_BASE}/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify({ product_id: product.id, quantity: quantity }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setAddingToCart(false);
        setAddedSuccess(true);
        fetchCartCount();
        showToast(
          `${quantity} ${product.unit || "pot"} ${
            product.name
          } ditambahkan ke keranjang.`,
          "success"
        );

        setTimeout(() => {
          setAddedSuccess(false);
        }, 2000);
      } else {
        setAddingToCart(false);
        showToast("Gagal menambah ke keranjang: " + data.message, "error");
      }
    } catch {
      setAddingToCart(false);
      showToast("Kesalahan jaringan.", "error");
    }
  };

  const handleOpenBuyNow = () => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (isOwnProduct) {
      showToast("Penjual tidak bisa membeli produknya sendiri!", "error");
      return;
    }
    if (!user?.phone || !user?.address) {
      const returnUrl = `/product/${id}?autobuy=1&qty=${quantity}`;
      localStorage.setItem("postProfileRedirect", returnUrl);
      showToast("Wajib lengkapi No HP dan Alamat di Profil dulu ya!", "error");
      setTimeout(
        () => navigate(`/profile?redirect=${encodeURIComponent(returnUrl)}`),
        1200
      );
      return;
    }
    setSelectedShippingVoucherCode(null);
    setSelectedDiscountVoucherCode(null);
    setShowVoucherPicker(false);
    setShowBuyNowModal(true);
  };

  const handleSelectDirectMethod = (methodId) => {
    setPaymentMethod(methodId);
    if (methodId === "tunai") {
      setPaymentProvider("");
    } else if (methodId === "ewallet") {
      setPaymentProvider("GoPay");
    } else {
      setPaymentProvider("");
    }
  };

  const shippingDiscountDirect = resolvedVoucherState.freeShippingDiscount;
  const promoDiscountDirect = resolvedVoucherState.promoDiscount;
  const netShippingDirect = Math.max(
    0,
    shippingCostDirect - shippingDiscountDirect
  );
  const serviceFeeDirect = 1000;
  const grandTotalDirect = Math.max(
    0,
    subtotalDirect - promoDiscountDirect + netShippingDirect + serviceFeeDirect
  );
  const totalSavedDirect = promoDiscountDirect + shippingDiscountDirect;

  const handleConfirmBuyNow = async () => {
    if (buyingNow) return;
    setBuyingNow(true);

    try {
      const cartRes = await fetch(`${API_BASE}/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify({ product_id: product.id, quantity: quantity }),
      });

      const cartData = await cartRes.json();
      if (!cartRes.ok || !cartData.success) {
        showToast(
          cartData.message || "Gagal menyiapkan keranjang checkout.",
          "error"
        );
        setBuyingNow(false);
        return;
      }

      const resolvedProvider =
        paymentMethod === "tunai"
          ? "Cash"
          : paymentMethod === "ewallet"
          ? `QRIS (${paymentProvider})`
          : paymentProvider;

      const effectiveShippingVoucherCode =
        selectedShippingVoucherCode === "NONE"
          ? "NONE"
          : resolvedVoucherState.activeShippingVoucher?.code || null;

      const effectiveDiscountVoucherCode =
        selectedDiscountVoucherCode === "NONE"
          ? "NONE"
          : resolvedVoucherState.activeDiscountVoucher?.code || null;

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
          shipping_cost: shippingCostDirect,
          distance_km: shippingZone.distanceKm,
          payment_method: paymentMethod,
          payment_provider: resolvedProvider,
          shipping_voucher_code: effectiveShippingVoucherCode,
          discount_voucher_code: effectiveDiscountVoucherCode,
          direct_buy: true,
          product_id: product.id,
          quantity: quantity,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        showToast(data.message || "Gagal memproses pesanan.", "error");
        setBuyingNow(false);
        return;
      }

      setShowBuyNowModal(false);
      setBuyingNow(false);

      if (paymentMethod === "tunai" || !data.snap_token) {
        showToast(data.message || "Pesanan COD berhasil dibuat!", "success");
        setTimeout(() => navigate(`/invoice/${data.order_id}`), 1000);
        return;
      }

      if (!window.snap || typeof window.snap.pay !== "function") {
        showToast(
          "Layanan pembayaran Midtrans belum siap. Mengalihkan ke halaman invoice...",
          "error"
        );
        setTimeout(() => navigate(`/invoice/${data.order_id}`), 1200);
        return;
      }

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
          setTimeout(() => navigate(`/invoice/${data.order_id}`), 1000);
        },
        onPending: function () {
          showToast("Selesaikan pembayaranmu ya.", "success");
          setTimeout(() => navigate(`/invoice/${data.order_id}`), 1000);
        },
        onError: function () {
          showToast(
            "Transaksi gagal! Kamu bisa bayar ulang di halaman invoice.",
            "error"
          );
          setTimeout(() => navigate(`/invoice/${data.order_id}`), 1200);
        },
        onClose: function () {
          showToast(
            "Popup pembayaran ditutup. Pesanan tersimpan di Pesanan Saya.",
            "error"
          );
          setTimeout(() => navigate(`/invoice/${data.order_id}`), 1200);
        },
      });
    } catch (err) {
      console.error("Checkout error:", err);
      showToast("Terjadi kesalahan jaringan saat membuat pesanan.", "error");
      setBuyingNow(false);
    }
  };

  const isCodAllowed = product?.shop ? product.shop.accept_cod ?? true : true;
  const isTransferAllowed = product?.shop
    ? product.shop.accept_transfer ?? true
    : true;
  const isDirectPayDisabled =
    buyingNow ||
    quantity < 1 ||
    quantity > maxStock ||
    (paymentMethod !== "tunai" && !paymentProvider);

  const filteredReviews = reviewsData.data.filter((rev) => {
    if (reviewFilter === "all") return true;
    if (reviewFilter === "with_photo") return Boolean(rev.image);
    return Number(rev.rating) === Number(reviewFilter);
  });

  const photoReviewCount = reviewsData.data.filter((r) =>
    Boolean(r.image)
  ).length;

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8] p-3.5 md:p-6";
  const sectionTitle =
    "bg-[#f7f7f7] px-3.5 md:px-4 py-2 text-[14px] font-semibold text-[#222] rounded-[2px] mb-3.5";
  const filterBtn = (active) =>
    `px-3 md:px-3.5 py-1.5 text-[12px] rounded-[4px] border transition-colors ${
      active
        ? "border-[#2e7d4f] bg-[#eef6f1] text-[#2e7d4f] font-medium"
        : "border-[#dcdcdc] bg-white text-[#444] hover:border-[#2e7d4f]"
    }`;
  const qtyBtn =
    "w-7 h-7 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] disabled:opacity-40 transition-colors";
  const logoBoxBtn = (active) =>
    `h-10 px-3 rounded-[4px] border flex items-center justify-center transition-colors ${
      active
        ? "border-[#2e7d4f] bg-[#f4faf6]"
        : "border-[#e0e0e0] bg-white hover:border-[#2e7d4f]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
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

      {/* HEADER (seragam dengan Navbar.jsx) */}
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
            <span className="text-[15px] md:text-[16px] text-white md:text-white/90 truncate">
              {product?.name || "Detail Produk"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isLoggedIn && (
              <div className="md:hidden">
                <NotificationBell />
              </div>
            )}
            <Link
              to={isLoggedIn ? "/cart" : "/login"}
              className="relative p-1.5 hover:opacity-80 transition-opacity"
              title="Lihat Keranjang"
              aria-label="Lihat Keranjang"
            >
              <ShoppingCart className="w-6 h-6" strokeWidth={1.8} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-white text-[#2e7d4f] text-[10px] font-bold tabular-nums min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-sm">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-2.5 md:px-4 pt-3 md:pt-4">
        {/* BREADCRUMB */}
        <nav className="flex items-center gap-1.5 text-[12px] text-[#888] mb-3 overflow-x-auto whitespace-nowrap">
          <Link to="/" className="text-[#2e7d4f] hover:underline">
            KebunKita
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#b0b0b0] shrink-0" />
          <span className="text-[#2e7d4f]">
            {product?.category?.name || "Bunga"}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-[#b0b0b0] shrink-0" />
          <span className="text-[#555] truncate">
            {product?.name || "Memuat..."}
          </span>
        </nav>

        {loading ? (
          <div className="bg-white rounded-[4px] border border-[#e8e8e8] p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-8 animate-pulse">
            <div className="md:col-span-5 aspect-square bg-[#eaeaea] rounded-[4px]" />
            <div className="md:col-span-7 space-y-4">
              <div className="h-7 bg-[#eaeaea] rounded w-2/3" />
              <div className="h-14 bg-[#eaeaea] rounded w-full" />
              <div className="h-10 bg-[#eaeaea] rounded w-1/3" />
              <div className="h-11 bg-[#eaeaea] rounded w-1/2 mt-6" />
            </div>
          </div>
        ) : !product ? null : (
          <div className="space-y-3">
            {/* KARTU UTAMA PRODUK */}
            <div
              className={`${card} grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8`}
            >
              {/* Galeri Foto */}
              <div className="md:col-span-5 space-y-2.5">
                <div className="relative w-full aspect-square bg-[#f2f2f2] rounded-[4px] overflow-hidden border border-[#e8e8e8]">
                  {activeImage ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImage(`${STORAGE_URL}/${activeImage}`)}
                      className="block w-full h-full cursor-zoom-in"
                      title="Klik untuk memperbesar foto"
                    >
                      <img
                        src={`${STORAGE_URL}/${activeImage}`}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#999] text-[12.5px]">
                      Tanpa foto
                    </div>
                  )}

                  {productImages.length > 1 && (
                    <span className="pointer-events-none absolute bottom-2.5 right-2.5 bg-black/60 text-white text-[11px] tabular-nums px-2 py-0.5 rounded-[3px]">
                      {selectedImageIndex + 1} / {productImages.length}
                    </span>
                  )}
                </div>

                {productImages.length > 1 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {productImages.map((imgPath, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`aspect-square rounded-[4px] overflow-hidden border-2 transition-colors bg-[#f2f2f2] ${
                          selectedImageIndex === idx
                            ? "border-[#2e7d4f]"
                            : "border-transparent opacity-75 hover:opacity-100 hover:border-[#d0d0d0]"
                        }`}
                      >
                        <img
                          src={`${STORAGE_URL}/${imgPath}`}
                          alt={`${product.name} ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Info & Aksi Pembelian */}
              <div className="md:col-span-7 flex flex-col">
                <div className="mb-1.5">
                  <span className="inline-block text-[11.5px] font-medium text-[#2e7d4f] bg-[#eef6f1] border border-[#cde3d5] px-2 py-0.5 rounded-[3px]">
                    {product.category?.name || "Bunga"}
                  </span>
                </div>

                <h1 className="text-[19px] md:text-[22px] font-semibold text-[#1f1f1f] leading-snug mb-2">
                  {product.name}
                </h1>

                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12.5px] text-[#757575] pb-3.5 border-b border-[#efefef]">
                  <a
                    href="#ulasan-produk"
                    className="inline-flex items-center gap-1.5 hover:opacity-80"
                  >
                    {reviewsData.average_rating > 0 ? (
                      <>
                        <span className="text-[#1f1f1f] font-semibold tabular-nums underline decoration-[#f59e0b]">
                          {Number(reviewsData.average_rating).toFixed(1)}
                        </span>
                        <StarRow rating={reviewsData.average_rating} />
                      </>
                    ) : (
                      <span>Belum ada rating</span>
                    )}
                  </a>
                  <span className="text-[#dcdcdc]">|</span>
                  <a
                    href="#ulasan-produk"
                    className="hover:text-[#2e7d4f] tabular-nums"
                  >
                    <span className="font-medium text-[#222]">
                      {reviewsData.total_reviews}
                    </span>{" "}
                    Penilaian
                  </a>
                  {product.stock !== undefined && (
                    <>
                      <span className="text-[#dcdcdc]">|</span>
                      <span className="tabular-nums">
                        Stok{" "}
                        <span className="font-medium text-[#222]">
                          {product.stock}
                        </span>{" "}
                        {product.unit || "pot"}
                      </span>
                    </>
                  )}
                </div>

                {/* Blok Harga */}
                <div className="bg-[#f8f8f8] border border-[#efefef] px-4 md:px-5 py-3.5 my-4 rounded-[4px] flex items-baseline gap-1.5">
                  <span className="text-[26px] md:text-[28px] font-bold text-[#1f1f1f] tabular-nums tracking-tight">
                    Rp{Number(product.price).toLocaleString("id-ID")}
                  </span>
                  <span className="text-[13px] text-[#757575]">
                    / {product.unit || "pot"}
                  </span>
                </div>

                {/* Atribut singkat */}
                <div className="space-y-3.5 text-[13px] md:text-[13.5px] mb-5">
                  <div className="grid grid-cols-12 items-start gap-2">
                    <span className="col-span-3 text-[#757575]">
                      Pengiriman
                    </span>
                    <span className="col-span-9 text-[#333]">
                      Dikemas aman dan dikirim langsung dari kebun penjual
                    </span>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-3 text-[#757575]">Satuan</span>
                    <span className="col-span-9">
                      <span className="inline-block px-3 py-1 border border-[#2e7d4f] text-[#2e7d4f] bg-[#f4faf6] text-[12.5px] font-medium rounded-[4px]">
                        Per {product.unit || "pot"}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2 pt-1">
                    <span className="col-span-3 text-[#757575]">Kuantitas</span>
                    <div className="col-span-9 flex flex-wrap items-center gap-3.5">
                      <div className="inline-flex items-center border border-[#d4d4d4] rounded-[4px] overflow-hidden bg-white">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={maxStock <= 0 || quantity <= 1}
                          className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] disabled:opacity-40 border-r border-[#d4d4d4]"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={maxStock}
                          disabled={maxStock <= 0}
                          value={quantity}
                          onChange={(e) => {
                            const val = Math.max(
                              1,
                              Math.min(maxStock, Number(e.target.value) || 1)
                            );
                            setQuantity(val);
                          }}
                          className="w-12 h-8 text-center text-[13.5px] font-medium tabular-nums text-[#222] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(maxStock, q + 1))
                          }
                          disabled={maxStock <= 0 || quantity >= maxStock}
                          className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] disabled:opacity-40 border-l border-[#d4d4d4]"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {product.stock !== undefined && (
                        <span
                          className={`text-[12px] tabular-nums ${
                            maxStock <= 0
                              ? "text-red-600 font-medium"
                              : maxStock <= 5
                              ? "text-amber-700 font-medium"
                              : "text-[#757575]"
                          }`}
                        >
                          {maxStock <= 0
                            ? "Stok habis"
                            : `Tersisa ${product.stock} ${
                                product.unit || "pot"
                              }`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tombol Aksi Desktop */}
                <div className="hidden md:flex mt-auto pt-2 flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleAddToCartOnly}
                    disabled={addingToCart || maxStock <= 0}
                    className={`flex-1 h-11 px-5 border text-[13.5px] font-medium rounded-[4px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      addedSuccess
                        ? "bg-[#dceee2] border-[#2e7d4f] text-[#1f5c39]"
                        : "bg-[#eef6f1] hover:bg-[#e1efe6] text-[#2e7d4f] border-[#2e7d4f]"
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4" strokeWidth={2} />
                    {addedSuccess
                      ? "Masuk Keranjang"
                      : addingToCart
                      ? "Menambahkan..."
                      : "Masukkan Keranjang"}
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenBuyNow}
                    disabled={maxStock <= 0}
                    className="flex-1 h-11 px-5 bg-[#2e7d4f] hover:bg-[#24663f] text-white text-[13.5px] font-semibold rounded-[4px] flex items-center justify-center transition-colors disabled:bg-[#cfcfcf] disabled:cursor-not-allowed"
                  >
                    {maxStock <= 0 ? "Stok Habis" : "Beli Sekarang"}
                  </button>
                </div>
              </div>
            </div>

            {/* KARTU PENJUAL */}
            <div className={card}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <Link
                  to={sellerUserId ? `/shop/${sellerUserId}` : "#"}
                  className="flex items-center gap-3 md:gap-3.5 group min-w-0"
                >
                  {sellerAvatar ? (
                    <img
                      src={`${STORAGE_URL}/${sellerAvatar}`}
                      alt={
                        product.shop?.shop_name ||
                        product.farmer?.name ||
                        "Toko"
                      }
                      className="w-12 h-12 md:w-14 md:h-14 rounded-full object-cover border border-[#e5e5e5] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#eef6f1] border border-[#d6e9dc] text-[#2e7d4f] flex items-center justify-center text-[18px] font-bold shrink-0">
                      {(product.shop?.shop_name || product.farmer?.name || "P")
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-[#222] group-hover:text-[#2e7d4f] transition-colors text-[14.5px] truncate">
                      {product.shop?.shop_name ||
                        product.farmer?.name ||
                        "Penjual KebunKita"}
                    </div>
                    <div className="text-[12px] text-[#757575] mt-0.5 truncate">
                      {product.farmer?.name
                        ? `Penjual: ${product.farmer.name}`
                        : "Kebun Lokal Terverifikasi"}
                    </div>
                  </div>
                </Link>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  {!isOwnProduct && (
                    <button
                      type="button"
                      onClick={handleChatSeller}
                      className="px-3.5 py-2 bg-[#eef6f1] hover:bg-[#e1efe6] border border-[#2e7d4f] text-[#2e7d4f] text-[12.5px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat Penjual
                    </button>
                  )}

                  {sellerUserId && (
                    <Link
                      to={`/shop/${sellerUserId}`}
                      className={`px-3.5 py-2 border border-[#dcdcdc] hover:border-[#2e7d4f] text-[#333] hover:text-[#2e7d4f] text-[12.5px] font-medium rounded-[4px] transition-colors flex items-center justify-center gap-1.5 ${
                        isOwnProduct ? "col-span-2" : ""
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>Kunjungi Toko</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleSellerProducts}
                    className={`col-span-2 sm:col-span-1 px-3.5 py-2 border text-[12.5px] font-medium rounded-[4px] transition-colors flex items-center justify-center gap-1.5 ${
                      showSellerProducts
                        ? "bg-[#2e7d4f] border-[#2e7d4f] text-white"
                        : "border-[#dcdcdc] hover:border-[#2e7d4f] text-[#333] hover:text-[#2e7d4f]"
                    }`}
                  >
                    <span>
                      {showSellerProducts ? "Tutup Etalase" : "Produk Lainnya"}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        showSellerProducts ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              {showSellerProducts && (
                <div className="mt-4 pt-4 border-t border-[#efefef]">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[13.5px] font-semibold text-[#333]">
                      Produk Lain dari{" "}
                      {product.shop?.shop_name ||
                        product.farmer?.name ||
                        "Penjual Ini"}
                    </h3>
                    {!loadingSellerProducts && (
                      <span className="text-[12px] text-[#888] tabular-nums">
                        {sellerProducts.length} produk lainnya
                      </span>
                    )}
                  </div>

                  {loadingSellerProducts ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 animate-pulse">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <div
                          key={n}
                          className="border border-[#e8e8e8] rounded-[4px] overflow-hidden"
                        >
                          <div className="aspect-square bg-[#eaeaea]" />
                          <div className="p-2.5 space-y-2">
                            <div className="h-3 bg-[#eaeaea] rounded w-3/4" />
                            <div className="h-3.5 bg-[#eaeaea] rounded w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : sellerProducts.length === 0 ? (
                    <div className="bg-[#f8f8f8] py-8 text-center rounded-[4px] text-[13px] text-[#757575]">
                      Penjual ini belum memiliki produk lain selain{" "}
                      {product.name}.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                      {sellerProducts.map((item) => (
                        <Link
                          key={item.id}
                          to={`/product/${item.id}`}
                          className="bg-white border border-[#e8e8e8] hover:border-[#2e7d4f]/70 hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] rounded-[4px] overflow-hidden flex flex-col transition-all"
                        >
                          <div className="aspect-square bg-[#f2f2f2] overflow-hidden">
                            {item.image ? (
                              <img
                                src={`${STORAGE_URL}/${item.image}`}
                                alt={item.name}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#999] text-[11px]">
                                Tanpa Foto
                              </div>
                            )}
                          </div>

                          <div className="p-2.5 flex-1 flex flex-col justify-between min-w-0">
                            <div className="text-[12.5px] text-[#222] line-clamp-2 leading-[1.35] mb-1.5">
                              {item.name}
                            </div>
                            <div className="flex items-baseline justify-between gap-1 min-w-0">
                              <span className="text-[#1f1f1f] font-bold text-[13.5px] tabular-nums truncate">
                                Rp{Number(item.price).toLocaleString("id-ID")}
                              </span>
                              {item.stock !== undefined && (
                                <span className="text-[11px] text-[#888] tabular-nums shrink-0">
                                  Stok {item.stock}
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* SPESIFIKASI & DESKRIPSI */}
            <div className={`${card} space-y-5`}>
              <div>
                <h2 className={sectionTitle}>Spesifikasi Produk</h2>
                <div className="px-3.5 md:px-4 space-y-2.5 text-[13px] md:text-[13.5px]">
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 sm:col-span-3 text-[#757575]">
                      Kategori
                    </span>
                    <span className="col-span-8 sm:col-span-9 text-[#2e7d4f] font-medium">
                      {product.category?.name || "Bunga"}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 sm:col-span-3 text-[#757575]">
                      Satuan Jual
                    </span>
                    <span className="col-span-8 sm:col-span-9 text-[#333]">
                      Per {product.unit || "pot"}
                    </span>
                  </div>
                  {product.stock !== undefined && (
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 sm:col-span-3 text-[#757575]">
                        Stok
                      </span>
                      <span className="col-span-8 sm:col-span-9 text-[#333] tabular-nums">
                        {product.stock} {product.unit || "pot"}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h2 className={sectionTitle}>Deskripsi Produk</h2>
                <p className="px-3.5 md:px-4 text-[13px] md:text-[13.5px] text-[#333] leading-relaxed whitespace-pre-line">
                  {product.description || "Belum ada deskripsi produk."}
                </p>
              </div>
            </div>

            {/* PENILAIAN & ULASAN */}
            <div id="ulasan-produk" className={`${card} space-y-4`}>
              <h2 className="text-[15px] font-semibold text-[#222]">
                Penilaian Produk
              </h2>

              <div className="bg-[#f8f8f8] border border-[#ebebeb] rounded-[4px] p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
                <div className="text-center md:text-left shrink-0 md:pr-6 md:border-r md:border-[#e2e2e2]">
                  <div className="flex items-baseline justify-center md:justify-start gap-1">
                    <span className="text-[30px] md:text-[32px] font-bold text-[#1f1f1f] tabular-nums leading-none">
                      {reviewsData.average_rating > 0
                        ? Number(reviewsData.average_rating).toFixed(1)
                        : "0.0"}
                    </span>
                    <span className="text-[13px] text-[#757575]">/ 5</span>
                  </div>
                  <div className="mt-1.5 flex justify-center md:justify-start">
                    <StarRow
                      rating={reviewsData.average_rating}
                      size="w-4 h-4"
                    />
                  </div>
                  <div className="text-[12px] text-[#757575] tabular-nums mt-1">
                    {reviewsData.total_reviews} ulasan pembeli
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewFilter("all")}
                    className={filterBtn(reviewFilter === "all")}
                  >
                    Semua ({reviewsData.total_reviews})
                  </button>

                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviewsData.data.filter(
                      (r) => Number(r.rating) === star
                    ).length;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewFilter(star)}
                        className={filterBtn(reviewFilter === star)}
                      >
                        {star} Bintang ({count})
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setReviewFilter("with_photo")}
                    className={filterBtn(reviewFilter === "with_photo")}
                  >
                    Dengan Foto ({photoReviewCount})
                  </button>
                </div>
              </div>

              {filteredReviews.length === 0 ? (
                <div className="py-10 text-center space-y-1">
                  <p className="text-[13.5px] text-[#444]">
                    {reviewsData.total_reviews === 0
                      ? "Belum ada penilaian untuk produk ini."
                      : "Tidak ada ulasan untuk filter bintang ini."}
                  </p>
                  {reviewsData.total_reviews === 0 && (
                    <p className="text-[12px] text-[#888]">
                      Beli produk ini dan selesaikan pesanan untuk menjadi
                      pengulas pertama.
                    </p>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[#f0f0f0]">
                  {filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="py-4 first:pt-1 last:pb-1 flex items-start gap-3"
                    >
                      {rev.user?.avatar ? (
                        <img
                          src={`${STORAGE_URL}/${rev.user.avatar}`}
                          alt={rev.user?.name}
                          className="w-9 h-9 rounded-full object-cover border border-[#ececec] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#eef6f1] text-[#2e7d4f] font-semibold text-[13.5px] flex items-center justify-center shrink-0">
                          {(rev.user?.name || "P").charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="text-[13px] font-medium text-[#222]">
                          {rev.user?.name || "Pembeli KebunKita"}
                        </div>

                        <div className="flex items-center gap-2">
                          <StarRow rating={rev.rating} size="w-3 h-3" />
                          {rev.created_at && (
                            <span className="text-[11.5px] text-[#888]">
                              {new Date(rev.created_at).toLocaleDateString(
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
                          )}
                        </div>

                        {rev.comment && (
                          <p className="text-[13px] md:text-[13.5px] text-[#333] leading-relaxed pt-1 whitespace-pre-line">
                            {rev.comment}
                          </p>
                        )}

                        {rev.image && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage(`${STORAGE_URL}/${rev.image}`)
                            }
                            className="inline-block pt-1.5 cursor-zoom-in"
                            title="Klik untuk memperbesar foto ulasan"
                          >
                            <img
                              src={`${STORAGE_URL}/${rev.image}`}
                              alt="Foto Ulasan Pembeli"
                              className="w-20 h-20 md:w-24 md:h-24 object-cover rounded-[4px] border border-[#e8e8e8] hover:opacity-90"
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#e5e5e5] mt-8 py-4 pb-20 md:pb-4 px-4 text-center text-[12px] text-[#888]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      {/* BAR AKSI BAWAH (MOBILE) */}
      {!loading && product && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#e5e5e5] flex items-stretch h-14">
          <button
            type="button"
            onClick={handleChatSeller}
            className="w-20 flex flex-col items-center justify-center gap-0.5 border-r border-[#e5e5e5] text-[#2e7d4f] text-[11px] font-medium active:bg-[#eef6f1] shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat</span>
          </button>

          <button
            type="button"
            onClick={handleAddToCartOnly}
            disabled={addingToCart || maxStock <= 0}
            className={`flex-1 flex items-center justify-center border-r border-[#e5e5e5] text-[13px] font-medium transition-colors disabled:opacity-50 ${
              addedSuccess
                ? "bg-[#dceee2] text-[#1f5c39]"
                : "bg-[#eef6f1] text-[#2e7d4f] active:bg-[#e1efe6]"
            }`}
          >
            {addedSuccess
              ? "Masuk Keranjang"
              : addingToCart
              ? "Menambah..."
              : "+ Keranjang"}
          </button>

          <button
            type="button"
            onClick={handleOpenBuyNow}
            disabled={maxStock <= 0}
            className="flex-1 bg-[#2e7d4f] active:bg-[#24663f] text-white text-[13px] font-semibold flex items-center justify-center disabled:bg-[#cfcfcf]"
          >
            {maxStock <= 0 ? "Stok Habis" : "Beli Sekarang"}
          </button>
        </div>
      )}

      {/* MODAL PREVIEW FOTO (Produk & Ulasan) */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            aria-label="Tutup foto"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={previewImage}
            alt="Preview"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] object-contain rounded-[4px]"
          />
        </div>
      )}

      {/* MODAL CHECKOUT BELI LANGSUNG */}
      {showBuyNowModal && product && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => !buyingNow && setShowBuyNowModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#f5f5f5] w-full max-w-[560px] rounded-t-[6px] sm:rounded-[6px] shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            {/* Header Modal */}
            <div className="bg-white px-5 py-3.5 border-b border-[#e8e8e8] flex items-center justify-between shrink-0">
              <h3 className="font-semibold text-[15.5px] text-[#222]">
                Checkout Pesanan
              </h3>
              <button
                type="button"
                onClick={() => !buyingNow && setShowBuyNowModal(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-[4px] hover:bg-[#f2f2f2] text-[#666] hover:text-[#222] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Scrollable */}
            <div className="overflow-y-auto space-y-2.5 p-2.5 sm:p-3.5">
              {/* 1. Alamat Pengiriman */}
              <div className="bg-white rounded-[4px] border border-[#e8e8e8] overflow-hidden">
                <div
                  className="h-[3px] w-full"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(45deg, #2e7d4f, #2e7d4f 16px, transparent 16px, transparent 22px, #d97706 22px, #d97706 38px, transparent 38px, transparent 44px)",
                  }}
                />
                <div className="p-3.5 sm:p-4">
                  <div className="flex items-center gap-1.5 text-[#2e7d4f] text-[13px] font-semibold mb-1.5">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>Alamat Pengiriman</span>
                  </div>
                  <div className="pl-[22px] text-[13px] space-y-0.5">
                    <div className="font-semibold text-[#222]">
                      {user?.name}{" "}
                      <span className="font-normal text-[#666] tabular-nums">
                        | {user?.phone}
                      </span>
                    </div>
                    <p className="text-[#555] leading-relaxed text-[12.5px]">
                      {user?.address}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. Produk Dipesan */}
              <div className="bg-white rounded-[4px] border border-[#e8e8e8] p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between text-[12px] pb-2.5 border-b border-[#f0f0f0]">
                  <div className="flex items-center gap-1.5 font-medium text-[#222] min-w-0">
                    <Store className="w-3.5 h-3.5 text-[#2e7d4f] shrink-0" />
                    <span className="truncate">
                      {product.shop?.shop_name ||
                        product.farmer?.name ||
                        "KebunKita Official"}
                    </span>
                  </div>
                  <span className="text-[#888] tabular-nums shrink-0">
                    Stok: {maxStock} {product.unit || "pot"}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  {product.image ? (
                    <img
                      src={`${STORAGE_URL}/${product.image}`}
                      alt={product.name}
                      className="w-16 h-16 rounded-[4px] object-cover border border-[#e8e8e8] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-[#f2f2f2] rounded-[4px] shrink-0" />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-medium text-[#222] line-clamp-2 leading-snug">
                      {product.name}
                    </div>
                    <div className="text-[11.5px] text-[#888] mt-0.5">
                      Satuan: Per {product.unit || "pot"}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2.5">
                      <span className="text-[14px] font-bold text-[#1f1f1f] tabular-nums">
                        Rp{Number(product.price).toLocaleString("id-ID")}
                      </span>

                      <div className="flex items-center border border-[#d4d4d4] rounded-[4px] bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={buyingNow || quantity <= 1}
                          className={`${qtyBtn} border-r border-[#d4d4d4]`}
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={maxStock}
                          value={quantity}
                          disabled={buyingNow}
                          onChange={(e) => {
                            const val = Math.max(
                              1,
                              Math.min(maxStock, Number(e.target.value) || 1)
                            );
                            setQuantity(val);
                          }}
                          className="w-10 h-7 text-center text-[13px] tabular-nums text-[#222] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(maxStock, q + 1))
                          }
                          disabled={buyingNow || quantity >= maxStock}
                          className={`${qtyBtn} border-l border-[#d4d4d4]`}
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Opsi Pengiriman */}
              <div className="bg-white rounded-[4px] border border-[#e8e8e8] p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[#222]">
                    Opsi Pengiriman
                  </span>
                  <span className="text-[11px] text-[#2e7d4f]">
                    Gratis Ongkir Rp10rb min. Rp150rb
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {shippingZone.options.map((opt) => {
                    const isSelected = activeShippingOption.code === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setShippingCourier(opt.code)}
                        className={`p-3 rounded-[4px] border text-left transition-colors flex items-start justify-between gap-2 ${
                          isSelected
                            ? "border-[#2e7d4f] bg-[#f4faf6]"
                            : "border-[#e2e2e2] bg-white hover:border-[#2e7d4f]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-[13px] font-medium truncate ${
                              isSelected ? "text-[#2e7d4f]" : "text-[#222]"
                            }`}
                          >
                            {opt.name}
                          </div>
                          <div className="text-[11px] text-[#777] mt-0.5">
                            {opt.eta}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[13px] font-semibold text-[#222] tabular-nums">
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

              {/* 4. VOUCHER (Dual-Slot) */}
              <div className="bg-white rounded-[4px] border border-[#e8e8e8] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowVoucherPicker((prev) => !prev)}
                  className="w-full px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2 hover:bg-[#fafafa] transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <Ticket className="w-4 h-4 text-[#2e7d4f] shrink-0" />
                    <span className="text-[13px] font-semibold text-[#222]">
                      Voucher KebunKita
                    </span>
                  </div>

                  <div className="flex items-center justify-end flex-wrap gap-1.5 min-w-0">
                    {resolvedVoucherState.activeShippingVoucher ||
                    resolvedVoucherState.activeDiscountVoucher ? (
                      <>
                        {resolvedVoucherState.activeShippingVoucher && (
                          <VoucherTicketBadge
                            text={`Gratis Ongkir (-Rp${shippingDiscountDirect.toLocaleString(
                              "id-ID"
                            )})`}
                            variant="green"
                          />
                        )}
                        {resolvedVoucherState.activeDiscountVoucher && (
                          <VoucherTicketBadge
                            text={`${
                              resolvedVoucherState.activeDiscountVoucher
                                .badge || "Diskon"
                            } (-Rp${promoDiscountDirect.toLocaleString(
                              "id-ID"
                            )})`}
                            variant="amber"
                          />
                        )}
                      </>
                    ) : resolvedVoucherState.eligibleVouchers.length > 0 ? (
                      <span className="text-[12px] text-[#2e7d4f] font-medium">
                        {resolvedVoucherState.eligibleVouchers.length} Voucher
                        Tersedia
                      </span>
                    ) : (
                      <span className="text-[12px] text-[#888]">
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
                  <div className="px-3.5 sm:px-4 pb-3.5 pt-2.5 border-t border-[#f0f0f0] bg-[#f5f5f5] space-y-3">
                    {resolvedVoucherState.eligibleVouchers.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11.5px] font-semibold text-[#2e7d4f]">
                            Voucher Dapat Digunakan (
                            {resolvedVoucherState.eligibleVouchers.length})
                          </span>
                          <span className="text-[10.5px] text-[#777]">
                            Bisa gabung 1 Gratis Ongkir + 1 Diskon
                          </span>
                        </div>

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
                    )}

                    {resolvedVoucherState.ineligibleVouchers.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[12px] font-semibold text-[#555]">
                          Voucher Tidak Berlaku
                        </div>
                        {resolvedVoucherState.ineligibleVouchers.map((v) => (
                          <VoucherTicketCard
                            key={v.code}
                            voucher={v}
                            selected={false}
                            onSelect={() => {}}
                          />
                        ))}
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
                        className={`w-full px-2.5 py-2 rounded-[4px] border text-[12px] text-center transition-colors ${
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

              {/* 5. Metode Pembayaran */}
              <div className="bg-white rounded-[4px] border border-[#e8e8e8] p-3.5 sm:p-4 space-y-3">
                <div className="text-[13px] font-semibold text-[#222]">
                  Metode Pembayaran
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "tunai", label: "COD", enabled: isCodAllowed },
                    {
                      id: "bank",
                      label: "Virtual Account",
                      enabled: isTransferAllowed,
                    },
                    {
                      id: "ewallet",
                      label: "QRIS",
                      enabled: isTransferAllowed,
                      icon: "QRIS",
                    },
                  ].map((m) => {
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!m.enabled}
                        onClick={() => handleSelectDirectMethod(m.id)}
                        className={`h-10 px-2 text-[12px] sm:text-[13px] rounded-[4px] border transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          !m.enabled
                            ? "border-[#e8e8e8] bg-[#f7f7f7] text-[#aaa] cursor-not-allowed line-through"
                            : active
                            ? "border-[#2e7d4f] bg-[#f4faf6] text-[#2e7d4f] font-semibold"
                            : "border-[#e0e0e0] bg-white text-[#444] hover:border-[#2e7d4f]"
                        }`}
                      >
                        {m.icon && <PaymentLogo provider={m.icon} size="xs" />}
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === "bank" && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
                    {["BRI", "BCA", "Mandiri", "BSI"].map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        title={bank}
                        onClick={() => setPaymentProvider(bank)}
                        className={logoBoxBtn(paymentProvider === bank)}
                      >
                        <PaymentLogo provider={bank} />
                      </button>
                    ))}
                  </div>
                )}

                {paymentMethod === "ewallet" && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
                    {["GoPay", "DANA", "OVO", "ShopeePay"].map((wallet) => (
                      <button
                        key={wallet}
                        type="button"
                        title={wallet}
                        onClick={() => setPaymentProvider(wallet)}
                        className={logoBoxBtn(paymentProvider === wallet)}
                      >
                        <PaymentLogo provider={wallet} />
                      </button>
                    ))}
                  </div>
                )}

                {paymentMethod !== "tunai" && (
                  <p className="text-[11px] text-[#757575] leading-relaxed">
                    Dana ditampung aman oleh sistem rekening bersama{" "}
                    <span className="font-medium text-[#2e7d4f]">
                      KebunKita
                    </span>{" "}
                    dan diteruskan ke penjual setelah pesanan diterima.
                  </p>
                )}
              </div>

              {/* 6. Rincian Pembayaran */}
              <div className="bg-white rounded-[4px] border border-[#e8e8e8] p-3.5 sm:p-4 space-y-2 text-[12.5px]">
                <div className="text-[13px] font-semibold text-[#222] pb-1.5 border-b border-[#f0f0f0]">
                  Rincian Pembayaran
                </div>

                <div className="flex justify-between text-[#666]">
                  <span>
                    Subtotal untuk Produk ({quantity} {product.unit || "pot"})
                  </span>
                  <span className="text-[#222] tabular-nums">
                    Rp{subtotalDirect.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="flex justify-between text-[#666]">
                  <span>Subtotal Pengiriman ({activeShippingOption.name})</span>
                  <span className="text-[#222] tabular-nums">
                    Rp{shippingCostDirect.toLocaleString("id-ID")}
                  </span>
                </div>

                {shippingDiscountDirect > 0 && (
                  <div className="flex justify-between text-[#2e7d4f] gap-3">
                    <span className="truncate">
                      {resolvedVoucherState.shippingLabel ||
                        "Diskon Ongkos Kirim"}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      -Rp{shippingDiscountDirect.toLocaleString("id-ID")}
                    </span>
                  </div>
                )}

                {promoDiscountDirect > 0 && (
                  <div className="flex justify-between text-[#b45309] gap-3">
                    <span className="truncate">
                      {resolvedVoucherState.discountLabel || "Diskon Produk"}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      -Rp{promoDiscountDirect.toLocaleString("id-ID")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-[#666]">
                  <span>Biaya Layanan</span>
                  <span className="text-[#222] tabular-nums">
                    Rp{serviceFeeDirect.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="pt-2 border-t border-[#f0f0f0] flex justify-between items-center font-semibold text-[13.5px]">
                  <span className="text-[#222]">Total Pembayaran</span>
                  <span className="text-[#1f1f1f] tabular-nums">
                    Rp{grandTotalDirect.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Sticky */}
            <div className="bg-white px-4 sm:px-5 py-3 border-t border-[#e5e5e5] flex items-center justify-end gap-4 shrink-0">
              <div className="text-right">
                <div className="text-[11.5px] text-[#666]">
                  Total Pembayaran
                </div>
                <div className="text-[19px] font-bold text-[#1f1f1f] tabular-nums leading-tight">
                  Rp{grandTotalDirect.toLocaleString("id-ID")}
                </div>
                {totalSavedDirect > 0 && (
                  <div className="text-[11px] text-[#2e7d4f] font-medium tabular-nums">
                    Hemat Rp{totalSavedDirect.toLocaleString("id-ID")}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleConfirmBuyNow}
                disabled={isDirectPayDisabled}
                className={`px-7 h-10 rounded-[4px] text-[13.5px] font-semibold text-white transition-colors shrink-0 ${
                  isDirectPayDisabled
                    ? "bg-[#cfcfcf] cursor-not-allowed"
                    : "bg-[#2e7d4f] hover:bg-[#24663f]"
                }`}
              >
                {buyingNow ? "Memproses..." : "Buat Pesanan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
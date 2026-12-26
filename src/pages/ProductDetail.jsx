import { useState, useEffect, useMemo } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import NotificationBell from "../components/NotificationBell";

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

/**
 * Badge tiket bergerigi kecil di baris Voucher
 */
function VoucherTicketBadge({ text, variant = "green" }) {
  const isGreen = variant === "green";
  const borderColor = isGreen
    ? "border-[#2e7d4f] text-[#2e7d4f] bg-[#f4faf6]"
    : "border-[#c2336f] text-[#c2336f] bg-[#fdf2f7]";
  const notchBorder = isGreen ? "border-[#2e7d4f]" : "border-[#c2336f]";

  return (
    <span
      className={`relative inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border rounded-[2px] ${borderColor}`}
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
      : "bg-[#c2336f]"
    : isFreeShip
    ? "bg-[#a9ceb8]"
    : "bg-[#e3b5c9]";

  return (
    <div
      onClick={() => eligible && onSelect()}
      role={eligible ? "button" : undefined}
      tabIndex={eligible ? 0 : -1}
      className={`relative rounded-[3px] border overflow-hidden transition-all ${
        eligible
          ? selected
            ? isFreeShip
              ? "border-[#2e7d4f] bg-[#f4faf6] cursor-pointer shadow-xs"
              : "border-[#c2336f] bg-[#fdf4f8] cursor-pointer shadow-xs"
            : "border-[#e4e4e4] bg-white hover:border-[#2e7d4f] cursor-pointer"
          : "border-[#ececec] bg-white opacity-70 cursor-not-allowed select-none"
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
            <svg
              className="w-6 h-6 mb-1 opacity-95"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 7h11v8H3V7zm11 3h3.5L21 13v2h-7v-5z"
              />
              <circle cx="7" cy="16.5" r="1.5" />
              <circle cx="17.5" cy="16.5" r="1.5" />
            </svg>
          ) : (
            <svg
              className="w-6 h-6 mb-1 opacity-95"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 7a2 2 0 012-2h12a2 2 0 012 2v2.5a2.5 2.5 0 000 5V17a2 2 0 01-2 2H6a2 2 0 01-2-2v-2.5a2.5 2.5 0 000-5V7z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="2 2"
                d="M10 5v14"
              />
            </svg>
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
                      : "border-[#c2336f] text-[#c2336f] bg-[#fdf2f7]"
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
                  ? "border-[#c2336f] bg-[#c2336f]"
                  : "border-[#bfbfbf] bg-white"
              }`}
            >
              {eligible && selected && (
                <svg
                  className="w-3 h-3 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </span>
          )}
        </div>
      </div>

      {!eligible && voucher.ineligible_reason && (
        <div className="px-3 py-1.5 bg-[#fafafa] border-t border-[#f0f0f0] text-[11px] text-[#888] flex items-center gap-1.5">
          <svg
            className="w-3.5 h-3.5 text-[#aaa] shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 8v4m0 4h.01" />
          </svg>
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

  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3500);
  };

  const fetchCartCount = async () => {
    if (!token) return;
    try {
      const res = await fetch("https://lapaktani-backend.wasmer.app/api/cart", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCartCount(data.data.length);
      }
    } catch (err) {}
  };

  const fetchProductReviews = async () => {
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/products/${id}/reviews`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );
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

    fetch(`https://lapaktani-backend.wasmer.app/api/products/${id}`, {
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
      const latestUser = JSON.parse(localStorage.getItem("user"));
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

      fetch(
        `https://lapaktani-backend.wasmer.app/api/checkout/promo-preview?${params.toString()}`,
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

    // 1. Pilih maksimal 1 voucher Gratis Ongkir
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

    // 2. Pilih maksimal 1 voucher Potongan Harga Produk (bisa digabung)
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
        const response = await fetch(
          "https://lapaktani-backend.wasmer.app/api/products",
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );
        const result = await response.json();
        if (result.success && Array.isArray(result.data)) {
          const otherProducts = result.data.filter(
            (item) =>
              (item.farmer_id || item.user_id) === sellerUserId &&
              item.id !== product.id
          );
          setSellerProducts(otherProducts);
        }
      } catch (err) {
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
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/cart",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({ product_id: product.id, quantity: quantity }),
        }
      );

      const data = await response.json();
      if (response.ok && data.success) {
        setAddingToCart(false);
        setAddedSuccess(true);
        fetchCartCount();
        showToast(
          `${quantity} ${product.unit || "pot"} ${
            product.name
          } ditambahkan ke keranjang!`,
          "success"
        );

        setTimeout(() => {
          setAddedSuccess(false);
        }, 2000);
      } else {
        setAddingToCart(false);
        showToast("Gagal menambah ke keranjang: " + data.message, "error");
      }
    } catch (error) {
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
      // 1. Masukkan / sinkronkan item ke keranjang terlebih dahulu
      const cartRes = await fetch(
        "https://lapaktani-backend.wasmer.app/api/cart",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({ product_id: product.id, quantity: quantity }),
        }
      );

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

      // 2. Proses checkout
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
        }
      );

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

      // 3. Pastikan script Midtrans Snap tersedia sebelum dipanggil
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
          } catch (e) {}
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

  const topLink = "hover:opacity-75 transition-opacity";
  const card = "bg-white rounded-[3px] border border-[#ececec] p-3.5 md:p-6";
  const sectionTitle =
    "bg-[#fafafa] px-3.5 md:px-4 py-2.5 text-[14px] md:text-[15px] font-medium text-[#222] mb-3.5";
  const filterBtn = (active) =>
    `px-3 md:px-3.5 py-1.5 text-[12px] rounded-[3px] border transition-colors ${
      active
        ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f]"
        : "border-[#dcdcdc] bg-white text-[#444] hover:border-[#2e7d4f]"
    }`;
  const qtyBtn =
    "w-7 h-7 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] disabled:opacity-40 transition-colors";

  const logoBoxBtn = (active) =>
    `h-10 px-3 rounded-[2px] border flex items-center justify-center transition-all ${
      active
        ? "border-[#2e7d4f] bg-[#f3faf5]"
        : "border-[#e0e0e0] bg-white hover:border-[#2e7d4f]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
      {/* TOAST (z-[70] agar selalu tampil di atas modal z-50) */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-[70] w-[90%] max-w-md transition-all duration-300 ${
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
                  <Link to="/incoming-orders" className={topLink}>
                    Pesanan Masuk
                  </Link>
                  <Link to="/analytics" className={topLink}>
                    Statistik Toko
                  </Link>
                </>
              )}
            </div>

            <div className="flex items-center gap-5">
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
            <span className="text-[15px] md:text-[18px] text-white md:text-white/90 truncate">
              {product?.name || "Detail Produk"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>
            <Link to="/cart" className="relative p-1.5" title="Lihat Keranjang">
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
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#c2336f] text-white text-[10px] font-semibold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-3 md:px-4 pt-3 md:pt-4">
        {/* BREADCRUMB */}
        <nav className="flex items-center gap-2 text-[12px] text-[#888] mb-3 overflow-x-auto whitespace-nowrap">
          <Link to="/" className="text-[#2e7d4f] hover:underline">
            KebunKita
          </Link>
          <span>›</span>
          <span className="text-[#2e7d4f]">
            {product?.category?.name || "Bunga"}
          </span>
          <span>›</span>
          <span className="text-[#555] truncate">
            {product?.name || "Memuat..."}
          </span>
        </nav>

        {loading ? (
          <div className="bg-white rounded-[3px] p-6 grid grid-cols-1 md:grid-cols-12 gap-8 animate-pulse">
            <div className="md:col-span-5 aspect-square bg-[#e9e9e9] rounded-[3px]"></div>
            <div className="md:col-span-7 space-y-4">
              <div className="h-7 bg-[#e9e9e9] rounded w-2/3"></div>
              <div className="h-16 bg-[#e9e9e9] rounded w-full"></div>
              <div className="h-10 bg-[#e9e9e9] rounded w-1/3"></div>
              <div className="h-12 bg-[#e9e9e9] rounded w-1/2 mt-6"></div>
            </div>
          </div>
        ) : !product ? null : (
          <div className="space-y-3">
            {/* KARTU UTAMA PRODUK */}
            <div
              className={`${card} grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8`}
            >
              <div className="md:col-span-5 space-y-2.5">
                <div className="relative w-full aspect-square bg-[#f0f0ee] rounded-[3px] overflow-hidden border border-[#ececec]">
                  {activeImage ? (
                    <img
                      src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${activeImage}`}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#aaa] text-xs">
                      Tanpa foto
                    </div>
                  )}

                  {productImages.length > 1 && (
                    <span className="absolute bottom-2.5 right-2.5 bg-black/60 text-white text-[11px] px-2 py-0.5 rounded-[2px]">
                      {selectedImageIndex + 1} / {productImages.length}
                    </span>
                  )}
                </div>

                {productImages.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {productImages.map((imgPath, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`aspect-square rounded-[3px] overflow-hidden border-2 transition-all bg-[#f0f0ee] ${
                          selectedImageIndex === idx
                            ? "border-[#2e7d4f] ring-1 ring-[#2e7d4f]/30"
                            : "border-transparent opacity-75 hover:opacity-100 hover:border-[#d0d0d0]"
                        }`}
                      >
                        <img
                          src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${imgPath}`}
                          alt={`${product.name} ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-7 flex flex-col">
                <div className="flex items-start gap-2 mb-2">
                  <span className="bg-[#c2336f] text-white text-[11px] px-2 leading-5 rounded-[2px] shrink-0 mt-1">
                    {product.category?.name || "Bunga"}
                  </span>
                  <h1 className="text-[18px] md:text-[22px] font-medium text-[#222] leading-snug">
                    {product.name}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#777] pb-3.5 border-b border-[#efefef]">
                  <a
                    href="#ulasan-produk"
                    className="flex items-center gap-1 hover:opacity-80"
                  >
                    <span className="text-[#e0a100] underline">
                      {reviewsData.average_rating > 0
                        ? Number(reviewsData.average_rating).toFixed(1)
                        : "Belum ada rating"}
                    </span>
                    {reviewsData.average_rating > 0 && (
                      <span className="text-[#f5b301]">
                        {"★".repeat(Math.round(reviewsData.average_rating))}
                      </span>
                    )}
                  </a>
                  <a href="#ulasan-produk" className="hover:text-[#2e7d4f]">
                    <span className="text-[#222]">
                      {reviewsData.total_reviews}
                    </span>{" "}
                    Penilaian
                  </a>
                  <span className="text-[#2e7d4f]">Sehat & Segar</span>
                  {product.stock !== undefined && (
                    <span>
                      Tersedia{" "}
                      <span className="text-[#222]">{product.stock}</span>{" "}
                      {product.unit || "pot"}
                    </span>
                  )}
                </div>

                <div className="bg-[#fafafa] px-4 md:px-5 py-3.5 my-3.5 rounded-[3px] flex items-baseline gap-1.5">
                  <span className="text-[26px] md:text-[30px] font-semibold text-[#c2336f]">
                    Rp {Number(product.price).toLocaleString("id-ID")}
                  </span>
                  <span className="text-[13px] text-[#888]">
                    / {product.unit || "pot"}
                  </span>
                </div>

                <div className="space-y-3.5 text-[13px] md:text-[14px] mb-5">
                  <div className="grid grid-cols-12 items-start gap-1">
                    <span className="col-span-3 text-[#888]">Pengiriman</span>
                    <span className="col-span-9 text-[#444]">
                      Dikemas aman dan dikirim langsung dari kebun penjual
                    </span>
                  </div>
                  <div className="grid grid-cols-12 items-center gap-1">
                    <span className="col-span-3 text-[#888]">Satuan</span>
                    <span className="col-span-9">
                      <span className="inline-block px-3 py-1 border border-[#2e7d4f] text-[#2e7d4f] text-[13px] rounded-[3px]">
                        Per {product.unit || "pot"}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-1 pt-1">
                    <span className="col-span-3 text-[#888]">Kuantitas</span>
                    <div className="col-span-9 flex flex-wrap items-center gap-4">
                      <div className="flex items-center border border-[#d0d0d0] rounded-[3px] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] border-r border-[#d0d0d0]"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={maxStock}
                          value={quantity}
                          onChange={(e) => {
                            const val = Math.max(
                              1,
                              Math.min(maxStock, Number(e.target.value) || 1)
                            );
                            setQuantity(val);
                          }}
                          className="w-12 h-8 text-center text-[14px] text-[#222] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(maxStock, q + 1))
                          }
                          className="w-8 h-8 flex items-center justify-center text-[#555] hover:bg-[#f5f5f5] border-l border-[#d0d0d0]"
                        >
                          +
                        </button>
                      </div>

                      {product.stock !== undefined && (
                        <span className="text-[12px] text-[#888]">
                          tersisa {product.stock} {product.unit || "pot"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="hidden md:flex mt-auto pt-2 flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleAddToCartOnly}
                    disabled={addingToCart || maxStock <= 0}
                    className={`flex-1 h-11 px-5 border text-[14px] rounded-[3px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                      addedSuccess
                        ? "bg-[#cde5d6] border-[#2e7d4f] text-[#1f5c39]"
                        : "bg-[#e6f2ea] hover:bg-[#d6eadd] text-[#2e7d4f] border-[#2e7d4f]"
                    }`}
                  >
                    <svg
                      className="w-5 h-5"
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
                    className="flex-1 h-11 px-5 bg-[#c2336f] hover:bg-[#a82a5e] text-white text-[14px] rounded-[3px] flex items-center justify-center transition-colors disabled:opacity-50"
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
                  className="flex items-center gap-3 md:gap-4 group min-w-0"
                >
                  {sellerAvatar ? (
                    <img
                      src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${sellerAvatar}`}
                      alt={
                        product.shop?.shop_name ||
                        product.farmer?.name ||
                        "Toko"
                      }
                      className="w-12 h-12 md:w-14 md:h-14 rounded-full object-cover border border-[#dcece2] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#e6f2ea] text-[#2e7d4f] group-hover:bg-[#2e7d4f] group-hover:text-white transition-colors flex items-center justify-center text-[18px] md:text-[20px] font-semibold shrink-0">
                      {(product.shop?.shop_name || product.farmer?.name || "P")
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-medium text-[#222] group-hover:text-[#2e7d4f] transition-colors text-[14px] md:text-[15px] truncate">
                      {product.shop?.shop_name ||
                        product.farmer?.name ||
                        "Penjual KebunKita"}
                    </div>
                    <div className="text-[12px] text-[#888] mt-0.5 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#2e7d4f] inline-block shrink-0"></span>
                      <span className="truncate">
                        {product.farmer?.name
                          ? `Penjual: ${product.farmer.name}`
                          : "Penjual Terverifikasi • Kebun Lokal"}
                      </span>
                    </div>
                  </div>
                </Link>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  {!isOwnProduct && (
                    <button
                      type="button"
                      onClick={handleChatSeller}
                      className="px-4 py-2 bg-[#e6f2ea] hover:bg-[#d6eadd] border border-[#2e7d4f] text-[#2e7d4f] text-[13px] rounded-[3px] transition-colors"
                    >
                      Chat Penjual
                    </button>
                  )}

                  {sellerUserId && (
                    <Link
                      to={`/shop/${sellerUserId}`}
                      className={`px-4 py-2 border border-[#2e7d4f] text-[#2e7d4f] hover:bg-[#2e7d4f] hover:text-white text-[13px] rounded-[3px] transition-colors flex items-center justify-center gap-1.5 ${
                        isOwnProduct ? "col-span-2" : ""
                      }`}
                    >
                      <span>Kunjungi Toko</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleSellerProducts}
                    className={`col-span-2 sm:col-span-1 px-4 py-2 border text-[13px] rounded-[3px] transition-colors flex items-center justify-center gap-1.5 ${
                      showSellerProducts
                        ? "bg-[#2e7d4f] border-[#2e7d4f] text-white"
                        : "border-[#d0d0d0] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f]"
                    }`}
                  >
                    <span>
                      {showSellerProducts ? "Tutup Etalase" : "Produk Lainnya"}
                    </span>
                    <svg
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        showSellerProducts ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {showSellerProducts && (
                <div className="mt-4 pt-4 border-t border-[#efefef]">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[14px] font-medium text-[#444]">
                      Produk Lain dari{" "}
                      {product.shop?.shop_name ||
                        product.farmer?.name ||
                        "Penjual Ini"}
                    </h3>
                    {!loadingSellerProducts && (
                      <span className="text-[12px] text-[#999]">
                        {sellerProducts.length} produk lainnya
                      </span>
                    )}
                  </div>

                  {loadingSellerProducts ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 animate-pulse">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <div
                          key={n}
                          className="border border-[#efefef] rounded-[3px] p-2 space-y-2"
                        >
                          <div className="aspect-square bg-[#e9e9e9] rounded-[2px]"></div>
                          <div className="h-3 bg-[#e9e9e9] rounded w-3/4"></div>
                          <div className="h-3 bg-[#e9e9e9] rounded w-1/2"></div>
                        </div>
                      ))}
                    </div>
                  ) : sellerProducts.length === 0 ? (
                    <div className="bg-[#fafafa] py-8 text-center rounded-[3px] text-[13px] text-[#777]">
                      Penjual ini belum memiliki produk lain selain{" "}
                      {product.name}.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                      {sellerProducts.map((item) => (
                        <Link
                          key={item.id}
                          to={`/product/${item.id}`}
                          className="bg-white border border-[#ececec] hover:border-[#2e7d4f] rounded-[3px] overflow-hidden flex flex-col transition-colors"
                        >
                          <div className="relative aspect-square bg-[#f0f0ee] overflow-hidden">
                            {item.image ? (
                              <img
                                src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${item.image}`}
                                alt={item.name}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#aaa] text-[11px]">
                                Tanpa Foto
                              </div>
                            )}
                            <span className="absolute top-1.5 left-0 bg-[#c2336f] text-white text-[10px] px-1.5 py-0.5 rounded-r-[2px]">
                              {item.category?.name || "Bunga"}
                            </span>
                          </div>

                          <div className="p-2 flex-1 flex flex-col justify-between">
                            <div className="text-[13px] text-[#222] line-clamp-2 leading-snug mb-2">
                              {item.name}
                            </div>
                            <div className="flex items-baseline justify-between gap-1">
                              <span className="text-[#c2336f] font-semibold text-[13px] truncate">
                                Rp {Number(item.price).toLocaleString("id-ID")}
                              </span>
                              {item.stock !== undefined && (
                                <span className="text-[11px] text-[#888] shrink-0">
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
                <div className="px-3.5 md:px-4 space-y-2.5 text-[13px] md:text-[14px]">
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 sm:col-span-3 text-[#888]">
                      Kategori
                    </span>
                    <span className="col-span-8 sm:col-span-9 text-[#2e7d4f]">
                      {product.category?.name || "Bunga"}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 sm:col-span-3 text-[#888]">
                      Satuan Jual
                    </span>
                    <span className="col-span-8 sm:col-span-9 text-[#444]">
                      Per {product.unit || "pot"}
                    </span>
                  </div>
                  {product.stock !== undefined && (
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 sm:col-span-3 text-[#888]">
                        Stok
                      </span>
                      <span className="col-span-8 sm:col-span-9 text-[#444]">
                        {product.stock} {product.unit || "pot"}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h2 className={sectionTitle}>Deskripsi Produk</h2>
                <p className="px-3.5 md:px-4 text-[13px] md:text-[14px] text-[#444] leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            </div>

            {/* PENILAIAN & ULASAN */}
            <div id="ulasan-produk" className={`${card} space-y-4`}>
              <h2 className="text-[16px] font-medium text-[#222]">
                Penilaian Produk
              </h2>

              <div className="bg-[#fffbf5] border border-[#f1e2c4] rounded-[3px] p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
                <div className="text-center md:text-left shrink-0 md:pr-6 md:border-r md:border-[#f1e2c4]">
                  <div className="flex items-baseline justify-center md:justify-start gap-1">
                    <span className="text-[30px] md:text-[34px] font-semibold text-[#e0a100]">
                      {reviewsData.average_rating > 0
                        ? Number(reviewsData.average_rating).toFixed(1)
                        : "0.0"}
                    </span>
                    <span className="text-[14px] text-[#b58200]">dari 5</span>
                  </div>
                  <div className="text-[#f5b301] text-[18px] tracking-wider mt-1">
                    {"★".repeat(Math.round(reviewsData.average_rating || 0))}
                    <span className="text-[#e5e5e5]">
                      {"★".repeat(
                        5 - Math.round(reviewsData.average_rating || 0)
                      )}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#888] mt-1">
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
                <div className="py-10 text-center space-y-1.5">
                  <p className="text-[14px] text-[#555]">
                    {reviewsData.total_reviews === 0
                      ? "Belum ada penilaian untuk produk ini."
                      : "Tidak ada ulasan untuk filter bintang ini."}
                  </p>
                  {reviewsData.total_reviews === 0 && (
                    <p className="text-[12px] text-[#999]">
                      Beli produk ini dan selesaikan pesanan untuk menjadi
                      pengulas pertama!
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
                          src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${rev.user.avatar}`}
                          alt={rev.user?.name}
                          className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover border border-[#ececec] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#e6f2ea] text-[#2e7d4f] font-semibold text-[14px] flex items-center justify-center shrink-0">
                          {(rev.user?.name || "P").charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="text-[13px] font-medium text-[#222]">
                          {rev.user?.name || "Pembeli KebunKita"}
                        </div>

                        <div className="text-[#f5b301] text-[12px] tracking-wide">
                          {"★".repeat(rev.rating)}
                          <span className="text-[#e5e5e5]">
                            {"★".repeat(5 - rev.rating)}
                          </span>
                        </div>

                        <div className="text-[12px] text-[#999]">
                          {rev.created_at
                            ? new Date(rev.created_at).toLocaleDateString(
                                "id-ID",
                                {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )
                            : ""}
                        </div>

                        {rev.comment && (
                          <p className="text-[13px] md:text-[14px] text-[#444] leading-relaxed pt-1 whitespace-pre-line">
                            {rev.comment}
                          </p>
                        )}

                        {rev.image && (
                          <a
                            href={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${rev.image}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block pt-1.5"
                            title="Klik untuk memperbesar foto ulasan"
                          >
                            <img
                              src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${rev.image}`}
                              alt="Foto Ulasan Pembeli"
                              className="w-20 h-20 md:w-24 md:h-24 object-cover rounded-[3px] border border-[#ececec] hover:opacity-90"
                            />
                          </a>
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
      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 pb-20 md:pb-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      {/* BAR AKSI BAWAH (MOBILE) */}
      {!loading && product && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#e5e5e5] flex items-stretch h-14">
          <button
            type="button"
            onClick={handleChatSeller}
            className="w-20 flex items-center justify-center border-r border-[#e5e5e5] text-[#2e7d4f] text-[13px] active:bg-[#e6f2ea] shrink-0"
          >
            Chat
          </button>

          <button
            type="button"
            onClick={handleAddToCartOnly}
            disabled={addingToCart || maxStock <= 0}
            className={`flex-1 flex items-center justify-center border-r border-[#e5e5e5] text-[13px] transition-colors disabled:opacity-50 ${
              addedSuccess
                ? "bg-[#cde5d6] text-[#1f5c39]"
                : "bg-[#e6f2ea] text-[#2e7d4f] active:bg-[#d6eadd]"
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
            className="flex-1 bg-[#c2336f] active:bg-[#a82a5e] text-white text-[13px] flex items-center justify-center disabled:bg-[#bbb]"
          >
            {maxStock <= 0 ? "Stok Habis" : "Beli Sekarang"}
          </button>
        </div>
      )}

      {/* MODAL CHECKOUT BELI LANGSUNG */}
      {showBuyNowModal && product && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-[#f5f5f5] w-full max-w-[560px] rounded-t-[6px] sm:rounded-[4px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header Modal */}
            <div className="bg-white px-5 py-3.5 border-b border-[#e8e8e8] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-1 h-4 bg-[#2e7d4f] rounded-full"></span>
                <h3 className="font-semibold text-[16px] text-[#222]">
                  Checkout Pesanan
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !buyingNow && setShowBuyNowModal(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full hover:bg-[#f2f2f2] text-[#666] hover:text-[#222] flex items-center justify-center transition-colors"
              >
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Body Scrollable */}
            <div className="overflow-y-auto space-y-2.5 p-2.5 sm:p-3.5">
              {/* 1. Alamat Pengiriman */}
              <div className="bg-white rounded-[3px] border border-[#ebebeb] overflow-hidden">
                <div
                  className="h-[3px] w-full"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(45deg, #2e7d4f, #2e7d4f 16px, transparent 16px, transparent 22px, #c2336f 22px, #c2336f 38px, transparent 38px, transparent 44px)",
                  }}
                />
                <div className="p-3.5 sm:p-4">
                  <div className="flex items-center gap-1.5 text-[#2e7d4f] text-[13px] font-semibold mb-1.5">
                    <svg
                      className="w-4 h-4 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z"
                      />
                      <circle cx="12" cy="11" r="2.2" />
                    </svg>
                    <span>Alamat Pengiriman</span>
                  </div>
                  <div className="pl-5.5 text-[13px] space-y-0.5">
                    <div className="font-semibold text-[#222]">
                      {user?.name}{" "}
                      <span className="font-normal text-[#666]">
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
              <div className="bg-white rounded-[3px] border border-[#ebebeb] p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between text-[12px] pb-2.5 border-b border-[#f2f2f2]">
                  <div className="flex items-center gap-1.5 font-medium text-[#222]">
                    <svg
                      className="w-3.5 h-3.5 text-[#2e7d4f]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 9l1.5-5h15L21 9M4 9v10a1 1 0 001 1h14a1 1 0 001-1V9M9 20v-6h6v6"
                      />
                    </svg>
                    <span>
                      {product.shop?.shop_name ||
                        product.farmer?.name ||
                        "KebunKita Official"}
                    </span>
                  </div>
                  <span className="text-[#888]">
                    Stok: {maxStock} {product.unit || "pot"}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  {product.image ? (
                    <img
                      src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${product.image}`}
                      alt={product.name}
                      className="w-16 h-16 rounded-[2px] object-cover border border-[#ececec] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-[#f2f2f0] rounded-[2px] shrink-0"></div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-medium text-[#222] line-clamp-2 leading-snug">
                      {product.name}
                    </div>
                    <div className="text-[11.5px] text-[#888] mt-0.5">
                      Satuan: Per {product.unit || "pot"}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2.5">
                      <span className="text-[14px] font-semibold text-[#c2336f]">
                        Rp {Number(product.price).toLocaleString("id-ID")}
                      </span>

                      <div className="flex items-center border border-[#d8d8d8] rounded-[2px] bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={buyingNow || quantity <= 1}
                          className={`${qtyBtn} border-r border-[#d8d8d8]`}
                        >
                          −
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
                          className="w-10 h-7 text-center text-[13px] text-[#222] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(maxStock, q + 1))
                          }
                          disabled={buyingNow || quantity >= maxStock}
                          className={`${qtyBtn} border-l border-[#d8d8d8]`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Opsi Pengiriman */}
              <div className="bg-white rounded-[3px] border border-[#ebebeb] p-3.5 sm:p-4 space-y-2.5">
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
                        className={`p-3 rounded-[2px] border text-left transition-all flex items-start justify-between gap-2 ${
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
                          <span className="text-[13px] font-semibold text-[#222]">
                            Rp {opt.cost.toLocaleString("id-ID")}
                          </span>
                          {isSelected && (
                            <svg
                              className="w-4 h-4 text-[#2e7d4f]"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. VOUCHER (Dual-Slot ala Shopee) */}
              <div className="bg-white rounded-[3px] border border-[#ebebeb] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowVoucherPicker((prev) => !prev)}
                  className="w-full px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2 hover:bg-[#f4faf6]/60 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="w-6 h-6 rounded-[3px] bg-[#e6f2ea] text-[#2e7d4f] flex items-center justify-center shrink-0">
                      <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4 7a2 2 0 012-2h12a2 2 0 012 2v2.5a2.5 2.5 0 000 5V17a2 2 0 01-2 2H6a2 2 0 01-2-2v-2.5a2.5 2.5 0 000-5V7z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray="2 2"
                          d="M10 5v14"
                        />
                      </svg>
                    </span>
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
                            text={`Gratis Ongkir (-Rp ${shippingDiscountDirect.toLocaleString(
                              "id-ID"
                            )})`}
                            variant="green"
                          />
                        )}
                        {resolvedVoucherState.activeDiscountVoucher && (
                          <VoucherTicketBadge
                            text={`Diskon 3% (-Rp ${promoDiscountDirect.toLocaleString(
                              "id-ID"
                            )})`}
                            variant="magenta"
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

                    <svg
                      className={`w-4 h-4 text-[#2e7d4f] shrink-0 transition-transform ${
                        showVoucherPicker ? "rotate-90" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </button>

                {showVoucherPicker && (
                  <div className="px-3.5 sm:px-4 pb-3.5 pt-2.5 border-t border-[#f2f2f2] bg-[#f5f5f5] space-y-3">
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
                        <div className="text-[12px] font-semibold text-[#444]">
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
                        className={`w-full px-2.5 py-2 rounded-[2px] border text-[12px] text-center transition-colors ${
                          resolvedVoucherState.isNoneSelected
                            ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f] font-medium"
                            : "border-[#e0e0e0] bg-white text-[#666] hover:text-[#222]"
                        }`}
                      >
                        Jangan gunakan voucher
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 5. Metode Pembayaran */}
              <div className="bg-white rounded-[3px] border border-[#ebebeb] p-3.5 sm:p-4 space-y-3">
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
                        className={`relative h-10 px-2 text-[12px] sm:text-[13px] rounded-[2px] border transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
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
                  <p className="text-[11px] text-[#777] leading-relaxed">
                    Dana ditampung aman oleh sistem rekening bersama{" "}
                    <span className="font-medium text-[#2e7d4f]">
                      KebunKita
                    </span>{" "}
                    dan diteruskan ke penjual setelah pesanan diterima.
                  </p>
                )}
              </div>

              {/* 6. Rincian Pembayaran */}
              <div className="bg-white rounded-[3px] border border-[#ebebeb] p-3.5 sm:p-4 space-y-2 text-[12.5px]">
                <div className="text-[13px] font-semibold text-[#222] pb-1.5 border-b border-[#f2f2f2]">
                  Rincian Pembayaran
                </div>

                <div className="flex justify-between text-[#666]">
                  <span>
                    Subtotal untuk Produk ({quantity} {product.unit || "pot"})
                  </span>
                  <span className="text-[#222]">
                    Rp {subtotalDirect.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="flex justify-between text-[#666]">
                  <span>Subtotal Pengiriman ({activeShippingOption.name})</span>
                  <span className="text-[#222]">
                    Rp {shippingCostDirect.toLocaleString("id-ID")}
                  </span>
                </div>

                {shippingDiscountDirect > 0 && (
                  <div className="flex justify-between text-[#2e7d4f] gap-3">
                    <span className="truncate">
                      {resolvedVoucherState.shippingLabel ||
                        "Diskon Ongkos Kirim"}
                    </span>
                    <span className="shrink-0">
                      -Rp {shippingDiscountDirect.toLocaleString("id-ID")}
                    </span>
                  </div>
                )}

                {promoDiscountDirect > 0 && (
                  <div className="flex justify-between text-[#c2336f] gap-3">
                    <span className="truncate">
                      {resolvedVoucherState.discountLabel || "Diskon Produk"}
                    </span>
                    <span className="shrink-0">
                      -Rp {promoDiscountDirect.toLocaleString("id-ID")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-[#666]">
                  <span>Biaya Layanan</span>
                  <span className="text-[#222]">
                    Rp {serviceFeeDirect.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="pt-2 border-t border-[#f2f2f2] flex justify-between items-center font-semibold text-[13.5px]">
                  <span className="text-[#222]">Total Pembayaran</span>
                  <span className="text-[#c2336f]">
                    Rp {grandTotalDirect.toLocaleString("id-ID")}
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
                <div className="text-[19px] font-bold text-[#c2336f] leading-tight">
                  Rp {grandTotalDirect.toLocaleString("id-ID")}
                </div>
                {totalSavedDirect > 0 && (
                  <div className="text-[11px] text-[#2e7d4f] font-medium">
                    Hemat Rp {totalSavedDirect.toLocaleString("id-ID")}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleConfirmBuyNow}
                disabled={isDirectPayDisabled}
                className={`px-7 h-10 rounded-[2px] text-[14px] font-medium text-white transition-colors shrink-0 ${
                  isDirectPayDisabled
                    ? "bg-[#cfcfcf] cursor-not-allowed"
                    : "bg-[#c2336f] hover:bg-[#a82a5e]"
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

import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

export default function ShopProfile() {
  const { sellerId } = useParams();
  const [shopData, setShopData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [cartCount, setCartCount] = useState(0);
  const [activeFarmIdx, setActiveFarmIdx] = useState(0);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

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

  useEffect(() => {
    setLoading(true);
    setError("");
    setSearchQuery("");
    setSelectedCategory("all");
    setSortBy("newest");
    setActiveFarmIdx(0);
    window.scrollTo({ top: 0, behavior: "smooth" });

    fetchCartCount();

    fetch(`https://lapaktani-backend.wasmer.app/api/shops/${sellerId}`, {
      headers: { Accept: "application/json" },
    })
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          setShopData(result.data);
        } else {
          setError(result.message || "Toko tidak ditemukan.");
        }
      })
      .catch(() => setError("Gagal memuat profil toko penjual."))
      .finally(() => setLoading(false));
  }, [sellerId]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const isOwnShop = user && Number(user.id) === Number(sellerId);

  const handleChatSeller = () => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (isOwnShop) return;
    navigate(`/chat/${sellerId}`);
  };

  const products = shopData?.products || [];

  const categories = Array.from(
    new Map(
      products
        .filter((p) => p.category)
        .map((p) => [p.category.id, p.category.name])
    ).entries()
  );

  const filteredProducts = products
    .filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedCategory === "all" ||
        String(item.category?.id) === String(selectedCategory);
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") return Number(a.price) - Number(b.price);
      if (sortBy === "price_desc") return Number(b.price) - Number(a.price);
      return Number(b.id) - Number(a.id);
    });

  const shopName =
    shopData?.shop?.shop_name || shopData?.seller?.name || "Toko KebunKita";
  const sellerName = shopData?.seller?.name || "Penjual KebunKita";
  const shopAvatar =
    shopData?.shop?.logo ||
    shopData?.seller?.avatar ||
    shopData?.shop?.user?.avatar;
  const cityLabel =
    shopData?.shop?.city ||
    (shopData?.seller?.address
      ? shopData.seller.address.split(",").slice(-2).join(",").trim()
      : "Kebun Lokal");
  const joinedYear = shopData?.seller?.created_at
    ? new Date(shopData.seller.created_at).getFullYear()
    : new Date().getFullYear();

  // Kumpulkan daftar foto kebun (mendukung farm_images array maupun farm_image tunggal)
  const farmPhotos = (() => {
    const shop = shopData?.shop;
    if (!shop) return [];
    if (Array.isArray(shop.farm_images) && shop.farm_images.length > 0) {
      return shop.farm_images;
    }
    if (typeof shop.farm_images === "string" && shop.farm_images.trim()) {
      try {
        const parsed = JSON.parse(shop.farm_images);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (_) {}
    }
    if (shop.farm_image) {
      return [shop.farm_image];
    }
    return [];
  })();

  const activeFarmPhoto = farmPhotos[activeFarmIdx] || farmPhotos[0] || null;
  const coverImageUrl = activeFarmPhoto
    ? `https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${activeFarmPhoto}`
    : null;

  // Auto-slide halus jika foto kebun lebih dari 1
  useEffect(() => {
    if (farmPhotos.length <= 1) return;
    const timer = setInterval(() => {
      setActiveFarmIdx((prev) => (prev + 1) % farmPhotos.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [farmPhotos.length]);

  const topLink = "hover:opacity-75 transition-opacity";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-24 md:pb-10">
      {/* AREA HERO ATAS DENGAN LATAR FOTO KEBUN (HEADER + BREADCRUMB + BANNER TOKO) */}
      <div className="relative w-full">
        {/* Latar Belakang Foto Kebun Penuh */}
        {coverImageUrl ? (
          <div className="absolute inset-x-0 top-0 h-[360px] sm:h-[330px] md:h-[345px] overflow-hidden pointer-events-none select-none z-0">
            <img
              src={coverImageUrl}
              alt={`Lokasi Kebun ${shopName}`}
              className="w-full h-full object-cover object-center transition-all duration-700"
            />
            {/* Overlay Hijau Gelap agar teks tetap kontras & segar */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#133b24]/85 via-[#184b2e]/75 to-[#f5f5f5]"></div>
          </div>
        ) : (
          <div className="absolute inset-x-0 top-0 h-[240px] sm:h-[260px] bg-gradient-to-b from-[#2e7d4f] to-[#f5f5f5] pointer-events-none z-0"></div>
        )}

        {/* HEADER */}
        <header
          className={`sticky top-0 z-40 text-white transition-colors ${
            coverImageUrl
              ? "bg-[#17462b]/85 backdrop-blur-md border-b border-white/10"
              : "bg-[#2e7d4f]"
          }`}
        >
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
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="md:hidden w-8 h-8 rounded-full bg-white/15 active:bg-white/25 flex items-center justify-center text-base shrink-0"
                title="Kembali"
              >
                ←
              </button>
              <Link
                to="/"
                className="hidden md:inline-block text-[28px] font-bold tracking-tight leading-none text-white shrink-0"
              >
                KebunKita
              </Link>
              <span className="hidden md:inline-block h-6 w-px bg-white/30"></span>
              <span className="text-[15px] md:text-[18px] font-medium md:font-normal text-white md:text-white/95 truncate">
                {loading ? "Profil Toko" : shopName}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="md:hidden">
                <NotificationBell />
              </div>
              <Link
                to="/cart"
                className="relative p-1.5"
                title="Lihat Keranjang"
              >
                <svg
                  className="w-6 h-6 md:w-7 md:h-7"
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

        {/* KONTEN UTAMA */}
        <main className="relative z-10 flex-1 w-full max-w-[1200px] mx-auto px-3 md:px-4 pt-2.5 md:pt-4 space-y-3">
          {/* BREADCRUMB */}
          <nav className="flex items-center gap-1.5 text-[11.5px] md:text-[12px] text-white/85 overflow-x-auto whitespace-nowrap">
            <Link to="/" className="text-white font-medium hover:underline">
              KebunKita
            </Link>
            <span>›</span>
            <span>Profil Toko</span>
            <span>›</span>
            <span className="text-white/95 truncate">
              {loading ? "Memuat..." : shopName}
            </span>
          </nav>

          {loading ? (
            <div className="bg-white rounded-[4px] border border-[#ececec] p-4 space-y-4 animate-pulse">
              <div className="h-28 bg-[#e9e9e9] rounded-[3px]"></div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="aspect-square bg-[#e9e9e9] rounded-[3px]"
                  ></div>
                ))}
              </div>
            </div>
          ) : error || !shopData ? (
            <div className="bg-white rounded-[4px] border border-[#ececec] py-16 px-4 text-center space-y-3">
              <h2 className="text-[16px] font-semibold text-[#333]">
                {error || "Toko tidak ditemukan"}
              </h2>
              <Link
                to="/"
                className="inline-block px-6 py-2 bg-[#2e7d4f] text-white text-[13px] rounded-[3px]"
              >
                Kembali ke Beranda
              </Link>
            </div>
          ) : (
            <>
              {/* KARTU PROFIL TOKO */}
              <div className="bg-white rounded-[4px] border border-[#ececec] shadow-[0_2px_8px_rgba(0,0,0,0.06)] overflow-hidden">
                {/* Banner Atas dengan Latar Foto Kebun */}
                <div className="relative text-white p-4 sm:p-6 overflow-hidden">
                  {coverImageUrl ? (
                    <>
                      <img
                        src={coverImageUrl}
                        alt={`Suasana Kebun ${shopName}`}
                        className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#123822]/90 via-[#1b4f31]/80 to-[#18482c]/70"></div>
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#1f5c39] via-[#2e7d4f] to-[#378f5c]"></div>
                  )}

                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Avatar + Info Utama */}
                    <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                      {shopAvatar ? (
                        <img
                          src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${shopAvatar}`}
                          alt={shopName}
                          className="w-14 h-14 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-white/90 bg-white shrink-0 mt-0.5 sm:mt-0 shadow-sm"
                        />
                      ) : (
                        <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-white text-[#2e7d4f] border-2 border-white/90 flex items-center justify-center text-[22px] sm:text-[28px] font-bold shrink-0 mt-0.5 sm:mt-0 shadow-sm">
                          {shopName.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <h1 className="text-[17px] sm:text-[22px] font-bold leading-snug drop-shadow-sm">
                            {shopName}
                          </h1>
                          <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-medium bg-white/20 backdrop-blur-xs rounded-[3px] shrink-0">
                            Kebun Terverifikasi
                          </span>
                        </div>

                        <div className="text-[12px] sm:text-[13px] text-white/95 leading-snug">
                          Pemilik:{" "}
                          <span className="font-medium">{sellerName}</span>
                        </div>

                        <div className="text-[11.5px] sm:text-[12.5px] text-white/90 leading-snug line-clamp-2">
                          {cityLabel}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {shopData.shop?.accept_cod && (
                            <span className="px-2 py-0.5 text-[10px] bg-black/30 backdrop-blur-xs rounded-[3px]">
                              Dukung COD
                            </span>
                          )}
                          {shopData.shop?.accept_transfer && (
                            <span className="px-2 py-0.5 text-[10px] bg-black/30 backdrop-blur-xs rounded-[3px]">
                              QRIS & Virtual Account
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Tombol Aksi & Indikator Foto Kebun */}
                    <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                      {!isOwnShop ? (
                        <button
                          type="button"
                          onClick={handleChatSeller}
                          className="w-full sm:w-auto px-5 h-9 sm:h-10 bg-white text-[#2e7d4f] hover:bg-[#f0f7f2] active:bg-[#e6f2ea] font-semibold text-[13px] rounded-[3px] flex items-center justify-center gap-2 shadow-sm transition-colors"
                        >
                          <svg
                            className="w-4 h-4"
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
                          <span>Chat Penjual</span>
                        </button>
                      ) : (
                        <Link
                          to="/profile"
                          className="w-full sm:w-auto px-5 h-9 sm:h-10 bg-white/15 hover:bg-white/25 border border-white/50 text-white font-medium text-[13px] rounded-[3px] flex items-center justify-center transition-colors"
                        >
                          Kelola Toko Saya
                        </Link>
                      )}

                      {/* Navigasi Titik Foto Kebun jika > 1 foto */}
                      {farmPhotos.length > 1 && (
                        <div className="flex items-center justify-center sm:justify-end gap-1.5 pt-0.5">
                          {farmPhotos.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setActiveFarmIdx(idx)}
                              aria-label={`Lihat foto kebun ${idx + 1}`}
                              className={`h-1.5 rounded-full transition-all ${
                                idx === activeFarmIdx
                                  ? "w-5 bg-white"
                                  : "w-1.5 bg-white/45 hover:bg-white/75"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Statistik & Deskripsi */}
                <div className="p-3.5 sm:px-6 sm:py-4 grid grid-cols-1 md:grid-cols-12 gap-3.5 md:gap-5 items-center bg-white">
                  <div className="md:col-span-5 grid grid-cols-3 divide-x divide-[#ececec] text-center bg-[#fafafa] py-2.5 rounded-[3px] border border-[#efefef]">
                    <div className="px-2">
                      <div className="text-[15px] sm:text-[18px] font-bold text-[#2e7d4f]">
                        {shopData.stats?.total_products ?? 0}
                      </div>
                      <div className="text-[11px] text-[#777] mt-0.5">
                        Produk
                      </div>
                    </div>
                    <div className="px-2">
                      <div className="text-[15px] sm:text-[18px] font-bold text-[#e0a100]">
                        {shopData.stats?.average_rating > 0
                          ? `${shopData.stats.average_rating} ★`
                          : "Baru"}
                      </div>
                      <div className="text-[11px] text-[#777] mt-0.5">
                        {shopData.stats?.total_reviews ?? 0} Penilaian
                      </div>
                    </div>
                    <div className="px-2">
                      <div className="text-[15px] sm:text-[18px] font-bold text-[#333]">
                        {joinedYear}
                      </div>
                      <div className="text-[11px] text-[#777] mt-0.5">
                        Bergabung
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-7 text-[12.5px] sm:text-[13px] text-[#555] leading-relaxed">
                    <span className="text-[10.5px] uppercase tracking-wider text-[#888] font-semibold block mb-0.5">
                      Tentang Kebun & Toko
                    </span>
                    <p>{shopData.shop?.description}</p>
                  </div>
                </div>
              </div>

              {/* FILTER & PENCARIAN */}
              <div className="bg-white rounded-[4px] border border-[#ececec] p-3 sm:px-5 sm:py-3.5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Cari di ${shopName}...`}
                      className="w-full h-9 pl-3 pr-8 text-[12.5px] sm:text-[13px] border border-[#d9d9d9] rounded-[3px] focus:outline-none focus:border-[#2e7d4f]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#333] text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Urutkan produk"
                    className="h-9 px-2.5 sm:px-3 text-[12px] sm:text-[12.5px] border border-[#d9d9d9] rounded-[3px] bg-white text-[#333] shrink-0 focus:outline-none focus:border-[#2e7d4f]"
                  >
                    <option value="newest">Terbaru</option>
                    <option value="price_asc">Termurah</option>
                    <option value="price_desc">Termahal</option>
                  </select>
                </div>

                {categories.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("all")}
                      className={`px-3 py-1.5 text-[11.5px] sm:text-[12px] rounded-[3px] border whitespace-nowrap transition-colors ${
                        selectedCategory === "all"
                          ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f] font-medium"
                          : "border-[#e0e0e0] text-[#555] hover:border-[#2e7d4f]"
                      }`}
                    >
                      Semua ({products.length})
                    </button>
                    {categories.map(([catId, catName]) => (
                      <button
                        key={catId}
                        type="button"
                        onClick={() => setSelectedCategory(String(catId))}
                        className={`px-3 py-1.5 text-[11.5px] sm:text-[12px] rounded-[3px] border whitespace-nowrap transition-colors ${
                          String(selectedCategory) === String(catId)
                            ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f] font-medium"
                            : "border-[#e0e0e0] text-[#555] hover:border-[#2e7d4f]"
                        }`}
                      >
                        {catName}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* GRID PRODUK TOKO */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-[4px] border border-[#ececec] py-12 px-4 text-center space-y-1">
                  <p className="text-[13.5px] font-medium text-[#444]">
                    Tidak ada produk yang cocok di etalase toko ini.
                  </p>
                  <p className="text-[12px] text-[#888]">
                    Coba ubah kata kunci pencarian atau pilih kategori lainnya.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-2.5">
                  {filteredProducts.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.id}`}
                      className="bg-white border border-[#ececec] hover:border-[#2e7d4f] rounded-[3px] overflow-hidden flex flex-col transition-all"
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

                        {Number(item.stock) <= 0 && (
                          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                            <span className="bg-black/75 text-white text-[11px] px-2.5 py-1 rounded-[2px]">
                              Stok Habis
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-2.5 flex-1 flex flex-col justify-between">
                        <div className="text-[12.5px] sm:text-[13px] text-[#222] line-clamp-2 leading-snug mb-2">
                          {item.name}
                        </div>
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-[#c2336f] font-semibold text-[13px] sm:text-[13.5px] truncate">
                            Rp {Number(item.price).toLocaleString("id-ID")}
                          </span>
                          {item.stock !== undefined && (
                            <span className="text-[10.5px] sm:text-[11px] text-[#888] shrink-0">
                              Stok {item.stock}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <MobileBottomNav />

      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 px-4 text-center text-[11.5px] sm:text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>
    </div>
  );
}

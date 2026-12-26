import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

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

  useEffect(() => {
    fetch("https://lapaktani-backend.wasmer.app/api/products")
      .then((res) => res.json())
      .then((result) => {
        setProducts(result.data || []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Gagal memuat produk:", err);
        setIsLoading(false);
      });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("Yakin ingin menghapus produk ini?")) return;
    try {
      const response = await fetch(
        `https://lapaktani-backend.wasmer.app/api/products/${id}`,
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
        setProducts(products.filter((product) => product.id !== id));
      }
    } catch (err) {
      alert("Terjadi kesalahan pada server saat menghapus.");
    }
  };

  const handleSelectCategoryFromFooter = (categoryName) => {
    setActiveCategory(categoryName);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const dynamicCategories = [
    "Semua",
    ...Array.from(
      new Set([
        "Bunga",
        "Bibit Buah",
        "Bibit Bunga",
        "Tanaman Hias",
        ...products.map((p) => p.category?.name).filter(Boolean),
      ])
    ),
  ];

  const filteredProducts = products.filter((p) => {
    const matchCategory =
      activeCategory === "Semua" || p.category?.name === activeCategory;
    const keyword = searchQuery.toLowerCase();
    const sellerName = (
      p.shop?.shop_name ||
      p.farmer?.shop?.shop_name ||
      p.farmer?.name ||
      ""
    ).toLowerCase();

    const matchSearch =
      p.name.toLowerCase().includes(keyword) ||
      (p.description && p.description.toLowerCase().includes(keyword)) ||
      (p.category?.name && p.category.name.toLowerCase().includes(keyword)) ||
      sellerName.includes(keyword);

    return matchCategory && matchSearch;
  });

  const topLink = "hover:opacity-75 transition-opacity";
  const footerLink =
    "text-[12.5px] text-[#666] hover:text-[#2e7d4f] transition-colors block";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-[#2e7d4f] text-white">
        {/* Menu atas (desktop) */}
        <div className="hidden md:block">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex items-center justify-between text-[12px]">
            <div className="flex items-center gap-4">
              {user?.role === "admin" ? (
                <>
                  <Link to="/admin" className={topLink}>
                    Admin Centre
                  </Link>
                  <span className="text-white/50">
                    Mode Administrator Marketplace
                  </span>
                </>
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
                <>
                  <Link
                    to={isLoggedIn ? "/open-shop" : "/register"}
                    className={topLink}
                  >
                    Mulai Jual / Buka Toko
                  </Link>
                  <span className="text-white/50">
                    Bunga, tanaman hias, dan bibit buah langsung dari kebun
                    penjualnya
                  </span>
                </>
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
                <Link
                  to="/profile"
                  className={`${topLink} flex items-center gap-1.5`}
                >
                  <span className="w-5 h-5 rounded-full bg-white text-[#2e7d4f] text-[11px] font-semibold flex items-center justify-center">
                    {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </span>
                  {user?.name || "Akun"}
                </Link>
                <button onClick={handleLogout} className={topLink}>
                  Keluar
                </button>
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

        {/* Logo + pencarian + keranjang / login */}
        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2 md:py-3.5 flex items-center gap-3 md:gap-10">
          <Link
            to="/"
            className="hidden md:block shrink-0 text-[28px] font-bold tracking-tight leading-none"
          >
            KebunKita
          </Link>

          <div className="flex-1 min-w-0 bg-white rounded-[3px] p-[3px] flex items-center text-[#222]">
            <input
              type="text"
              placeholder="Cari bunga, bibit buah, tanaman hias, atau toko..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 text-[14px] placeholder-[#9a9a9a] focus:outline-none bg-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="px-2 text-[#9a9a9a] hover:text-[#555] text-sm shrink-0"
                title="Hapus"
              >
                ×
              </button>
            )}
            <button
              type="button"
              className="h-[34px] w-[56px] md:w-[64px] bg-[#c2336f] hover:bg-[#a82a5e] text-white rounded-[2px] flex items-center justify-center shrink-0"
              title="Cari"
            >
              <svg
                className="w-[18px] h-[18px]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                ></path>
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={isLoggedIn ? "/cart" : "/login"}
              className="p-1.5"
              title="Keranjang Belanja"
            >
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

            {isLoggedIn ? (
              <div className="md:hidden">
                <NotificationBell />
              </div>
            ) : (
              <Link
                to="/login"
                className="md:hidden px-3 py-1.5 bg-white text-[#2e7d4f] text-[12px] font-semibold rounded-[3px]"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Shortcut seller (mobile) */}
      {user?.role === "petani" && (
        <div className="md:hidden bg-white border-b border-[#e8e8e8] px-3 py-2 flex gap-2 overflow-x-auto text-[12px]">
          <Link
            to="/incoming-orders"
            className="px-3 py-1 border border-[#d9d9d9] rounded-full whitespace-nowrap"
          >
            Pesanan Masuk
          </Link>
          <Link
            to="/analytics"
            className="px-3 py-1 border border-[#d9d9d9] rounded-full whitespace-nowrap"
          >
            Statistik Toko
          </Link>
          <Link
            to="/manage-products"
            className="px-3 py-1 bg-[#2e7d4f] text-white rounded-full whitespace-nowrap"
          >
            Kelola Produk
          </Link>
        </div>
      )}

      {/* TAB KATEGORI */}
      <div className="bg-white border-b border-[#e8e8e8] mb-3">
        <div className="max-w-[1200px] mx-auto px-2 md:px-4 flex items-center justify-between gap-4">
          <div className="flex items-center overflow-x-auto no-scrollbar">
            {dynamicCategories.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`px-4 md:px-6 py-3 text-[13px] md:text-[14px] whitespace-nowrap border-b-2 transition-colors ${
                    isActive
                      ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                      : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                  }`}
                >
                  {category === "Semua" ? "Rekomendasi" : category}
                </button>
              );
            })}
          </div>

          {!isLoading && (
            <span className="hidden sm:inline text-[12px] text-[#888] shrink-0">
              {filteredProducts.length} produk tersedia
            </span>
          )}
        </div>
      </div>

      {/* GRID PRODUK */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-2 md:px-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5 md:gap-2">
          {isLoading ? (
            [...Array(10)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-[3px] overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-[#e9e9e9]"></div>
                <div className="p-2.5 space-y-2">
                  <div className="h-3 bg-[#e9e9e9] rounded w-3/4"></div>
                  <div className="h-3 bg-[#e9e9e9] rounded w-full"></div>
                  <div className="h-4 bg-[#e9e9e9] rounded w-1/2 mt-3"></div>
                </div>
              </div>
            ))
          ) : filteredProducts.length > 0 ? (
            filteredProducts.map((product) => {
              const sellerDisplayName =
                product.shop?.shop_name ||
                product.farmer?.shop?.shop_name ||
                product.farmer?.name ||
                "Seller KebunKita";

              const stockCount = Number(product.stock ?? 0);

              return (
                <Link
                  key={product.id}
                  to={`/product/${product.id}`}
                  className="group bg-white rounded-[3px] border border-transparent hover:border-[#2e7d4f] hover:shadow-md transition-shadow flex flex-col overflow-hidden"
                >
                  {/* Gambar */}
                  <div className="relative w-full aspect-square bg-[#f0f0ee] overflow-hidden">
                    {product.image ? (
                      <img
                        src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${product.image}`}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#aaa] text-xs">
                        Tanpa Foto
                      </div>
                    )}

                    <span className="absolute top-2 left-0 bg-[#c2336f] text-white text-[10px] px-2 py-0.5 rounded-r-[2px]">
                      {product.category?.name || "Bunga"}
                    </span>

                    {isLoggedIn && user?.id == product.farmer_id && (
                      <div className="absolute top-2 right-2 flex gap-1 z-10">
                        <Link
                          to={`/edit-product/${product.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="w-7 h-7 bg-white/95 hover:bg-amber-500 text-amber-600 hover:text-white rounded-[3px] flex items-center justify-center shadow transition-colors"
                          title="Edit Produk"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                            />
                          </svg>
                        </Link>
                        <button
                          onClick={(e) => handleDelete(e, product.id)}
                          className="w-7 h-7 bg-white/95 hover:bg-red-600 text-red-600 hover:text-white rounded-[3px] flex items-center justify-center shadow transition-colors"
                          title="Hapus Produk"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Detail */}
                  <div className="p-2 md:p-2.5 flex-1 flex flex-col">
                    <h3 className="text-[13px] font-medium text-[#222] leading-snug line-clamp-1">
                      {product.name}
                    </h3>

                    <p className="mt-0.5 text-[12px] text-[#777] leading-snug line-clamp-2 min-h-[32px]">
                      {product.description ||
                        "Bunga, tanaman hias, dan bibit buah sehat langsung dari kebun."}
                    </p>

                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                      <span className="text-[#2e7d4f] border border-[#2e7d4f]/40 px-1 leading-4 rounded-[2px] shrink-0">
                        Seller
                      </span>
                      <span className="text-[#666] truncate">
                        {sellerDisplayName}
                      </span>
                    </div>

                    <div className="mt-auto pt-2 flex items-baseline justify-between gap-1">
                      <div className="text-[#c2336f] truncate">
                        <span className="text-[11px] mr-0.5">Rp</span>
                        <span className="text-[16px] font-semibold">
                          {Number(product.price).toLocaleString("id-ID")}
                        </span>
                        <span className="text-[11px] text-[#999]">
                          /{product.unit || "pot"}
                        </span>
                      </div>

                      {product.stock !== undefined && (
                        <span
                          className={`text-[11px] shrink-0 ${
                            stockCount <= 0 ? "text-red-500" : "text-[#777]"
                          }`}
                        >
                          {stockCount <= 0 ? "Habis" : `Stok ${stockCount}`}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })
          ) : (
            <div className="col-span-full py-16 bg-white rounded-[3px] flex flex-col items-center justify-center text-center px-4">
              <h3 className="text-[15px] font-semibold text-[#333] mb-1">
                Produk tidak ditemukan
              </h3>
              <p className="text-[#777] text-[13px] max-w-xs mb-4">
                Coba gunakan kata kunci lain atau pilih tab kategori yang
                berbeda.
              </p>
              {(searchQuery || activeCategory !== "Semua") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("Semua");
                  }}
                  className="px-4 py-2 bg-[#2e7d4f] hover:bg-[#276b43] text-white text-[13px] rounded-[3px]"
                >
                  Reset Filter Katalog
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      {/* FOOTER LENGKAP BERGAYA MARKETPLACE */}
      <footer className="bg-[#fbfbfb] border-t-4 border-[#2e7d4f] mt-10 pb-20 md:pb-0 text-[#555]">
        <div className="max-w-[1200px] mx-auto px-4 pt-10 pb-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            {/* Kolom 1: Layanan Pembeli */}
            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#222] mb-3.5">
                Layanan Pembeli
              </h4>
              <ul className="space-y-2.5">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryFromFooter("Semua")}
                    className={`${footerLink} text-left`}
                  >
                    Katalog Produk Kebun
                  </button>
                </li>
                <li>
                  <Link
                    to={isLoggedIn ? "/cart" : "/login"}
                    className={footerLink}
                  >
                    Keranjang Belanja
                  </Link>
                </li>
                <li>
                  <Link
                    to={isLoggedIn ? "/my-orders" : "/login"}
                    className={footerLink}
                  >
                    Lacak Pesanan Saya
                  </Link>
                </li>
                <li>
                  <Link
                    to={isLoggedIn ? "/chat" : "/login"}
                    className={footerLink}
                  >
                    Chat Langsung Penjual
                  </Link>
                </li>
                <li>
                  <Link
                    to={isLoggedIn ? "/my-orders" : "/login"}
                    className={footerLink}
                  >
                    Pengajuan Komplain & Refund
                  </Link>
                </li>
              </ul>
            </div>

            {/* Kolom 2: Jelajahi KebunKita */}
            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#222] mb-3.5">
                Jelajahi KebunKita
              </h4>
              <ul className="space-y-2.5">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryFromFooter("Bunga")}
                    className={`${footerLink} text-left`}
                  >
                    Koleksi Bunga
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectCategoryFromFooter("Tanaman Hias")
                    }
                    className={`${footerLink} text-left`}
                  >
                    Tanaman Hias
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryFromFooter("Bibit Buah")}
                    className={`${footerLink} text-left`}
                  >
                    Bibit Buah Unggul
                  </button>
                </li>
                <li>
                  <Link
                    to={isLoggedIn ? "/open-shop" : "/register"}
                    className={footerLink}
                  >
                    Buka Toko / Mitra Nursery
                  </Link>
                </li>
                {user?.role === "petani" && (
                  <li>
                    <Link to="/manage-products" className={footerLink}>
                      Seller Centre
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            {/* Kolom 3: Metode Pembayaran */}
            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#222] mb-3.5">
                Metode Pembayaran
              </h4>
              <div className="flex flex-wrap gap-2">
                {[
                  "Transfer Bank",
                  "QRIS",
                  "E-Wallet",
                  "COD (Bayar di Tempat)",
                ].map((method) => (
                  <span
                    key={method}
                    className="px-2.5 py-1.5 bg-white border border-[#e5e5e5] rounded-[3px] shadow-[0_1px_1px_rgba(0,0,0,0.04)] text-[11.5px] font-medium text-[#333]"
                  >
                    {method}
                  </span>
                ))}
              </div>

              <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#222] mt-5 mb-2.5">
                Pengiriman
              </h4>
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1.5 bg-white border border-[#e5e5e5] rounded-[3px] shadow-[0_1px_1px_rgba(0,0,0,0.04)] text-[11.5px] font-medium text-[#333]">
                  Langsung dari Kebun Penjual
                </span>
              </div>
            </div>

            {/* Kolom 4: Tentang KebunKita & Jaminan */}
            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#222] mb-3.5">
                KebunKita Marketplace
              </h4>
              <p className="text-[12.5px] text-[#666] leading-relaxed mb-3.5">
                Platform jual beli bunga, tanaman hias, dan bibit buah segar
                langsung dari kebun & nursery terverifikasi.
              </p>
              <div className="bg-white border border-[#dcebe2] rounded-[4px] p-3 text-[12px] space-y-1">
                <div className="font-semibold text-[#2e7d4f]">
                  Transaksi Terlindungi
                </div>
                <p className="text-[#666] text-[11.5px] leading-snug">
                  Pembayaran diteruskan ke penjual setelah pesanan diterima
                  dengan baik oleh pembeli.
                </p>
              </div>
            </div>
          </div>

          {/* Garis Pemisah & Copyright Bawah */}
          <div className="mt-8 pt-5 border-t border-[#e8e8e8] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#888]">
            <span>
              © {new Date().getFullYear()} KebunKita. Hak Cipta Dilindungi.
            </span>
            <span>
              Bunga, tanaman hias, dan bibit buah langsung dari kebun
              penjualnya.
            </span>
          </div>
        </div>
      </footer>

      <MobileBottomNav />
    </div>
  );
}
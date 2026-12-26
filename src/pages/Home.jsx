import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ProductCard from "../components/ProductCard";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("relevan");
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [productToDelete, setProductToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const catalogRef = useRef(null);
  const toastTimerRef = useRef(null);

  const token = localStorage.getItem("token");
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();
  const isLoggedIn = Boolean(token && user);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setFetchError("");
    try {
      const res = await fetch(`${API_BASE}/products`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = await res.json();
      setProducts(result.data || []);
    } catch (err) {
      console.error("Gagal memuat produk:", err);
      setFetchError("Gagal memuat daftar produk.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!productToDelete) return;
    const handleEsc = (e) => {
      if (e.key === "Escape" && !isDeleting) setProductToDelete(null);
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [productToDelete, isDeleting]);

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`${API_BASE}/products/${productToDelete.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setProducts((prev) =>
          prev.filter((item) => item.id !== productToDelete.id)
        );
        showToast("Produk dihapus.");
      } else {
        showToast(data.message || "Gagal menghapus produk.", "error");
      }
    } catch {
      showToast("Terjadi kesalahan server.", "error");
    } finally {
      setIsDeleting(false);
      setProductToDelete(null);
    }
  };

  const handleSelectCategoryFromFooter = (categoryName) => {
    setActiveCategory(categoryName);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const dynamicCategories = useMemo(
    () => [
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
    ],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      const matchCategory =
        activeCategory === "Semua" || p.category?.name === activeCategory;
      const sellerName = (
        p.shop?.shop_name ||
        p.farmer?.shop?.shop_name ||
        p.farmer?.name ||
        ""
      ).toLowerCase();

      const matchSearch =
        !keyword ||
        p.name.toLowerCase().includes(keyword) ||
        (p.description && p.description.toLowerCase().includes(keyword)) ||
        (p.category?.name && p.category.name.toLowerCase().includes(keyword)) ||
        sellerName.includes(keyword);

      return matchCategory && matchSearch;
    });

    if (sortBy === "harga_asc") {
      return [...list].sort((a, b) => Number(a.price) - Number(b.price));
    }
    if (sortBy === "harga_desc") {
      return [...list].sort((a, b) => Number(b.price) - Number(a.price));
    }
    if (sortBy === "stok_desc") {
      return [...list].sort(
        (a, b) => Number(b.stock ?? 0) - Number(a.stock ?? 0)
      );
    }
    return list;
  }, [products, activeCategory, searchQuery, sortBy]);

  const footerLink =
    "text-[12.5px] text-[#666] hover:text-[#2e7d4f] transition-colors block";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() =>
          catalogRef.current?.scrollIntoView({ behavior: "smooth" })
        }
      />

      {/* Shortcut seller (mobile) */}
      {user?.role === "petani" && (
        <div className="md:hidden bg-white border-b border-[#e8e8e8] px-3 py-2 flex gap-2 overflow-x-auto no-scrollbar text-[12px]">
          <Link
            to="/incoming-orders"
            className="px-3 py-1 border border-[#d9d9d9] rounded-[4px] whitespace-nowrap"
          >
            Pesanan Masuk
          </Link>
          <Link
            to="/analytics"
            className="px-3 py-1 border border-[#d9d9d9] rounded-[4px] whitespace-nowrap"
          >
            Statistik Toko
          </Link>
          <Link
            to="/manage-products"
            className="px-3 py-1 bg-[#2e7d4f] text-white rounded-[4px] whitespace-nowrap"
          >
            Kelola Produk
          </Link>
        </div>
      )}

      {/* Tab kategori */}
      <nav className="bg-white border-b border-[#e5e5e5] mb-3">
        <div className="max-w-[1200px] mx-auto px-2 md:px-4 flex items-center justify-between gap-4">
          <div className="flex items-center overflow-x-auto no-scrollbar">
            {dynamicCategories.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`px-4 md:px-5 py-3 text-[13px] md:text-[13.5px] whitespace-nowrap border-b-2 transition-colors ${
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

          {!isLoading && !fetchError && (
            <span className="hidden sm:inline text-[12px] text-[#888] tabular-nums shrink-0">
              {filteredProducts.length} produk
            </span>
          )}
        </div>
      </nav>

      {/* Konten utama */}
      <main
        ref={catalogRef}
        className="flex-1 w-full max-w-[1200px] mx-auto px-2.5 md:px-4 scroll-mt-24"
      >
        {/* Baris kecil filter / urutkan */}
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <div className="text-[12.5px] text-[#555] truncate">
            {searchQuery.trim() ? (
              <>
                Hasil untuk{" "}
                <span className="font-semibold text-[#222]">
                  "{searchQuery.trim()}"
                </span>
              </>
            ) : (
              <span className="sm:hidden tabular-nums text-[#777]">
                {isLoading ? "Memuat..." : `${filteredProducts.length} produk`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(searchQuery || activeCategory !== "Semua") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("Semua");
                }}
                className="text-[12px] text-[#2e7d4f] hover:underline"
              >
                Reset
              </button>
            )}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Urutkan produk"
              className="bg-white border border-[#dcdcdc] rounded-[4px] px-2.5 py-1.5 text-[12.5px] text-[#333] focus:outline-none focus:border-[#2e7d4f] cursor-pointer"
            >
              <option value="relevan">Urutkan: Relevan</option>
              <option value="harga_asc">Harga Terendah</option>
              <option value="harga_desc">Harga Tertinggi</option>
              <option value="stok_desc">Stok Terbanyak</option>
            </select>
          </div>
        </div>

        {/* Grid produk */}
        {fetchError ? (
          <div className="py-16 bg-white rounded-[4px] border border-[#e8e8e8] text-center px-4">
            <p className="text-[14px] text-[#333] mb-3">{fetchError}</p>
            <button
              type="button"
              onClick={loadProducts}
              className="px-4 py-1.5 bg-[#2e7d4f] hover:bg-[#24663f] text-white text-[13px] rounded-[4px]"
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {isLoading ? (
              [...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-[4px] border border-[#e8e8e8] overflow-hidden animate-pulse"
                >
                  <div className="aspect-square bg-[#eaeaea]" />
                  <div className="p-2.5 space-y-2">
                    <div className="h-3 bg-[#eaeaea] rounded w-4/5" />
                    <div className="h-4 bg-[#eaeaea] rounded w-1/2" />
                    <div className="h-2.5 bg-[#eaeaea] rounded w-2/3 mt-2" />
                  </div>
                </div>
              ))
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product) => {
                const isOwner =
                  isLoggedIn &&
                  user?.id != null &&
                  String(user.id) === String(product.farmer_id);

                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isOwner={isOwner}
                    onDeleteRequest={setProductToDelete}
                  />
                );
              })
            ) : (
              <div className="col-span-full py-16 bg-white rounded-[4px] border border-[#e8e8e8] text-center px-4">
                <p className="text-[14px] font-medium text-[#333] mb-1">
                  Produk tidak ditemukan
                </p>
                <p className="text-[12.5px] text-[#777] mb-4">
                  Coba kata kunci lain atau ganti kategori.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("Semua");
                  }}
                  className="px-4 py-1.5 bg-[#2e7d4f] hover:bg-[#24663f] text-white text-[13px] rounded-[4px]"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#e5e5e5] mt-10 pb-20 md:pb-0 text-[#555]">
        <div className="max-w-[1200px] mx-auto px-4 pt-9 pb-7">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wide text-[#222] mb-3">
                Layanan Pembeli
              </h4>
              <ul className="space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryFromFooter("Semua")}
                    className={`${footerLink} text-left`}
                  >
                    Katalog Produk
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
                    Lacak Pesanan
                  </Link>
                </li>
                <li>
                  <Link
                    to={isLoggedIn ? "/chat" : "/login"}
                    className={footerLink}
                  >
                    Chat Penjual
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wide text-[#222] mb-3">
                Kategori
              </h4>
              <ul className="space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryFromFooter("Bunga")}
                    className={`${footerLink} text-left`}
                  >
                    Bunga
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
                    Bibit Buah
                  </button>
                </li>
                <li>
                  <Link
                    to={isLoggedIn ? "/open-shop" : "/register"}
                    className={footerLink}
                  >
                    Buka Toko
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wide text-[#222] mb-3">
                Pembayaran
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {["Transfer Bank", "QRIS", "E-Wallet", "COD"].map((method) => (
                  <span
                    key={method}
                    className="px-2 py-1 bg-[#fafafa] border border-[#e5e5e5] rounded-[2px] text-[11.5px] text-[#333]"
                  >
                    {method}
                  </span>
                ))}
              </div>
              <h4 className="text-[12px] font-bold uppercase tracking-wide text-[#222] mt-4 mb-2">
                Pengiriman
              </h4>
              <p className="text-[12.5px] text-[#666]">
                Diantar langsung dari kebun penjual.
              </p>
            </div>

            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-wide text-[#222] mb-3">
                KebunKita
              </h4>
              <p className="text-[12.5px] text-[#666] leading-relaxed">
                Marketplace jual beli bunga, tanaman hias, dan bibit buah
                langsung dari kebun penjualnya. Pembayaran diteruskan ke penjual
                setelah pesanan diterima pembeli.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#eeeeee] flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#888]">
            <span>© {new Date().getFullYear()} KebunKita.</span>
            <span>Medan, Indonesia</span>
          </div>
        </div>
      </footer>

      {/* Modal konfirmasi hapus */}
      {productToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => !isDeleting && setProductToDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-[6px] border border-[#e5e5e5] shadow-lg p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[15px] font-semibold text-[#222]">
              Hapus produk?
            </h3>
            <p className="text-[13px] text-[#666] mt-1.5 leading-relaxed">
              Produk{" "}
              <span className="font-medium text-[#222]">
                {productToDelete.name}
              </span>{" "}
              akan dihapus permanen.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setProductToDelete(null)}
                className="px-3.5 py-1.5 text-[13px] text-[#444] border border-[#dcdcdc] hover:bg-[#f5f5f5] rounded-[4px] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-3.5 py-1.5 text-[13px] font-medium text-white bg-red-600 hover:bg-red-700 rounded-[4px] disabled:opacity-60"
              >
                {isDeleting ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-5 right-4 z-50 text-white text-[12.5px] px-4 py-2.5 rounded-[4px] shadow-md ${
            toast.type === "error" ? "bg-red-600" : "bg-[#222]"
          }`}
        >
          {toast.message}
        </div>
      )}

      <MobileBottomNav />
    </div>
  );
}
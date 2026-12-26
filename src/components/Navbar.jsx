import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, X, ShoppingCart, ChevronDown } from "lucide-react";
import NotificationBell from "./NotificationBell";

export default function Navbar({
  searchQuery = "",
  onSearchChange,
  onSearchSubmit,
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);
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

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSearchSubmit) onSearchSubmit(searchQuery);
  };

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";

  return (
    <header className="sticky top-0 z-50 bg-[#2e7d4f] text-white">
      {/* Bar atas (desktop) */}
      <div className="hidden md:block border-b border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 h-8 flex items-center justify-between text-[12px]">
          <div className="flex items-center gap-4">
            {user?.role === "admin" ? (
              <>
                <Link to="/admin" className={topLink}>
                  Admin Centre
                </Link>
                <span className="text-white/50">Mode Administrator</span>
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
                  Mulai Jual
                </Link>
                <span className="text-white/50">
                  Bunga, tanaman hias, dan bibit buah langsung dari kebun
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

      {/* Bar utama */}
      <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2.5 md:py-3.5 flex items-center gap-3 md:gap-9">
        <Link
          to="/"
          className="hidden md:block shrink-0 text-[26px] font-bold tracking-tight leading-none"
        >
          KebunKita
        </Link>

        <form
          onSubmit={handleFormSubmit}
          className="flex-1 min-w-0 bg-white rounded-[4px] p-[3px] flex items-center text-[#222]"
        >
          <input
            type="text"
            placeholder="Cari bunga, bibit buah, tanaman hias, atau toko..."
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="flex-1 min-w-0 px-3 py-1.5 text-[13.5px] placeholder-[#9a9a9a] focus:outline-none bg-transparent"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange?.("")}
              className="px-2 text-[#9a9a9a] hover:text-[#555] shrink-0"
              aria-label="Hapus pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="h-[34px] w-[52px] md:w-[60px] bg-[#225d3b] hover:bg-[#1b4b2f] text-white rounded-[3px] flex items-center justify-center shrink-0 transition-colors"
            title="Cari"
          >
            <Search className="w-[17px] h-[17px]" />
          </button>
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={isLoggedIn ? "/cart" : "/login"}
            className="p-1.5 hover:opacity-80 transition-opacity"
            title="Keranjang Belanja"
            aria-label="Keranjang Belanja"
          >
            <ShoppingCart className="w-6 h-6" strokeWidth={1.8} />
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
  );
}
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  MessageCircle,
  X,
  Plus,
  Minus,
  Package,
  ClipboardList,
  BarChart3,
  User,
  Store,
  ImagePlus,
  Check,
  Loader2,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";
const STORAGE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

function resolvePublicUrl(path) {
  if (!path) return "";
  const raw = String(path).trim();
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `${STORAGE_URL}/${raw.replace(/^\/+/, "")}`;
}

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });
  const [shopInfo, setShopInfo] = useState(null);

  // Daftar Kategori (otomatis diperbarui dari API jika tersedia)
  const [categories, setCategories] = useState([
    { id: 1, name: "Bibit Bunga" },
    { id: 2, name: "Tanaman Hias" },
    { id: 3, name: "Bunga" },
    { id: 4, name: "Bibit Buah" },
  ]);

  // State Form
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("1");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("pot");
  const [stock, setStock] = useState("0");

  // State Galeri Foto (gabungan foto lama dari server + foto baru, maks. 4)
  const [photoItems, setPhotoItems] = useState([]);
  const photoItemsRef = useRef([]);

  // State UI/UX
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const menuRef = useRef(null);
  const fileInputRef = useRef(null);
  const toastTimer = useRef(null);
  const redirectTimer = useRef(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  useEffect(() => {
    photoItemsRef.current = photoItems;
  }, [photoItems]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
      photoItemsRef.current.forEach((item) => {
        if (item.type === "new" && item.url) {
          URL.revokeObjectURL(item.url);
        }
      });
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

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  useEffect(() => {
    if (token) {
      fetch(`${API_BASE}/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((userData) => {
          if (!userData) return;
          const u = userData.data || userData;
          setCurrentUser(u);
          localStorage.setItem("user", JSON.stringify(u));
        })
        .catch(() => {});

      fetch(`${API_BASE}/my-shop`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
          if (result?.success && result.data) {
            setShopInfo(result.data);
            setAvatarFailed(false);
          }
        })
        .catch(() => {});
    }

    fetch(`${API_BASE}/categories`, {
      headers: { Accept: "application/json" },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (!result) return;
        const list = Array.isArray(result.data)
          ? result.data
          : Array.isArray(result)
          ? result
          : [];
        if (list.length > 0) setCategories(list);
      })
      .catch(() => {});

    const timer = setTimeout(() => {
      fetch(`${API_BASE}/products/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => res.json())
        .then((result) => {
          const product = result.data;
          if (result.success && product) {
            setName(product.name || "");
            setCategoryId(String(product.category_id ?? "1"));
            setDescription(product.description || "");
            setPrice(product.price ?? "");
            setUnit(product.unit || "pot");
            setStock(String(product.stock ?? 0));

            const existingPaths =
              Array.isArray(product.images) && product.images.length > 0
                ? product.images.filter(Boolean)
                : product.image
                ? [product.image]
                : [];

            setPhotoItems(
              existingPaths.map((path) => ({
                type: "existing",
                path,
                url: resolvePublicUrl(path),
              }))
            );
          } else {
            showToast("Produk tidak ditemukan.", "error");
            if (redirectTimer.current) clearTimeout(redirectTimer.current);
            redirectTimer.current = setTimeout(
              () => navigate("/manage-products"),
              1500
            );
          }
        })
        .catch(() => {
          showToast("Gagal memuat data produk.", "error");
        })
        .finally(() => setInitialLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [id, token, navigate]);

  const handleAddPhotos = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const remainingSlots = 4 - photoItems.length;
    if (remainingSlots <= 0) {
      showToast("Maksimal 4 foto produk.", "error");
      e.target.value = "";
      return;
    }

    const newItems = [];
    for (const file of selectedFiles.slice(0, remainingSlots)) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`File "${file.name}" melebihi ukuran maksimal 2MB.`, "error");
        continue;
      }
      newItems.push({
        type: "new",
        file,
        url: URL.createObjectURL(file),
      });
    }

    if (selectedFiles.length > remainingSlots) {
      showToast(
        "Maksimal 4 foto produk, sebagian foto tidak ditambahkan.",
        "error"
      );
    }

    if (newItems.length > 0) {
      setPhotoItems((prev) => [...prev, ...newItems]);
    }

    e.target.value = "";
  };

  const handleRemovePhoto = (indexToRemove) => {
    setPhotoItems((prev) => {
      const target = prev[indexToRemove];
      if (target?.type === "new" && target.url) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((_, idx) => idx !== indexToRemove);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim() || price === "") {
      showToast("Nama produk dan harga wajib diisi.", "error");
      return;
    }

    if (stock === "" || Number(stock) < 0) {
      showToast("Jumlah stok tidak boleh kurang dari 0.", "error");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("category_id", categoryId);
    formData.append("name", name.trim());
    formData.append("description", description);
    formData.append("price", price);
    formData.append("unit", unit);
    formData.append("stock", parseInt(stock, 10));

    // Kirim daftar foto lama yang tetap dipertahankan (atau marker kosong jika semua dihapus)
    const keptExisting = photoItems.filter((item) => item.type === "existing");
    const newUploads = photoItems.filter((item) => item.type === "new");

    if (keptExisting.length === 0 && newUploads.length === 0) {
      formData.append("existing_images", "");
    } else {
      keptExisting.forEach((item) => {
        formData.append("existing_images[]", item.path);
      });
    }

    newUploads.forEach((item) => {
      formData.append("images[]", item.file);
    });

    try {
      const response = await fetch(`${API_BASE}/products/${id}`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setLoading(false);
        setIsSuccess(true);
        showToast("Produk berhasil diperbarui.", "success");
        if (redirectTimer.current) clearTimeout(redirectTimer.current);
        redirectTimer.current = setTimeout(() => navigate(-1), 1500);
      } else {
        const firstErr = data.errors ? Object.values(data.errors)[0][0] : null;
        showToast(
          "Gagal memperbarui: " +
            (firstErr || data.message || "Data tidak valid"),
          "error"
        );
        setLoading(false);
      }
    } catch {
      showToast("Tidak bisa terhubung ke server.", "error");
      setLoading(false);
    }
  };

  const avatarPath =
    shopInfo?.logo || currentUser?.avatar || shopInfo?.user?.avatar;
  const avatarUrl = avatarPath ? resolvePublicUrl(avatarPath) : null;
  const displayShopName =
    shopInfo?.shop_name || currentUser?.name || "Toko KebunKita";

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8]";
  const cardTitle =
    "text-[15px] font-semibold text-[#1f1f1f] border-b border-[#efefef] pb-3";
  const sideGroup = "text-[11.5px] font-medium text-[#888] mb-1.5 px-3";
  const sideLink =
    "flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";
  const rowLabel =
    "md:col-span-3 text-[13px] md:text-[13.5px] text-[#555] md:text-right";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] text-[13px] md:text-[13.5px] text-[#222] focus:outline-none";
  const btnPrimary =
    "px-6 h-10 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const btnOutline =
    "px-5 h-10 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] relative pb-16 md:pb-0">
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-[70] w-[90%] max-w-md md:w-auto transition-all duration-300 ${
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

      {/* HEADER (seragam dengan ManageProducts.jsx & IncomingOrders.jsx) */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        <div className="hidden md:block border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
            <div className="flex items-center gap-4">
              <Link to="/" className={topLink}>
                Beranda Pembeli
              </Link>
              <Link to="/incoming-orders" className={topLink}>
                Pesanan Masuk
              </Link>
              <Link to="/analytics" className={topLink}>
                Statistik Toko
              </Link>
            </div>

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
                    {currentUser?.name
                      ? currentUser.name.charAt(0).toUpperCase()
                      : "S"}
                  </span>
                  <span className="max-w-[150px] truncate">
                    {currentUser?.name || "Akun Penjual"}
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

                    <div className="my-1 border-t border-[#efefef]" />
                    <Link
                      to="/manage-products"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3.5 py-2 hover:bg-[#f5f5f5] font-medium text-[#2e7d4f]"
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

                    {currentUser?.role === "admin" && (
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
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2.5 md:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="md:hidden w-8 h-8 rounded-[4px] hover:bg-white/10 flex items-center justify-center shrink-0"
              title="Kembali"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Link
              to="/"
              className="hidden md:inline-block text-[26px] font-bold tracking-tight leading-none text-white shrink-0"
            >
              KebunKita
            </Link>
            <span className="hidden md:inline-block h-5 w-px bg-white/30" />
            <span className="text-[15px] md:text-[16px] text-white md:text-white/90 truncate">
              <span className="md:hidden">Ubah Produk</span>
              <span className="hidden md:inline">Seller Centre</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>
            <Link
              to="/chat"
              className="md:hidden p-1.5 text-white hover:opacity-80 transition-opacity"
              title="Chat"
              aria-label="Chat"
            >
              <MessageCircle className="w-5 h-5" strokeWidth={1.8} />
            </Link>
            <Link
              to="/profile"
              className="hidden md:inline-block text-[12.5px] font-medium border border-white/45 hover:bg-white/10 px-3.5 py-1.5 rounded-[4px] transition-colors"
            >
              Profil & Foto Kebun
            </Link>
            <Link
              to={currentUser?.id ? `/shop/${currentUser.id}` : "/"}
              className="hidden md:inline-block text-[12.5px] font-medium bg-white/15 hover:bg-white/25 px-3.5 py-1.5 rounded-[4px] transition-colors"
            >
              Lihat Etalase Toko
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-2.5 md:px-4 pt-3 md:pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-start">
          {/* SIDEBAR (desktop) */}
          <aside
            className={`hidden lg:block lg:col-span-3 ${card} p-4 space-y-4`}
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[#efefef]">
              {avatarUrl && !avatarFailed ? (
                <img
                  src={avatarUrl}
                  alt={displayShopName}
                  onError={() => setAvatarFailed(true)}
                  className="w-11 h-11 rounded-full object-cover border border-[#e5e5e5] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] font-bold text-[16px] flex items-center justify-center shrink-0">
                  {displayShopName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-[14px] text-[#222] truncate">
                  {displayShopName}
                </div>
                <div className="text-[12px] text-[#2e7d4f]">
                  Penjual Terverifikasi
                </div>
              </div>
            </div>

            <div>
              <div className={sideGroup}>Produk & Rekening</div>
              <div className="space-y-0.5">
                <Link
                  to="/manage-products"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[4px] bg-[#eef6f1] text-[#2e7d4f] font-medium text-[13px]"
                >
                  <Package className="w-4 h-4 shrink-0" />
                  <span>Produk Saya & Rekening Toko</span>
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Pesanan & Performa</div>
              <div className="space-y-0.5">
                <Link to="/incoming-orders" className={sideLink}>
                  <ClipboardList className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Pesanan Masuk</span>
                </Link>
                <Link to="/analytics" className={sideLink}>
                  <BarChart3 className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Statistik & Saldo Toko</span>
                </Link>
                <Link to="/chat" className={sideLink}>
                  <MessageCircle className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Chat Pembeli</span>
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Toko & Profil</div>
              <div className="space-y-0.5">
                <Link to="/profile" className={sideLink}>
                  <User className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Edit Profil & Foto Kebun</span>
                </Link>
                {currentUser?.id && (
                  <Link to={`/shop/${currentUser.id}`} className={sideLink}>
                    <Store className="w-4 h-4 shrink-0 text-[#757575]" />
                    <span>Lihat Etalase Publik</span>
                  </Link>
                )}
              </div>
            </div>
          </aside>

          {/* KONTEN UTAMA: FORM EDIT PRODUK */}
          <div className="lg:col-span-9 space-y-3 min-w-0">
            {/* Tab navigasi ringkas (HP/tablet) */}
            <nav
              className={`lg:hidden ${card} flex overflow-x-auto no-scrollbar px-1`}
            >
              {[
                { to: "/manage-products", label: "Produk Saya", active: true },
                { to: "/incoming-orders", label: "Pesanan Masuk" },
                { to: "/analytics", label: "Statistik & Saldo" },
                { to: "/profile", label: "Profil & Kebun" },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors ${
                    item.active
                      ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                      : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div
              className={`hidden md:flex ${card} px-5 py-4 items-center justify-between gap-3`}
            >
              <div>
                <h1 className="text-[17px] font-semibold text-[#1f1f1f]">
                  Ubah Informasi Produk
                </h1>
                <p className="text-[12.5px] text-[#757575] mt-0.5">
                  Perbarui foto, harga, stok, atau deskripsi bunga, tanaman
                  hias, dan bibit buahmu
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#555] hover:text-[#2e7d4f] rounded-[4px] text-[13px] font-medium transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Batal Edit</span>
              </button>
            </div>

            {initialLoading ? (
              <div className={`${card} p-5 md:p-6 space-y-5 animate-pulse`}>
                <div className="h-5 bg-[#eaeaea] rounded w-1/4" />
                <div className="flex gap-4 items-center">
                  <div className="w-24 h-24 bg-[#eaeaea] rounded-[4px] shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 bg-[#eaeaea] rounded w-2/3" />
                    <div className="h-4 bg-[#eaeaea] rounded w-1/2" />
                  </div>
                </div>
                <div className="h-24 bg-[#eaeaea] rounded-[4px] w-full" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {/* Kartu 1: Informasi Dasar */}
                <div className={`${card} p-4 md:p-6 space-y-5`}>
                  <h2 className={cardTitle}>Informasi Dasar</h2>

                  {/* Foto Produk (Maksimal 4 foto) */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                    <label className={`${rowLabel} md:pt-2`}>Foto Produk</label>
                    <div className="md:col-span-9 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-3">
                        {photoItems.map((item, index) => (
                          <div
                            key={
                              item.type === "existing"
                                ? `existing-${item.path}-${index}`
                                : `new-${item.url}`
                            }
                            className={`relative w-24 h-24 rounded-[4px] overflow-hidden border bg-[#fafafa] shrink-0 ${
                              index === 0
                                ? "border-[#2e7d4f]"
                                : "border-[#d4d4d4]"
                            }`}
                          >
                            <img
                              src={item.url}
                              alt={`Foto ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {index === 0 && (
                              <span className="absolute bottom-0 inset-x-0 bg-[#2e7d4f]/90 text-white text-[10px] font-medium text-center py-0.5">
                                Foto Utama
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(index)}
                              className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white w-5 h-5 rounded-full flex items-center justify-center transition-colors"
                              title="Hapus foto"
                              aria-label="Hapus foto"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}

                        {photoItems.length < 4 && (
                          <label
                            htmlFor="editImageInput"
                            className="w-24 h-24 border border-dashed border-[#c8c8c8] hover:border-[#2e7d4f] bg-[#fafafa] hover:bg-[#f4faf6] rounded-[4px] flex flex-col items-center justify-center gap-1 cursor-pointer text-[#757575] hover:text-[#2e7d4f] transition-colors shrink-0"
                          >
                            <ImagePlus className="w-5 h-5" strokeWidth={1.7} />
                            <span className="text-[11px] font-medium">
                              Tambah foto
                            </span>
                            <span className="text-[10px] text-[#999] tabular-nums">
                              ({photoItems.length}/4)
                            </span>
                          </label>
                        )}

                        <input
                          ref={fileInputRef}
                          id="editImageInput"
                          type="file"
                          accept="image/jpeg,image/png,image/jpg,image/webp"
                          multiple
                          onChange={handleAddPhotos}
                          className="hidden"
                        />
                      </div>

                      <div className="text-[12px] text-[#757575]">
                        Atur hingga 4 foto produk (JPG, PNG, atau WEBP, maks.
                        2MB per foto). Foto pertama menjadi Foto Utama.
                      </div>
                    </div>
                  </div>

                  {/* Nama Produk */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center">
                    <label className={rowLabel}>
                      <span className="text-red-500 mr-1">*</span>Nama Produk
                    </label>
                    <div className="md:col-span-9">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={inputBase}
                        required
                      />
                    </div>
                  </div>

                  {/* Kategori */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center">
                    <label className={rowLabel}>
                      <span className="text-red-500 mr-1">*</span>Kategori
                    </label>
                    <div className="md:col-span-9">
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className={`${inputBase} bg-white`}
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={String(cat.id)}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Deskripsi Produk */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                    <label className={`${rowLabel} md:pt-2`}>
                      <span className="text-red-500 mr-1">*</span>Deskripsi
                      Produk
                    </label>
                    <div className="md:col-span-9">
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows="4"
                        className={inputBase}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Kartu 2: Informasi Penjualan */}
                <div className={`${card} p-4 md:p-6 space-y-5`}>
                  <h2 className={cardTitle}>Informasi Penjualan</h2>

                  {/* Harga & Satuan */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center">
                    <label className={rowLabel}>
                      <span className="text-red-500 mr-1">*</span>Harga & Satuan
                    </label>
                    <div className="md:col-span-9 flex flex-col sm:flex-row gap-3">
                      <div className="flex items-center border border-[#d4d4d4] focus-within:border-[#2e7d4f] rounded-[4px] overflow-hidden flex-1">
                        <span className="bg-[#f8f8f8] px-3 py-2.5 text-[13px] font-medium text-[#666] border-r border-[#d4d4d4]">
                          Rp
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          className="w-full px-3 py-2.5 text-[13px] md:text-[13.5px] tabular-nums focus:outline-none"
                          required
                        />
                      </div>

                      <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        className="sm:w-52 shrink-0 px-3.5 py-2.5 border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] text-[13px] md:text-[13.5px] bg-white text-[#444] focus:outline-none"
                      >
                        <option value="pot">Per pot (/ pot)</option>
                        <option value="polybag">Per polybag (/ polybag)</option>
                        <option value="batang">Per batang (/ batang)</option>
                        <option value="tangkai">Per tangkai (/ tangkai)</option>
                        <option value="pcs">Per pcs (/ pcs)</option>
                        <option value="pack">Per pack (/ pack)</option>
                        <option value="paket">Per paket (/ paket)</option>
                      </select>
                    </div>
                  </div>

                  {/* Stok Tersedia */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                    <label className={`${rowLabel} md:pt-2.5`}>
                      <span className="text-red-500 mr-1">*</span>Stok Tersedia
                    </label>
                    <div className="md:col-span-9 space-y-1.5">
                      <div className="flex items-center gap-2 max-w-xs">
                        <button
                          type="button"
                          onClick={() =>
                            setStock((prev) =>
                              String(Math.max(0, Number(prev || 0) - 1))
                            )
                          }
                          aria-label="Kurangi stok"
                          className="w-10 h-10 border border-[#d4d4d4] hover:border-[#2e7d4f] rounded-[4px] flex items-center justify-center text-[#555] hover:text-[#2e7d4f] shrink-0 transition-colors"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={stock}
                          onChange={(e) => setStock(e.target.value)}
                          className={`${inputBase} text-center font-semibold tabular-nums`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setStock((prev) => String(Number(prev || 0) + 1))
                          }
                          aria-label="Tambah stok"
                          className="w-10 h-10 border border-[#d4d4d4] hover:border-[#2e7d4f] rounded-[4px] flex items-center justify-center text-[#555] hover:text-[#2e7d4f] shrink-0 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <span className="text-[13px] text-[#757575] shrink-0">
                          {unit || "pot"}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#757575]">
                        Ubah ke <strong>0</strong> jika produk sedang habis /
                        tidak tersedia sementara.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Aksi Simpan */}
                <div
                  className={`${card} px-4 md:px-5 py-3.5 md:py-4 flex items-center justify-end gap-2.5`}
                >
                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className={`${btnOutline} flex-1 sm:flex-none`}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading || isSuccess}
                    className={`${btnPrimary} flex-1 sm:flex-none ${
                      isSuccess ? "disabled:bg-[#2e7d4f]" : ""
                    }`}
                  >
                    {isSuccess ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Tersimpan</span>
                      </>
                    ) : loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      "Simpan Perubahan"
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#e5e5e5] mt-8 py-4 px-4 text-center text-[12px] text-[#888]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      {/* NAVIGASI BAWAH (HP) */}
      <MobileBottomNav />
    </div>
  );
}
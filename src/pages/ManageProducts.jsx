import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  MessageCircle,
  Search,
  X,
  Plus,
  Minus,
  Package,
  ClipboardList,
  BarChart3,
  Wallet,
  Store,
  User,
  ImagePlus,
  Pencil,
  Trash2,
  AlertTriangle,
  Check,
  Info,
  Loader2,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";
const STORAGE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

const PAYMENT_METHODS = [
  {
    id: "BRI",
    label: "Bank BRI",
    group: "bank",
    placeholder: "Contoh: 123401005678532",
  },
  {
    id: "BCA",
    label: "Bank BCA",
    group: "bank",
    placeholder: "Contoh: 5420123456",
  },
  {
    id: "Mandiri",
    label: "Bank Mandiri",
    group: "bank",
    placeholder: "Contoh: 1050012345678",
  },
  {
    id: "BSI",
    label: "Bank BSI",
    group: "bank",
    placeholder: "Contoh: 7123456789",
  },
  {
    id: "DANA",
    label: "DANA",
    group: "ewallet",
    placeholder: "Contoh: 081234567890",
  },
  {
    id: "GoPay",
    label: "GoPay",
    group: "ewallet",
    placeholder: "Contoh: 081234567890",
  },
  {
    id: "OVO",
    label: "OVO",
    group: "ewallet",
    placeholder: "Contoh: 081234567890",
  },
  {
    id: "ShopeePay",
    label: "ShopeePay",
    group: "ewallet",
    placeholder: "Contoh: 081234567890",
  },
];

const ALLOWED_BANKS = PAYMENT_METHODS.map((m) => m.id);

const PAYMENT_LOGOS = {
  BRI: "https://upload.wikimedia.org/wikipedia/commons/6/68/BANK_BRI_logo.svg",
  BCA: "https://upload.wikimedia.org/wikipedia/commons/5/5c/Bank_Central_Asia.svg",
  Mandiri:
    "https://upload.wikimedia.org/wikipedia/commons/a/ad/Bank_Mandiri_logo_2016.svg",
  BSI: "https://upload.wikimedia.org/wikipedia/commons/a/a0/Bank_Syariah_Indonesia.svg",
  DANA: "https://upload.wikimedia.org/wikipedia/commons/7/72/Logo_dana_blue.svg",
  OVO: "https://upload.wikimedia.org/wikipedia/commons/e/eb/Logo_ovo_purple.svg",
  ShopeePay: "https://upload.wikimedia.org/wikipedia/commons/f/fe/Shopee.svg",
};

function GoPayLogo({ size = "md" }) {
  const isLg = size === "lg";
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0 select-none">
      <svg
        className={isLg ? "w-5 h-5" : "w-4 h-4"}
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
          isLg ? "text-[16px]" : "text-[14px]"
        }`}
      >
        gopay
      </span>
    </span>
  );
}

function PaymentLogo({ code, size = "md" }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [code]);

  if (code === "GoPay") {
    return <GoPayLogo size={size} />;
  }

  const logoUrl = PAYMENT_LOGOS[code];
  const sizeClass =
    size === "lg" ? "h-6 max-w-[96px]" : "h-5 max-w-[82px]";

  if (!logoUrl || imgError) {
    return (
      <span className="inline-block px-2.5 py-1 bg-[#eef6f1] border border-[#cde3d5] text-[#2e7d4f] text-[12px] font-semibold rounded-[3px]">
        {code}
      </span>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={code}
      onError={() => setImgError(true)}
      className={`${sizeClass} w-auto object-contain shrink-0`}
    />
  );
}

function resolvePublicUrl(path) {
  if (!path) return "";
  const raw = String(path).trim();
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `${STORAGE_URL}/${raw.replace(/^\/+/, "")}`;
}

export default function ManageProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([
    { id: 1, name: "Bibit Bunga" },
    { id: 2, name: "Tanaman Hias" },
    { id: 3, name: "Bunga" },
    { id: 4, name: "Bibit Buah" },
  ]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tab aktif Seller Centre: 'list' | 'add' | 'bank'
  const [activeSection, setActiveSection] = useState("list");
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchProduct, setSearchProduct] = useState("");

  // Form Tambah Produk (Mendukung maksimal 4 foto)
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [unit, setUnit] = useState("pot");
  const [categoryId, setCategoryId] = useState("1");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  // Pengaturan Rekening Pencairan Toko
  const [shopInfo, setShopInfo] = useState(null);
  const [bankName, setBankName] = useState("BRI");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [savingBank, setSavingBank] = useState(false);

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const fileInputRef = useRef(null);
  const imagePreviewsRef = useRef([]);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimerRef = useRef(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  useEffect(() => {
    imagePreviewsRef.current = imagePreviews;
  }, [imagePreviews]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      imagePreviewsRef.current.forEach((url) => URL.revokeObjectURL(url));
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
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, message, type });
    toastTimerRef.current = setTimeout(
      () => setToast({ show: false, message: "", type: "" }),
      3200
    );
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE}/categories`, {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const result = await res.json();
        const list = Array.isArray(result.data)
          ? result.data
          : Array.isArray(result)
          ? result
          : [];
        if (list.length > 0) {
          setCategories(list);
          setCategoryId(String(list[0].id));
        }
      }
    } catch (err) {
      console.error("Menggunakan kategori default:", err);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API_BASE}/farmer/products`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const result = await response.json();
      if (result.success) {
        setProducts(Array.isArray(result.data) ? result.data : []);
      }
    } catch (err) {
      console.error("Gagal mengambil data produk:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchShopBankSettings = async () => {
    try {
      const res = await fetch(`${API_BASE}/my-shop`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const result = await res.json();
      const shop = result.success ? result.data : null;

      // Wajib isi profil toko dan disetujui Admin sebelum bisa akses Seller Centre
      if (!shop || shop.status !== "approved") {
        navigate("/open-shop", { replace: true });
        return;
      }

      setShopInfo(shop);
      setAvatarFailed(false);
      setBankName(
        ALLOWED_BANKS.includes(shop.bank_name) ? shop.bank_name : "BRI"
      );
      setAccountNumber(shop.account_number || "");
      setAccountHolder(shop.account_holder || "");
    } catch (err) {
      console.error("Gagal memuat pengaturan rekening toko:", err);
      navigate("/open-shop", { replace: true });
    }
  };

  const fetchCurrentUser = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        const userData = await res.json();
        const u = userData.data || userData;
        setUser(u);
        localStorage.setItem("user", JSON.stringify(u));
      }
    } catch (err) {
      console.error("Gagal sinkronisasi profil user:", err);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchCurrentUser();
    fetchCategories();
    fetchProducts();
    fetchShopBankSettings();
  }, [token]);

  const handleImagesChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const remainingSlots = 4 - images.length;
    if (remainingSlots <= 0) {
      showToast("Maksimal 4 foto produk.", "error");
      e.target.value = "";
      return;
    }

    const validFiles = [];
    for (const file of selectedFiles.slice(0, remainingSlots)) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`File "${file.name}" melebihi ukuran maksimal 2MB.`, "error");
        continue;
      }
      validFiles.push(file);
    }

    if (selectedFiles.length > remainingSlots) {
      showToast(
        "Maksimal 4 foto produk, sebagian foto tidak ditambahkan.",
        "error"
      );
    }

    if (validFiles.length > 0) {
      setImages((prev) => [...prev, ...validFiles]);
      setImagePreviews((prev) => [
        ...prev,
        ...validFiles.map((f) => URL.createObjectURL(f)),
      ]);
    }

    e.target.value = "";
  };

  const handleRemoveImage = (indexToRemove) => {
    URL.revokeObjectURL(imagePreviews[indexToRemove]);
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setImagePreviews((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const resetForm = () => {
    imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    setName("");
    setPrice("");
    setStock("10");
    setUnit("pot");
    setCategoryId(categories[0] ? String(categories[0].id) : "1");
    setDescription("");
    setImages([]);
    setImagePreviews([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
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

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("price", price);
    formData.append("stock", parseInt(stock, 10));
    formData.append("unit", unit);
    formData.append("category_id", categoryId);

    if (description) formData.append("description", description);
    images.forEach((file) => {
      formData.append("images[]", file);
    });

    try {
      const response = await fetch(`${API_BASE}/farmer/products`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: formData,
      });

      const data = await response.json();
      if (response.ok && data.success) {
        showToast("Produk berhasil ditambahkan ke etalase toko.", "success");
        resetForm();
        await fetchProducts();
        setActiveSection("list");
      } else {
        const firstErr = data.errors ? Object.values(data.errors)[0][0] : null;
        showToast(
          "Gagal menambah produk: " +
            (firstErr || data.message || "Error tidak diketahui"),
          "error"
        );
      }
    } catch (err) {
      console.error("Gagal submit:", err);
      showToast("Terjadi kesalahan pada sistem.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveBankAccount = async (e) => {
    e.preventDefault();
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      showToast(
        "Bank/E-Wallet, Nomor Rekening, dan Atas Nama wajib diisi.",
        "error"
      );
      return;
    }

    setSavingBank(true);
    try {
      const response = await fetch(`${API_BASE}/farmer/payouts/bank-account`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          bank_name: bankName.trim(),
          account_number: accountNumber.trim(),
          account_holder: accountHolder.trim(),
        }),
      });
      const result = await response.json();

      if (response.ok && result.success) {
        showToast(
          result.message || "Rekening pencairan toko berhasil disimpan.",
          "success"
        );
        fetchShopBankSettings();
      } else {
        const firstErr = result.errors
          ? Object.values(result.errors)[0][0]
          : null;
        showToast(
          firstErr || result.message || "Gagal menyimpan rekening toko.",
          "error"
        );
      }
    } catch {
      showToast("Terjadi kesalahan koneksi ke server.", "error");
    } finally {
      setSavingBank(false);
    }
  };

  const handleDelete = async (id, productName) => {
    if (
      !window.confirm(
        `Yakin ingin menghapus "${productName}" dari etalase toko?`
      )
    )
      return;

    try {
      const response = await fetch(`${API_BASE}/farmer/products/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        showToast(`"${productName}" berhasil dihapus dari etalase.`, "success");
        fetchProducts();
      } else {
        showToast("Gagal menghapus produk.", "error");
      }
    } catch (err) {
      console.error("Gagal hapus:", err);
      showToast("Kesalahan jaringan saat menghapus produk.", "error");
    }
  };

  const getCategoryName = (product) => {
    if (product.category?.name) return product.category.name;
    const found = categories.find(
      (c) => String(c.id) === String(product.category_id)
    );
    return found ? found.name : "Bunga";
  };

  const getCategoryBadgeClass = (product) => {
    const label = getCategoryName(product).toLowerCase();
    if (String(product.category_id) === "4" || label.includes("buah")) {
      return "bg-[#fffbeb] text-[#b45309] border-[#fde68a]";
    }
    if (String(product.category_id) === "1" || label.includes("bibit")) {
      return "bg-[#eef6f1] text-[#2e7d4f] border-[#cde3d5]";
    }
    return "bg-[#f5f5f5] text-[#444] border-[#e0e0e0]";
  };

  const filteredProducts = products.filter((p) => {
    const matchCat =
      filterCategory === "all" ||
      String(p.category_id) === String(filterCategory);
    const matchSearch = (p.name || "")
      .toLowerCase()
      .includes(searchProduct.toLowerCase());
    return matchCat && matchSearch;
  });

  const sectionTitle = {
    list: "Produk Saya",
    add: "Tambah Produk Baru",
    bank: "Rekening Toko",
  }[activeSection];

  const handleMobileBack = () => {
    if (activeSection !== "list") {
      setActiveSection("list");
    } else {
      navigate("/");
    }
  };

  const bankIncomplete = !accountNumber || !accountHolder;
  const avatarPath = shopInfo?.logo || user?.avatar || shopInfo?.user?.avatar;
  const avatarUrl = avatarPath ? resolvePublicUrl(avatarPath) : null;
  const displayShopName = shopInfo?.shop_name || user?.name || "Toko Penjual";

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8]";
  const cardTitle =
    "text-[15px] font-semibold text-[#1f1f1f] border-b border-[#efefef] pb-3";
  const sideGroup = "text-[11.5px] font-medium text-[#888] mb-1.5 px-3";
  const sideLink =
    "flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";
  const sideBtn = (active) =>
    `w-full text-left px-3 py-2 rounded-[4px] text-[13px] flex items-center justify-between gap-2 transition-colors ${
      active
        ? "bg-[#eef6f1] text-[#2e7d4f] font-medium"
        : "text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f]"
    }`;
  const rowLabel =
    "md:col-span-3 text-[13px] md:text-[13.5px] text-[#555] md:text-right";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] text-[13px] md:text-[13.5px] text-[#222] focus:outline-none";
  const btnPrimary =
    "px-5 h-10 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const btnOutline =
    "px-5 h-10 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-16 md:pb-0">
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

      {/* HEADER (seragam dengan ProductDetail.jsx, Cart.jsx & IncomingOrders.jsx) */}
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
                    {user?.name ? user.name.charAt(0).toUpperCase() : "S"}
                  </span>
                  <span className="max-w-[150px] truncate">
                    {user?.name || "Akun Penjual"}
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
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2.5 md:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleMobileBack}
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
              <span className="md:hidden">{sectionTitle}</span>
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
              to={user?.id ? `/shop/${user.id}` : "/"}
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
              <div className={sideGroup}>Produk</div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => setActiveSection("list")}
                  className={sideBtn(activeSection === "list")}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Package
                      className={`w-4 h-4 shrink-0 ${
                        activeSection === "list"
                          ? "text-[#2e7d4f]"
                          : "text-[#757575]"
                      }`}
                    />
                    <span>Produk Saya</span>
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 leading-5 rounded-full tabular-nums ${
                      activeSection === "list"
                        ? "bg-[#2e7d4f] text-white"
                        : "bg-[#efefef] text-[#666]"
                    }`}
                  >
                    {products.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection("add")}
                  className={sideBtn(activeSection === "add")}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Plus
                      className={`w-4 h-4 shrink-0 ${
                        activeSection === "add"
                          ? "text-[#2e7d4f]"
                          : "text-[#757575]"
                      }`}
                    />
                    <span>Tambah Produk Baru</span>
                  </span>
                </button>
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
              <div className={sideGroup}>Keuangan Toko</div>
              <button
                type="button"
                onClick={() => setActiveSection("bank")}
                className={sideBtn(activeSection === "bank")}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Wallet
                    className={`w-4 h-4 shrink-0 ${
                      activeSection === "bank"
                        ? "text-[#2e7d4f]"
                        : "text-[#757575]"
                    }`}
                  />
                  <span>Rekening Toko</span>
                </span>
                {bankIncomplete && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                    title="Rekening pencairan belum diatur"
                  />
                )}
              </button>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Toko & Profil</div>
              <div className="space-y-0.5">
                <Link to="/profile" className={sideLink}>
                  <User className="w-4 h-4 shrink-0 text-[#757575]" />
                  <span>Edit Profil & Foto Kebun</span>
                </Link>
                {user?.id && (
                  <Link to={`/shop/${user.id}`} className={sideLink}>
                    <Store className="w-4 h-4 shrink-0 text-[#757575]" />
                    <span>Lihat Etalase Publik</span>
                  </Link>
                )}
              </div>
            </div>
          </aside>

          {/* KONTEN UTAMA */}
          <div className="lg:col-span-9 space-y-3 min-w-0">
            {/* TAB BAGIAN (HP/tablet) */}
            <nav
              className={`lg:hidden ${card} flex overflow-x-auto no-scrollbar px-1`}
            >
              {[
                { id: "list", label: `Produk Saya (${products.length})` },
                { id: "add", label: "Tambah Produk" },
                { id: "bank", label: "Rekening Toko", dot: bankIncomplete },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors inline-flex items-center gap-1.5 tabular-nums ${
                    activeSection === tab.id
                      ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                      : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.dot && (
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                  )}
                </button>
              ))}
              <Link
                to="/incoming-orders"
                className="px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 border-transparent text-[#555] hover:text-[#2e7d4f] transition-colors"
              >
                Pesanan Masuk
              </Link>
              <Link
                to="/analytics"
                className="px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 border-transparent text-[#555] hover:text-[#2e7d4f] transition-colors"
              >
                Statistik & Saldo
              </Link>
              <Link
                to="/profile"
                className="px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 border-transparent text-[#555] hover:text-[#2e7d4f] transition-colors"
              >
                Profil & Kebun
              </Link>
              {user?.id && (
                <Link
                  to={`/shop/${user.id}`}
                  className="px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 border-transparent text-[#555] hover:text-[#2e7d4f] transition-colors"
                >
                  Lihat Toko
                </Link>
              )}
            </nav>

            {/* ===== PRODUK SAYA ===== */}
            {activeSection === "list" && (
              <>
                {shopInfo && bankIncomplete && (
                  <div className="bg-[#fffbeb] border border-[#fde68a] px-3.5 md:px-4 py-3 rounded-[4px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-[13px] text-[#92400e]">
                      <AlertTriangle className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
                      <span>
                        <strong>Info rekening toko:</strong> kamu belum mengatur
                        rekening bank / E-Wallet untuk pencairan hasil penjualan
                        dari Admin KebunKita.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection("bank")}
                      className="px-3.5 h-9 bg-[#b45309] hover:bg-[#92400e] text-white text-[12.5px] font-medium rounded-[4px] shrink-0 transition-colors"
                    >
                      Atur Rekening Toko
                    </button>
                  </div>
                )}

                <div className={`${card} overflow-hidden`}>
                  <div className="hidden md:flex px-5 py-4 border-b border-[#efefef] items-center justify-between gap-3">
                    <div>
                      <h1 className="text-[17px] font-semibold text-[#1f1f1f]">
                        Produk Saya
                      </h1>
                      <p className="text-[12.5px] text-[#757575] mt-0.5">
                        Kelola bunga, tanaman hias, dan bibit buah yang tampil
                        di etalase tokomu di KebunKita
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveSection("add")}
                      className={btnPrimary}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Produk Baru</span>
                    </button>
                  </div>

                  <div className="flex border-b border-[#efefef] px-1 md:px-2 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setFilterCategory("all")}
                      className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors tabular-nums ${
                        filterCategory === "all"
                          ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                          : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                      }`}
                    >
                      Semua ({products.length})
                    </button>
                    {categories.map((cat) => {
                      const count = products.filter(
                        (p) => String(p.category_id) === String(cat.id)
                      ).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setFilterCategory(String(cat.id))}
                          className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors tabular-nums ${
                            String(filterCategory) === String(cat.id)
                              ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                              : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                          }`}
                        >
                          {cat.name} ({count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-3 md:p-4 bg-[#f8f8f8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 md:gap-3">
                    <div className="relative w-full sm:w-80">
                      <Search className="w-4 h-4 text-[#999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Cari nama bunga, tanaman, atau bibit buah..."
                        value={searchProduct}
                        onChange={(e) => setSearchProduct(e.target.value)}
                        className="w-full bg-white border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] pl-9 pr-8 py-2 text-[13px] focus:outline-none"
                      />
                      {searchProduct && (
                        <button
                          type="button"
                          onClick={() => setSearchProduct("")}
                          aria-label="Hapus pencarian"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#333]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <span className="text-[12px] text-[#757575] text-right sm:text-left tabular-nums">
                      Menampilkan {filteredProducts.length} produk
                    </span>
                  </div>
                </div>

                {/* Daftar produk */}
                <div className={`${card} overflow-hidden`}>
                  {loading ? (
                    <div className="p-5 md:p-6 space-y-4 animate-pulse">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="flex gap-4 items-center">
                          <div className="w-16 h-16 bg-[#eaeaea] rounded-[4px] shrink-0" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 bg-[#eaeaea] rounded w-1/3" />
                            <div className="h-3 bg-[#eaeaea] rounded w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="py-14 md:py-16 px-4 text-center">
                      <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#f5f5f5] border border-[#e8e8e8] flex items-center justify-center">
                        <Package
                          className="w-6 h-6 text-[#999]"
                          strokeWidth={1.6}
                        />
                      </div>
                      <h3 className="font-semibold text-[15px] text-[#222] mb-1">
                        {products.length === 0
                          ? "Etalasemu masih kosong"
                          : "Produk tidak ditemukan"}
                      </h3>
                      <p className="text-[13px] text-[#757575] mb-5 max-w-sm mx-auto">
                        {products.length === 0
                          ? "Mulai unggah bunga, tanaman hias, atau bibit buahmu agar bisa dibeli pelanggan."
                          : "Coba ubah kata kunci pencarian atau filter kategori."}
                      </p>
                      {products.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveSection("add")}
                          className={btnPrimary}
                        >
                          <Plus className="w-4 h-4" />
                          <span>Unggah Produk Pertama</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="hidden md:grid grid-cols-12 bg-[#f8f8f8] px-5 py-3 border-b border-[#efefef] text-[12px] font-medium text-[#757575]">
                        <div className="col-span-5">Produk</div>
                        <div className="col-span-2 text-center">Kategori</div>
                        <div className="col-span-1 text-center">Stok</div>
                        <div className="col-span-2 text-right">
                          Harga / Satuan
                        </div>
                        <div className="col-span-2 text-center">Aksi</div>
                      </div>

                      <div className="divide-y divide-[#f0f0f0]">
                        {filteredProducts.map((product) => (
                          <div
                            key={product.id}
                            className="p-3.5 md:px-5 md:py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-4 hover:bg-[#fafafa] transition-colors"
                          >
                            <div className="md:col-span-5 flex items-start gap-3 md:gap-3.5 min-w-0">
                              <div className="relative w-16 h-16 rounded-[4px] bg-[#f2f2f2] border border-[#e8e8e8] overflow-hidden shrink-0">
                                {product.image ? (
                                  <img
                                    src={resolvePublicUrl(product.image)}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[#999] text-[10.5px]">
                                    No foto
                                  </div>
                                )}
                                {Array.isArray(product.images) &&
                                  product.images.length > 1 && (
                                    <span className="absolute bottom-0.5 right-0.5 bg-black/65 text-white text-[10px] px-1.5 rounded-[2px] tabular-nums">
                                      {product.images.length} foto
                                    </span>
                                  )}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  to={`/product/${product.id}`}
                                  className="text-[13.5px] font-medium text-[#222] hover:text-[#2e7d4f] line-clamp-1 transition-colors"
                                >
                                  {product.name}
                                </Link>
                                <p className="text-[12px] text-[#757575] line-clamp-2 mt-1 leading-relaxed">
                                  {product.description ||
                                    "Tidak ada deskripsi singkat."}
                                </p>
                              </div>
                            </div>

                            <div className="md:col-span-2 flex md:justify-center">
                              <span
                                className={`px-2 py-0.5 rounded-[3px] text-[11.5px] font-medium border ${getCategoryBadgeClass(
                                  product
                                )}`}
                              >
                                {getCategoryName(product)}
                              </span>
                            </div>

                            <div className="md:col-span-1 flex md:justify-center">
                              <span
                                className={`text-[13px] font-semibold tabular-nums ${
                                  Number(product.stock ?? 0) === 0
                                    ? "text-red-600"
                                    : Number(product.stock ?? 0) <= 3
                                    ? "text-[#b45309]"
                                    : "text-[#222]"
                                }`}
                              >
                                <span className="md:hidden text-[#757575] font-normal">
                                  Stok:{" "}
                                </span>
                                {product.stock ?? 0}
                              </span>
                            </div>

                            <div className="md:col-span-2 md:text-right tabular-nums">
                              <span className="font-bold text-[14px] text-[#1f1f1f]">
                                Rp
                                {Number(product.price).toLocaleString("id-ID")}
                              </span>
                              <span className="text-[12px] text-[#757575] ml-1">
                                / {product.unit || "pot"}
                              </span>
                            </div>

                            <div className="md:col-span-2 grid grid-cols-2 md:flex md:justify-center items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-[#f0f0f0]">
                              <Link
                                to={`/edit-product/${product.id}`}
                                className="px-3 h-8 border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] rounded-[4px] text-[12.5px] font-medium inline-flex items-center justify-center gap-1 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Ubah</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDelete(product.id, product.name)
                                }
                                className="px-3 h-8 border border-[#f0c7c7] hover:bg-red-50 text-red-600 rounded-[4px] text-[12.5px] font-medium inline-flex items-center justify-center gap-1 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}

            {/* ===== TAMBAH PRODUK ===== */}
            {activeSection === "add" && (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div
                  className={`hidden md:flex ${card} px-5 py-4 items-center justify-between gap-3`}
                >
                  <div>
                    <h1 className="text-[17px] font-semibold text-[#1f1f1f]">
                      Tambah Produk Baru
                    </h1>
                    <p className="text-[12.5px] text-[#757575] mt-0.5">
                      Lengkapi informasi bunga, tanaman hias, atau bibit buah
                      agar mudah ditemukan pembeli
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection("list")}
                    className="inline-flex items-center gap-1.5 text-[13px] text-[#666] hover:text-[#2e7d4f] shrink-0 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Daftar</span>
                  </button>
                </div>

                <div className={`${card} p-4 md:p-6 space-y-5`}>
                  <h2 className={cardTitle}>Informasi Dasar</h2>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                    <label className={`${rowLabel} md:pt-2`}>Foto Produk</label>
                    <div className="md:col-span-9 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-3">
                        {imagePreviews.map((previewUrl, index) => (
                          <div
                            key={index}
                            className={`relative w-24 h-24 rounded-[4px] overflow-hidden border ${
                              index === 0
                                ? "border-[#2e7d4f]"
                                : "border-[#d4d4d4]"
                            }`}
                          >
                            <img
                              src={previewUrl}
                              alt={`Preview ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {index === 0 && (
                              <span className="absolute bottom-0 inset-x-0 bg-[#2e7d4f]/90 text-white text-[10px] font-medium text-center py-0.5">
                                Foto Utama
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white w-5 h-5 rounded-full flex items-center justify-center transition-colors"
                              title="Hapus foto"
                              aria-label="Hapus foto"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}

                        {images.length < 4 && (
                          <label
                            htmlFor="imageInput"
                            className="w-24 h-24 border border-dashed border-[#c8c8c8] hover:border-[#2e7d4f] bg-[#fafafa] hover:bg-[#f4faf6] rounded-[4px] flex flex-col items-center justify-center gap-1 cursor-pointer text-[#757575] hover:text-[#2e7d4f] transition-colors"
                          >
                            <ImagePlus className="w-5 h-5" strokeWidth={1.7} />
                            <span className="text-[11px] font-medium">
                              Tambah foto
                            </span>
                            <span className="text-[10px] text-[#999] tabular-nums">
                              ({images.length}/4)
                            </span>
                          </label>
                        )}

                        <input
                          ref={fileInputRef}
                          id="imageInput"
                          type="file"
                          accept="image/jpeg,image/png,image/jpg,image/webp"
                          multiple
                          onChange={handleImagesChange}
                          className="hidden"
                        />
                      </div>

                      <div className="text-[12px] text-[#757575]">
                        Unggah hingga 4 foto (JPG, PNG, atau WEBP, maks. 2MB per
                        foto). Opsional, boleh 1–4 foto.
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center">
                    <label className={rowLabel}>
                      <span className="text-red-500 mr-1">*</span>Nama Produk
                    </label>
                    <div className="md:col-span-9">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Bibit Mawar Merah / Bibit Jeruk Santang Madu"
                        className={inputBase}
                        required
                      />
                    </div>
                  </div>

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

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                    <label className={`${rowLabel} md:pt-2`}>
                      Deskripsi Produk
                    </label>
                    <div className="md:col-span-9">
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Jelaskan jenis, ukuran, tinggi bibit, asal perbanyakan (okulasi/cangkok/biji), atau cara perawatannya..."
                        rows="4"
                        className={inputBase}
                      />
                    </div>
                  </div>
                </div>

                <div className={`${card} p-4 md:p-6 space-y-5`}>
                  <h2 className={cardTitle}>Informasi Penjualan</h2>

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
                          placeholder="Contoh: 25000"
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
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                    <label className={`${rowLabel} md:pt-2.5`}>
                      <span className="text-red-500 mr-1">*</span>Stok Produk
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
                          placeholder="0"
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
                          {unit}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#757575]">
                        Atur jumlah stok tanaman/bibit yang tersedia di kebunmu.
                        Stok berkurang otomatis saat ada pesanan masuk.
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className={`${card} px-4 md:px-5 py-3.5 md:py-4 flex items-center justify-end gap-2.5`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setActiveSection("list");
                    }}
                    className={`${btnOutline} flex-1 sm:flex-none`}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`${btnPrimary} flex-1 sm:flex-none`}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      "Simpan & Tampilkan"
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* ===== REKENING TOKO (PENCAIRAN DANA DARI ADMIN) ===== */}
            {activeSection === "bank" &&
              (() => {
                const selectedMethod =
                  PAYMENT_METHODS.find((m) => m.id === bankName) ||
                  PAYMENT_METHODS[0];

                return (
                  <form onSubmit={handleSaveBankAccount} className="space-y-3">
                    <div
                      className={`hidden md:flex ${card} px-5 py-4 items-center justify-between gap-4`}
                    >
                      <div>
                        <h1 className="text-[17px] font-semibold text-[#1f1f1f]">
                          Rekening Pencairan Toko
                        </h1>
                        <p className="text-[12.5px] text-[#757575] mt-0.5">
                          Pilih bank atau E-Wallet milikmu untuk menerima
                          transfer pencairan saldo penjualan dari Admin
                          KebunKita
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSection("list")}
                        className="inline-flex items-center gap-1.5 text-[13px] text-[#666] hover:text-[#2e7d4f] shrink-0 transition-colors"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali</span>
                      </button>
                    </div>

                    <div className="bg-[#f4faf6] border border-[#cde3d5] p-4 rounded-[4px] flex items-start gap-2.5 text-[13px] text-[#1f5c39]">
                      <Info className="w-4 h-4 text-[#2e7d4f] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-semibold">
                          Alur Pembayaran & Pencairan KebunKita
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-[#2d6a47]">
                          Seluruh pembayaran dari pembeli masuk terlebih dahulu
                          ke rekening resmi platform <strong>KebunKita</strong>.
                          Setelah pesanan berstatus <strong>Selesai</strong>,
                          pendapatan bersih tokomu dapat ditarik ke rekening
                          yang terdaftar di bawah ini melalui menu{" "}
                          <Link
                            to="/analytics"
                            className="underline font-semibold hover:text-[#1f5c39]"
                          >
                            Statistik & Saldo Toko
                          </Link>
                          .
                        </p>
                      </div>
                    </div>

                    <div className={`${card} p-4 md:p-6 space-y-5`}>
                      <h2 className={cardTitle}>
                        Detail Rekening Tujuan Pencairan Dana
                      </h2>

                      {/* Pemilih Logo Bank & E-Wallet */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                        <label className={`${rowLabel} md:pt-2`}>
                          <span className="text-red-500 mr-1">*</span>Bank /
                          E-Wallet
                        </label>
                        <div className="md:col-span-9 space-y-4">
                          <div>
                            <div className="text-[12px] font-medium text-[#757575] mb-2">
                              Transfer Bank
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {PAYMENT_METHODS.filter(
                                (m) => m.group === "bank"
                              ).map((method) => {
                                const isSelected = bankName === method.id;
                                return (
                                  <button
                                    key={method.id}
                                    type="button"
                                    onClick={() => setBankName(method.id)}
                                    title={method.label}
                                    className={`relative h-14 px-3 rounded-[4px] border flex items-center justify-center transition-colors ${
                                      isSelected
                                        ? "border-[#2e7d4f] bg-[#f4faf6]"
                                        : "border-[#e2e2e2] bg-white hover:border-[#2e7d4f]/60"
                                    }`}
                                  >
                                    <PaymentLogo code={method.id} />
                                    {isSelected && (
                                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#2e7d4f] text-white flex items-center justify-center">
                                        <Check
                                          className="w-2.5 h-2.5"
                                          strokeWidth={3}
                                        />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <div className="text-[12px] font-medium text-[#757575] mb-2">
                              Dompet Digital (E-Wallet)
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {PAYMENT_METHODS.filter(
                                (m) => m.group === "ewallet"
                              ).map((method) => {
                                const isSelected = bankName === method.id;
                                return (
                                  <button
                                    key={method.id}
                                    type="button"
                                    onClick={() => setBankName(method.id)}
                                    title={method.label}
                                    className={`relative h-14 px-3 rounded-[4px] border flex items-center justify-center transition-colors ${
                                      isSelected
                                        ? "border-[#2e7d4f] bg-[#f4faf6]"
                                        : "border-[#e2e2e2] bg-white hover:border-[#2e7d4f]/60"
                                    }`}
                                  >
                                    <PaymentLogo code={method.id} />
                                    {isSelected && (
                                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#2e7d4f] text-white flex items-center justify-center">
                                        <Check
                                          className="w-2.5 h-2.5"
                                          strokeWidth={3}
                                        />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center">
                        <label className={rowLabel}>
                          <span className="text-red-500 mr-1">*</span>
                          {selectedMethod.group === "ewallet"
                            ? "Nomor HP Terdaftar"
                            : "Nomor Rekening"}
                        </label>
                        <div className="md:col-span-9">
                          <input
                            type="text"
                            value={accountNumber}
                            onChange={(e) => setAccountNumber(e.target.value)}
                            placeholder={selectedMethod.placeholder}
                            required
                            className={`${inputBase} font-mono tabular-nums`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center">
                        <label className={rowLabel}>
                          <span className="text-red-500 mr-1">*</span>Atas Nama
                          (Pemilik)
                        </label>
                        <div className="md:col-span-9">
                          <input
                            type="text"
                            value={accountHolder}
                            onChange={(e) => setAccountHolder(e.target.value)}
                            placeholder="Sesuai buku tabungan / akun E-Wallet terdaftar"
                            required
                            className={inputBase}
                          />
                        </div>
                      </div>

                      {accountNumber && accountHolder && (
                        <div className="bg-[#f8f8f8] border border-[#e5e5e5] p-3.5 md:p-4 rounded-[4px]">
                          <div className="text-[12px] text-[#666] mb-2">
                            Rekening tujuan pencairan dana Admin ke tokomu:
                          </div>
                          <div className="bg-white border border-[#cde3d5] p-3.5 rounded-[4px] flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="px-2.5 py-2 rounded-[4px] border border-[#e8e8e8] bg-[#fafafa] shrink-0 flex items-center justify-center">
                                <PaymentLogo code={bankName} size="lg" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-mono font-semibold text-[15px] text-[#1f1f1f] tabular-nums break-all">
                                  {accountNumber}
                                </div>
                                <div className="text-[12.5px] text-[#666]">
                                  a.n.{" "}
                                  <span className="text-[#222] font-medium">
                                    {accountHolder}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <Link
                              to="/analytics"
                              className="px-3.5 h-9 bg-[#eef6f1] hover:bg-[#e1efe6] border border-[#cde3d5] text-[#2e7d4f] text-[12.5px] font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span>Buka Saldo & Tarik Dana</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>

                    <div
                      className={`${card} px-4 md:px-5 py-3.5 md:py-4 flex items-center justify-end gap-3`}
                    >
                      <button
                        type="submit"
                        disabled={savingBank}
                        className={`${btnPrimary} w-full sm:w-auto`}
                      >
                        {savingBank ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Menyimpan...</span>
                          </>
                        ) : (
                          "Simpan Rekening Toko"
                        )}
                      </button>
                    </div>
                  </form>
                );
              })()}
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
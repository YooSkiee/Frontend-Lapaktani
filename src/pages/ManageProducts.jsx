import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const PAYMENT_METHODS = [
  { id: "BRI", label: "Bank BRI", group: "bank", placeholder: "Contoh: 123401005678532" },
  { id: "BCA", label: "Bank BCA", group: "bank", placeholder: "Contoh: 5420123456" },
  { id: "Mandiri", label: "Bank Mandiri", group: "bank", placeholder: "Contoh: 1050012345678" },
  { id: "BSI", label: "Bank BSI", group: "bank", placeholder: "Contoh: 7123456789" },
  { id: "DANA", label: "DANA", group: "ewallet", placeholder: "Contoh: 081234567890" },
  { id: "GoPay", label: "GoPay", group: "ewallet", placeholder: "Contoh: 081234567890" },
  { id: "OVO", label: "OVO", group: "ewallet", placeholder: "Contoh: 081234567890" },
  { id: "ShopeePay", label: "ShopeePay", group: "ewallet", placeholder: "Contoh: 081234567890" },
];

function PaymentLogo({ code, className = "h-7 w-16" }) {
  switch (code) {
    case "BRI":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="Bank BRI">
          <rect width="96" height="36" rx="4" fill="#00529C" />
          <text
            x="48"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="18"
            letterSpacing="1"
          >
            BRI
          </text>
        </svg>
      );
    case "BCA":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="Bank BCA">
          <rect width="96" height="36" rx="4" fill="#0060AF" />
          <text
            x="48"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="18"
            letterSpacing="1"
          >
            BCA
          </text>
        </svg>
      );
    case "Mandiri":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="Bank Mandiri">
          <rect width="96" height="36" rx="4" fill="#003D79" />
          <path d="M12 10 Q48 4 84 10 L80 13 Q48 8 16 13 Z" fill="#FFB81C" />
          <text
            x="48"
            y="26"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="700"
            fontSize="14"
          >
            mandiri
          </text>
        </svg>
      );
    case "BSI":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="Bank BSI">
          <rect width="96" height="36" rx="4" fill="#00A39D" />
          <circle cx="72" cy="11" r="3" fill="#F59E0B" />
          <text
            x="44"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="17"
            letterSpacing="0.5"
          >
            BSI
          </text>
        </svg>
      );
    case "DANA":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="DANA">
          <rect width="96" height="36" rx="4" fill="#118EEA" />
          <circle cx="20" cy="18" r="6" fill="#FFFFFF" />
          <circle cx="20" cy="18" r="2.8" fill="#118EEA" />
          <text
            x="56"
            y="23"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="14"
            letterSpacing="0.5"
          >
            DANA
          </text>
        </svg>
      );
    case "GoPay":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="GoPay">
          <rect width="96" height="36" rx="4" fill="#00AED6" />
          <circle cx="20" cy="18" r="6" fill="#FFFFFF" />
          <circle cx="20" cy="18" r="2.5" fill="#00AED6" />
          <text
            x="57"
            y="23"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="14"
          >
            gopay
          </text>
        </svg>
      );
    case "OVO":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="OVO">
          <rect width="96" height="36" rx="4" fill="#4C3494" />
          <text
            x="48"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="17"
            letterSpacing="1.5"
          >
            OVO
          </text>
        </svg>
      );
    case "ShopeePay":
      return (
        <svg viewBox="0 0 96 36" className={className} aria-label="ShopeePay">
          <rect width="96" height="36" rx="4" fill="#EE4D2D" />
          <text
            x="48"
            y="22"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, sans-serif"
            fontWeight="700"
            fontSize="12.5"
          >
            ShopeePay
          </text>
        </svg>
      );
    default:
      return (
        <span className="inline-block px-2.5 py-1 bg-[#2e7d4f] text-white text-[12px] font-semibold rounded-[3px]">
          {code}
        </span>
      );
  }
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

  // Pengaturan Rekening Pencairan Toko (untuk transaksi pencairan saldo dari Admin)
  const [shopInfo, setShopInfo] = useState(null);
  const [bankName, setBankName] = useState("BRI");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [savingBank, setSavingBank] = useState(false);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("user"))
  );

  const allowedBanks = PAYMENT_METHODS.map((m) => m.id);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3200);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/categories",
        {
          headers: { Accept: "application/json" },
        }
      );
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
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/farmer/products",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await response.json();
      if (result.success) {
        setProducts(result.data);
      }
    } catch (err) {
      console.error("Gagal mengambil data produk:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchShopBankSettings = async () => {
    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/my-shop",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await res.json();
      const shop = result.success ? result.data : null;

      // Wajib isi profil toko dan disetujui Admin sebelum bisa akses Seller Centre
      if (!shop || shop.status !== "approved") {
        navigate("/open-shop", { replace: true });
        return;
      }

      setShopInfo(shop);
      setBankName(
        allowedBanks.includes(shop.bank_name) ? shop.bank_name : "BRI"
      );
      setAccountNumber(shop.account_number || "");
      setAccountHolder(shop.account_holder || "");
    } catch (err) {
      console.error("Gagal memuat pengaturan rekening toko:", err);
      navigate("/open-shop", { replace: true });
    }
  };

  // Sinkronkan data user terbaru (termasuk avatar) dari server
  const fetchCurrentUser = async () => {
    if (!token) return;
    try {
      const res = await fetch("https://lapaktani-backend.wasmer.app/api/user", {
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
      showToast("Maksimal 4 foto produk!", "error");
      e.target.value = "";
      return;
    }

    const validFiles = [];
    for (const file of selectedFiles.slice(0, remainingSlots)) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`File "${file.name}" melebihi ukuran maksimal 2MB!`, "error");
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
    const inputEl = document.getElementById("imageInput");
    if (inputEl) inputEl.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !price) {
      showToast("Nama produk dan harga wajib diisi!", "error");
      return;
    }

    if (stock === "" || Number(stock) < 0) {
      showToast("Jumlah stok tidak boleh kurang dari 0!", "error");
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("name", name);
    formData.append("price", price);
    formData.append("stock", parseInt(stock, 10));
    formData.append("unit", unit);
    formData.append("category_id", categoryId);

    if (description) formData.append("description", description);
    images.forEach((file) => {
      formData.append("images[]", file);
    });

    try {
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/farmer/products",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: formData,
        }
      );

      const data = await response.json();
      if (response.ok && data.success) {
        showToast("Produk berhasil ditambahkan ke etalase toko!", "success");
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
        "Bank/E-Wallet, Nomor Rekening, dan Atas Nama wajib diisi!",
        "error"
      );
      return;
    }

    setSavingBank(true);
    try {
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/farmer/payouts/bank-account",
        {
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
        }
      );
      const result = await response.json();

      if (response.ok && result.success) {
        showToast(
          result.message || "Rekening pencairan toko berhasil disimpan!",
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
    } catch (err) {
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
      const response = await fetch(
        `https://lapaktani-backend.wasmer.app/api/farmer/products/${id}`,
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

  const filteredProducts = products.filter((p) => {
    const matchCat =
      filterCategory === "all" ||
      String(p.category_id) === String(filterCategory);
    const matchSearch = p.name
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
  const avatarUrl = avatarPath
    ? `https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${avatarPath}`
    : null;
  const displayShopName = shopInfo?.shop_name || user?.name || "Toko Penjual";

  const topLink = "hover:opacity-75 transition-opacity";
  const card = "bg-white rounded-[3px] border border-[#ececec]";
  const cardTitle =
    "text-[15px] font-semibold text-[#222] border-b border-[#efefef] pb-3";
  const sideLink =
    "block px-3 py-2 rounded-[3px] text-[13px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors";
  const sideBtn = (active) =>
    `w-full text-left px-3 py-2 rounded-[3px] text-[13px] flex items-center justify-between transition-colors ${
      active
        ? "bg-[#e6f2ea] text-[#2e7d4f] font-medium"
        : "text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f]"
    }`;
  const sideGroup = "text-[12px] text-[#999] mb-1.5 px-3";
  const rowLabel =
    "md:col-span-3 text-[13px] md:text-[14px] text-[#555] md:text-right";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d0d0d0] focus:border-[#2e7d4f] rounded-[3px] text-[13px] md:text-[14px] text-[#222] focus:outline-none";
  const btnPrimary =
    "px-5 py-2 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13px] md:text-[14px] rounded-[3px] transition-colors";
  const btnOutline =
    "px-5 py-2 bg-white border border-[#d0d0d0] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] md:text-[14px] rounded-[3px] transition-colors";
  const dropZone =
    "border-2 border-dashed border-[#d0d0d0] hover:border-[#2e7d4f] bg-[#fafafa] rounded-[3px] flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-colors";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-14 md:pb-0">
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md md:w-auto transition-all duration-300 ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`px-5 py-2.5 rounded-[3px] shadow-lg text-[13px] text-center text-white ${
            toast.type === "success" ? "bg-[#222]" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        {/* Mobile: header ringkas */}
        <div className="md:hidden px-3 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleMobileBack}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-base shrink-0"
              title="Kembali"
            >
              ←
            </button>
            <span className="text-[16px] font-semibold truncate">
              {sectionTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <NotificationBell />
            <Link
              to="/chat"
              className="p-1.5 text-white hover:opacity-85 transition-opacity"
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
          </div>
        </div>

        {/* Desktop: menu atas */}
        <div className="hidden md:flex max-w-[1200px] mx-auto px-4 h-8 justify-between items-center text-[12px]">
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
          <div className="flex items-center gap-4">
            <Link to="/profile" className={topLink}>
              {user?.name || "Akun Penjual"}
            </Link>
            <Link to="/chat" className={topLink}>
              Chat
            </Link>
            <button onClick={handleLogout} className={topLink}>
              Keluar
            </button>
          </div>
        </div>

        {/* Desktop: baris brand */}
        <div className="hidden md:flex max-w-[1200px] mx-auto px-4 py-3 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-[28px] font-bold tracking-tight leading-none"
            >
              KebunKita
            </Link>
            <span className="h-6 w-px bg-white/30"></span>
            <span className="text-[18px] text-white/90">Seller Centre</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/profile"
              className="text-[13px] border border-white/50 hover:bg-white/10 px-4 py-1.5 rounded-[3px] transition-colors"
            >
              Profil & Foto Kebun
            </Link>
            <Link
              to={user?.id ? `/shop/${user.id}` : "/"}
              className="text-[13px] bg-white/15 hover:bg-white/25 px-4 py-1.5 rounded-[3px] transition-colors"
            >
              Lihat Etalase Toko
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-3 md:px-4 pt-3 md:pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-start">
          {/* SIDEBAR (desktop saja) */}
          <aside
            className={`hidden lg:block lg:col-span-3 ${card} p-4 space-y-4`}
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[#efefef]">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayShopName}
                  className="w-11 h-11 rounded-full object-cover border border-[#ececec] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#e6f2ea] text-[#2e7d4f] font-semibold text-[16px] flex items-center justify-center shrink-0">
                  {displayShopName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-[14px] truncate">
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
                  <span>Produk Saya</span>
                  <span className="text-[11px] bg-[#efefef] text-[#666] px-2 leading-5 rounded-full">
                    {products.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection("add")}
                  className={sideBtn(activeSection === "add")}
                >
                  <span>Tambah Produk Baru</span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Pesanan & Performa</div>
              <div className="space-y-0.5">
                <Link to="/incoming-orders" className={sideLink}>
                  Pesanan Masuk
                </Link>
                <Link to="/analytics" className={sideLink}>
                  Statistik & Saldo Toko
                </Link>
                <Link to="/chat" className={sideLink}>
                  Chat Pembeli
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
                <span>Rekening Toko</span>
                {bankIncomplete && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-500"
                    title="Rekening pencairan belum diatur"
                  ></span>
                )}
              </button>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className={sideGroup}>Toko & Profil</div>
              <div className="space-y-0.5">
                <Link to="/profile" className={sideLink}>
                  Edit Profil & Foto Kebun
                </Link>
                {user?.id && (
                  <Link to={`/shop/${user.id}`} className={sideLink}>
                    Lihat Etalase Publik
                  </Link>
                )}
              </div>
            </div>
          </aside>

          {/* KONTEN UTAMA */}
          <div className="lg:col-span-9 space-y-3 min-w-0">
            {/* TAB BAGIAN (di HP/tablet menggantikan sidebar) */}
            <div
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
                  className={`px-3 md:px-4 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
                    activeSection === tab.id
                      ? "border-[#2e7d4f] text-[#2e7d4f] font-semibold"
                      : "border-transparent text-[#555] hover:text-[#2e7d4f]"
                  }`}
                >
                  {tab.label}
                  {tab.dot && (
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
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
            </div>

            {/* ===== PRODUK SAYA ===== */}
            {activeSection === "list" && (
              <>
                {shopInfo && bankIncomplete && (
                  <div className="bg-amber-50 border border-amber-200 px-3.5 md:px-4 py-3 rounded-[3px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-[13px] text-amber-800">
                      <strong>Info rekening toko:</strong> kamu belum mengatur
                      rekening bank / E-Wallet untuk pencairan hasil penjualan
                      dari Admin KebunKita.
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection("bank")}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[13px] rounded-[3px] shrink-0"
                    >
                      Atur Rekening Toko
                    </button>
                  </div>
                )}

                <div className={`${card} overflow-hidden`}>
                  <div className="hidden md:flex px-5 py-4 border-b border-[#efefef] flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="text-[18px] font-semibold">Produk Saya</h1>
                      <p className="text-[12px] text-[#777] mt-0.5">
                        Kelola bunga, tanaman hias, dan bibit buah yang tampil
                        di etalase tokomu di KebunKita
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveSection("add")}
                      className={btnPrimary}
                    >
                      + Tambah Produk Baru
                    </button>
                  </div>

                  <div className="flex border-b border-[#efefef] px-1 md:px-2 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setFilterCategory("all")}
                      className={`px-3 md:px-5 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors ${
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
                          className={`px-3 md:px-5 py-3 text-[13px] whitespace-nowrap border-b-2 transition-colors ${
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

                  <div className="p-3 md:p-4 bg-[#fafafa] flex flex-col sm:flex-row sm:items-center justify-between gap-2 md:gap-3">
                    <div className="relative w-full sm:w-80">
                      <input
                        type="text"
                        placeholder="Cari nama bunga, tanaman, atau bibit buah..."
                        value={searchProduct}
                        onChange={(e) => setSearchProduct(e.target.value)}
                        className="w-full bg-white border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] pl-9 pr-3 py-2 text-[13px] focus:outline-none"
                      />
                      <svg
                        className="w-4 h-4 text-[#aaa] absolute left-3 top-2.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                    </div>

                    <span className="text-[12px] text-[#777] text-right sm:text-left">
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
                          <div className="w-16 h-16 bg-[#e9e9e9] rounded-[3px]"></div>
                          <div className="flex-1 space-y-2">
                            <div className="h-4 bg-[#e9e9e9] rounded w-1/3"></div>
                            <div className="h-3 bg-[#e9e9e9] rounded w-1/2"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="py-14 md:py-16 px-4 text-center">
                      <h3 className="font-semibold text-[15px] mb-1">
                        {products.length === 0
                          ? "Etalasemu masih kosong"
                          : "Produk tidak ditemukan"}
                      </h3>
                      <p className="text-[13px] text-[#777] mb-5">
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
                          + Unggah Produk Pertama
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="hidden md:grid grid-cols-12 bg-[#fafafa] px-5 py-3 border-b border-[#efefef] text-[12px] text-[#777]">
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
                              <div className="relative w-16 h-16 rounded-[3px] bg-[#f0f0ee] border border-[#ececec] overflow-hidden shrink-0">
                                {product.image ? (
                                  <img
                                    src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${product.image}`}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[#aaa] text-[10px]">
                                    No foto
                                  </div>
                                )}
                                {Array.isArray(product.images) &&
                                  product.images.length > 1 && (
                                    <span className="absolute bottom-0.5 right-0.5 bg-black/65 text-white text-[10px] px-1.5 rounded-[2px]">
                                      {product.images.length} foto
                                    </span>
                                  )}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  to={`/product/${product.id}`}
                                  className="text-[14px] text-[#222] hover:text-[#2e7d4f] line-clamp-1"
                                >
                                  {product.name}
                                </Link>
                                <p className="text-[12px] text-[#888] line-clamp-2 mt-1 leading-relaxed">
                                  {product.description ||
                                    "Tidak ada deskripsi singkat."}
                                </p>
                              </div>
                            </div>

                            <div className="md:col-span-2 flex md:justify-center">
                              <span
                                className={`px-2.5 leading-6 rounded-[2px] text-[12px] border ${
                                  String(product.category_id) === "4" ||
                                  getCategoryName(product)
                                    .toLowerCase()
                                    .includes("buah")
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : String(product.category_id) === "1"
                                    ? "bg-[#e6f2ea] text-[#2e7d4f] border-[#cde5d6]"
                                    : "bg-[#fdeaf2] text-[#c2336f] border-[#f5c2d8]"
                                }`}
                              >
                                {getCategoryName(product)}
                              </span>
                            </div>

                            <div className="md:col-span-1 flex md:justify-center">
                              <span
                                className={`text-[13px] font-medium ${
                                  Number(product.stock ?? 0) === 0
                                    ? "text-red-600"
                                    : Number(product.stock ?? 0) <= 3
                                    ? "text-amber-600"
                                    : "text-[#333]"
                                }`}
                              >
                                <span className="md:hidden text-[#888] font-normal">
                                  Stok:{" "}
                                </span>
                                {product.stock ?? 0}
                              </span>
                            </div>

                            <div className="md:col-span-2 md:text-right">
                              <span className="font-semibold text-[14px] text-[#c2336f]">
                                Rp{" "}
                                {Number(product.price).toLocaleString("id-ID")}
                              </span>
                              <span className="text-[12px] text-[#999] ml-1">
                                / {product.unit || "pot"}
                              </span>
                            </div>

                            <div className="md:col-span-2 grid grid-cols-2 md:flex md:justify-center items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-[#efefef]">
                              <Link
                                to={`/edit-product/${product.id}`}
                                className="px-3 py-1.5 border border-[#d0d0d0] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] rounded-[3px] text-[13px] text-center transition-colors"
                              >
                                Ubah
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDelete(product.id, product.name)
                                }
                                className="px-3 py-1.5 border border-[#e5b4b4] hover:bg-red-50 text-red-600 rounded-[3px] text-[13px] transition-colors"
                              >
                                Hapus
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
                  className={`hidden md:flex ${card} px-5 py-4 items-center justify-between`}
                >
                  <div>
                    <h1 className="text-[18px] font-semibold">
                      Tambah Produk Baru
                    </h1>
                    <p className="text-[12px] text-[#777] mt-0.5">
                      Lengkapi informasi bunga, tanaman hias, atau bibit buah
                      agar mudah ditemukan pembeli
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection("list")}
                    className="text-[13px] text-[#777] hover:text-[#2e7d4f]"
                  >
                    ← Kembali ke Daftar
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
                            className={`relative w-24 h-24 rounded-[3px] overflow-hidden border ${
                              index === 0
                                ? "border-[#2e7d4f]"
                                : "border-[#d0d0d0]"
                            }`}
                          >
                            <img
                              src={previewUrl}
                              alt={`Preview ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {index === 0 && (
                              <span className="absolute bottom-0 inset-x-0 bg-[#2e7d4f]/90 text-white text-[10px] text-center py-0.5">
                                Foto Utama
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white w-5 h-5 rounded-full text-[10px] flex items-center justify-center"
                              title="Hapus foto"
                            >
                              ✕
                            </button>
                          </div>
                        ))}

                        {images.length < 4 && (
                          <label
                            htmlFor="imageInput"
                            className={`${dropZone} w-24 h-24 text-[#999] hover:text-[#2e7d4f]`}
                          >
                            <span className="text-[20px] leading-none">+</span>
                            <span className="text-[12px] mt-1">
                              Tambah foto
                            </span>
                            <span className="text-[10px] text-[#aaa]">
                              ({images.length}/4)
                            </span>
                          </label>
                        )}

                        <input
                          id="imageInput"
                          type="file"
                          accept="image/jpeg,image/png,image/jpg,image/webp"
                          multiple
                          onChange={handleImagesChange}
                          className="hidden"
                        />
                      </div>

                      <div className="text-[12px] text-[#888]">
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
                          <option key={cat.id} value={cat.id}>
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
                      ></textarea>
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
                      <div className="flex items-center border border-[#d0d0d0] focus-within:border-[#2e7d4f] rounded-[3px] overflow-hidden flex-1">
                        <span className="bg-[#fafafa] px-3 py-2.5 text-[13px] text-[#777] border-r border-[#d0d0d0]">
                          Rp
                        </span>
                        <input
                          type="number"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="Contoh: 25000"
                          className="w-full px-3 py-2.5 text-[13px] md:text-[14px] focus:outline-none"
                          required
                        />
                      </div>

                      <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        className="sm:w-52 shrink-0 px-3.5 py-2.5 border border-[#d0d0d0] focus:border-[#2e7d4f] rounded-[3px] text-[13px] md:text-[14px] bg-white text-[#444] focus:outline-none"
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
                          className="w-10 h-10 border border-[#d0d0d0] hover:border-[#2e7d4f] rounded-[3px] text-[16px] font-semibold text-[#555] hover:text-[#2e7d4f] shrink-0"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={stock}
                          onChange={(e) => setStock(e.target.value)}
                          placeholder="0"
                          className={`${inputBase} text-center font-semibold`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setStock((prev) => String(Number(prev || 0) + 1))
                          }
                          className="w-10 h-10 border border-[#d0d0d0] hover:border-[#2e7d4f] rounded-[3px] text-[16px] font-semibold text-[#555] hover:text-[#2e7d4f] shrink-0"
                        >
                          +
                        </button>
                        <span className="text-[13px] text-[#777] shrink-0">
                          {unit}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#888]">
                        Atur jumlah stok tanaman/bibit yang tersedia di kebunmu.
                        Stok berkurang otomatis saat ada pesanan masuk.
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className={`${card} px-4 md:px-5 py-3.5 md:py-4 flex items-center justify-end gap-3`}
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
                    {isSubmitting ? "Menyimpan..." : "Simpan & Tampilkan"}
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
                        <h1 className="text-[18px] font-semibold">
                          Rekening Pencairan Toko
                        </h1>
                        <p className="text-[12px] text-[#777] mt-0.5">
                          Pilih bank atau E-Wallet milikmu untuk menerima
                          transfer pencairan saldo penjualan dari Admin
                          KebunKita
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSection("list")}
                        className="text-[13px] text-[#777] hover:text-[#2e7d4f] shrink-0"
                      >
                        ← Kembali
                      </button>
                    </div>

                    <div className="bg-[#f1f8f3] border border-[#cde5d6] p-4 rounded-[3px] text-[13px] text-[#1f5c39] space-y-1">
                      <div className="font-semibold">
                        Alur Pembayaran & Pencairan KebunKita
                      </div>
                      <p className="text-[12.5px] leading-relaxed text-[#2d6a47]">
                        Seluruh pembayaran dari pembeli masuk terlebih dahulu ke
                        rekening resmi platform <strong>KebunKita</strong>.
                        Setelah pesanan berstatus <strong>Selesai</strong>,
                        pendapatan bersih tokomu dapat ditarik ke rekening yang
                        terdaftar di bawah ini melalui menu{" "}
                        <Link
                          to="/analytics"
                          className="underline font-semibold hover:text-[#1f5c39]"
                        >
                          Statistik & Saldo Toko
                        </Link>
                        .
                      </p>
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
                          {/* Grup Transfer Bank */}
                          <div>
                            <div className="text-[11.5px] font-medium text-[#777] mb-2">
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
                                    className={`relative p-2.5 rounded-[3px] border flex items-center justify-center transition-all ${
                                      isSelected
                                        ? "border-[#2e7d4f] bg-[#f3f9f5] ring-1 ring-[#2e7d4f]"
                                        : "border-[#dcdcdc] bg-white hover:border-[#2e7d4f]/60"
                                    }`}
                                  >
                                    <PaymentLogo
                                      code={method.id}
                                      className="h-8 w-20"
                                    />
                                    {isSelected && (
                                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#2e7d4f] text-white text-[10px] flex items-center justify-center">
                                        ✓
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Grup Dompet Digital (E-Wallet) */}
                          <div>
                            <div className="text-[11.5px] font-medium text-[#777] mb-2">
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
                                    className={`relative p-2.5 rounded-[3px] border flex items-center justify-center transition-all ${
                                      isSelected
                                        ? "border-[#2e7d4f] bg-[#f3f9f5] ring-1 ring-[#2e7d4f]"
                                        : "border-[#dcdcdc] bg-white hover:border-[#2e7d4f]/60"
                                    }`}
                                  >
                                    <PaymentLogo
                                      code={method.id}
                                      className="h-8 w-20"
                                    />
                                    {isSelected && (
                                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#2e7d4f] text-white text-[10px] flex items-center justify-center">
                                        ✓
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
                            className={`${inputBase} font-mono`}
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
                        <div className="bg-[#fafafa] border border-[#e5e5e5] p-3.5 md:p-4 rounded-[3px]">
                          <div className="text-[12px] text-[#666] mb-1.5">
                            Rekening tujuan pencairan dana Admin ke tokomu:
                          </div>
                          <div className="bg-white border border-[#cde5d6] p-3.5 rounded-[3px] flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <PaymentLogo
                                code={bankName}
                                className="h-9 w-22 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-mono font-semibold text-[15px] text-[#222] break-all">
                                  {accountNumber}
                                </div>
                                <div className="text-[13px] text-[#666]">
                                  a.n.{" "}
                                  <span className="text-[#222] font-medium">
                                    {accountHolder}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <Link
                              to="/analytics"
                              className="px-3.5 py-2 bg-[#e6f2ea] hover:bg-[#d8ecdf] text-[#2e7d4f] text-[12.5px] font-medium rounded-[3px] transition-colors"
                            >
                              Buka Saldo & Tarik Dana →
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
                        {savingBank ? "Menyimpan..." : "Simpan Rekening Toko"}
                      </button>
                    </div>
                  </form>
                );
              })()}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      {/* NAVIGASI BAWAH (HP) */}
      <MobileBottomNav />
    </div>
  );
}
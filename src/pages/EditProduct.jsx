import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() =>
    JSON.parse(localStorage.getItem("user"))
  );
  const [shopInfo, setShopInfo] = useState(null);

  // Daftar Kategori (Otomatis diperbarui dari API jika tersedia)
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

  // State Galeri Foto (Gabungan foto lama dari server + foto baru yang diunggah, maks 4)
  const [photoItems, setPhotoItems] = useState([]);

  // State UI/UX
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // State Toast Notifikasi
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const showToast = (message, type) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  useEffect(() => {
    if (token) {
      fetch("https://lapaktani-backend.wasmer.app/api/user", {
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

      fetch("https://lapaktani-backend.wasmer.app/api/my-shop", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
          if (result?.success && result.data) {
            setShopInfo(result.data);
          }
        })
        .catch(() => {});
    }

    fetch("https://lapaktani-backend.wasmer.app/api/categories", {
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
      fetch(`https://lapaktani-backend.wasmer.app/api/products/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
        .then((res) => res.json())
        .then((result) => {
          const product = result.data;
          if (result.success && product) {
            setName(product.name);
            setCategoryId(String(product.category_id));
            setDescription(product.description || "");
            setPrice(product.price);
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
                url: `https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${path}`,
              }))
            );
          } else {
            showToast("Produk tidak ditemukan!", "error");
            setTimeout(() => navigate("/manage-products"), 1500);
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
      showToast("Maksimal 4 foto produk!", "error");
      e.target.value = "";
      return;
    }

    const newItems = [];
    for (const file of selectedFiles.slice(0, remainingSlots)) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`File "${file.name}" melebihi ukuran maksimal 2MB!`, "error");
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

    if (stock === "" || Number(stock) < 0) {
      showToast("Jumlah stok tidak boleh kurang dari 0!", "error");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("category_id", categoryId);
    formData.append("name", name);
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
      const response = await fetch(
        `https://lapaktani-backend.wasmer.app/api/products/${id}`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setLoading(false);
        setIsSuccess(true);
        showToast("Produk berhasil diperbarui!", "success");
        setTimeout(() => navigate(-1), 1500);
      } else {
        const firstErr = data.errors ? Object.values(data.errors)[0][0] : null;
        showToast(
          "Gagal memperbarui: " +
            (firstErr || data.message || "Data tidak valid"),
          "error"
        );
        setLoading(false);
      }
    } catch (err) {
      showToast("Tidak bisa terhubung ke server.", "error");
      setLoading(false);
    }
  };

  const avatarPath = currentUser?.avatar || shopInfo?.user?.avatar;
  const avatarUrl = avatarPath
    ? `https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${avatarPath}`
    : null;
  const displayShopName =
    shopInfo?.shop_name || currentUser?.name || "Toko KebunKita";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-slate-800 font-sans relative">
      {/* TOAST NOTIFICATION */}
      <div
        className={`fixed top-20 left-1/2 transform -translate-x-1/2 z-50 transition-all duration-300 ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-8 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`px-5 py-3 rounded-[3px] shadow-lg font-bold text-xs md:text-sm text-white ${
            toast.type === "success" ? "bg-slate-900" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      </div>

      {/* HEADER SELLER CENTRE */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:opacity-75 transition-opacity">
              Beranda Pembeli
            </Link>
            <Link
              to="/incoming-orders"
              className="hover:opacity-75 transition-opacity"
            >
              Pesanan Masuk
            </Link>
            <Link
              to="/analytics"
              className="hover:opacity-75 transition-opacity"
            >
              Statistik Toko
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/profile" className="hover:opacity-75 transition-opacity">
              {currentUser?.name || "Akun Seller"}
            </Link>
            <Link to="/chat" className="hover:opacity-75 transition-opacity">
              Chat
            </Link>
            <button
              onClick={handleLogout}
              className="hover:opacity-75 transition-opacity"
            >
              Keluar
            </button>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-[28px] font-bold tracking-tight leading-none text-white"
            >
              KebunKita
            </Link>
            <span className="h-6 w-px bg-white/30"></span>
            <span className="text-[18px] text-white/90">Seller Centre</span>
          </div>

          <Link
            to="/"
            className="text-[13px] border border-white/50 hover:bg-white/10 px-4 py-1.5 rounded-[3px] transition-colors"
          >
            Lihat Toko
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-3 md:px-4 pt-4 md:pt-5 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* SIDEBAR NAVIGASI SELLER CENTRE */}
          <aside className="lg:col-span-3 bg-white rounded-[3px] border border-[#ececec] p-4 space-y-4">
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
                <div className="font-semibold text-[14px] text-slate-900 truncate">
                  {displayShopName}
                </div>
                <div className="text-[12px] text-[#2e7d4f]">
                  Penjual Terverifikasi
                </div>
              </div>
            </div>

            <div>
              <div className="text-[12px] text-[#999] mb-1.5 px-3">
                Produk & Rekening
              </div>
              <div className="space-y-0.5 text-[13px]">
                <Link
                  to="/manage-products"
                  className="block px-3 py-2 rounded-[3px] bg-[#e6f2ea] text-[#2e7d4f] font-medium"
                >
                  Produk Saya & Rekening Toko
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <div className="text-[12px] text-[#999] mb-1.5 px-3">
                Pesanan & Performa
              </div>
              <div className="space-y-0.5 text-[13px]">
                <Link
                  to="/incoming-orders"
                  className="block px-3 py-2 rounded-[3px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors"
                >
                  Pesanan Masuk
                </Link>
                <Link
                  to="/analytics"
                  className="block px-3 py-2 rounded-[3px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors"
                >
                  Statistik & Saldo Toko
                </Link>
                <Link
                  to="/chat"
                  className="block px-3 py-2 rounded-[3px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors"
                >
                  Chat Pembeli
                </Link>
              </div>
            </div>
          </aside>

          {/* KONTEN UTAMA: FORM EDIT PRODUK */}
          <div className="lg:col-span-9 space-y-3">
            <div className="bg-white px-5 py-4 rounded-[3px] border border-[#ececec] flex items-center justify-between gap-3">
              <div>
                <h1 className="text-[18px] font-semibold text-slate-900">
                  Ubah Informasi Produk
                </h1>
                <p className="text-[12px] text-[#777] mt-0.5">
                  Perbarui foto, harga, stok, atau deskripsi bunga, tanaman
                  hias, dan bibit buahmu
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-3.5 py-2 border border-[#d9d9d9] hover:border-[#2e7d4f] text-[#555] hover:text-[#2e7d4f] rounded-[3px] text-[13px] transition-colors shrink-0"
              >
                ← Batal Edit
              </button>
            </div>

            {initialLoading ? (
              <div className="bg-white p-6 rounded-[3px] border border-[#ececec] space-y-5 animate-pulse">
                <div className="h-5 bg-[#e9e9e9] rounded w-1/4"></div>
                <div className="flex gap-4 items-center">
                  <div className="w-28 h-28 bg-[#e9e9e9] rounded-[3px]"></div>
                  <div className="flex-1 space-y-3">
                    <div className="h-4 bg-[#e9e9e9] rounded w-2/3"></div>
                    <div className="h-4 bg-[#e9e9e9] rounded w-1/2"></div>
                  </div>
                </div>
                <div className="h-24 bg-[#e9e9e9] rounded w-full"></div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {/* Kartu 1: Informasi Dasar */}
                <div className="bg-white p-5 md:p-6 rounded-[3px] border border-[#ececec] space-y-5">
                  <h2 className="text-[15px] font-semibold text-slate-900 border-b border-[#efefef] pb-3">
                    Informasi Dasar
                  </h2>

                  {/* Foto Produk (Maksimal 4 foto) */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    <label className="md:col-span-3 text-[13px] font-medium text-slate-700 md:text-right md:pt-2">
                      Foto Produk
                    </label>
                    <div className="md:col-span-9 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-3">
                        {photoItems.map((item, index) => (
                          <div
                            key={index}
                            className={`relative w-24 h-24 rounded-[3px] overflow-hidden border bg-[#fafafa] shrink-0 ${
                              index === 0
                                ? "border-[#2e7d4f]"
                                : "border-[#d9d9d9]"
                            }`}
                          >
                            <img
                              src={item.url}
                              alt={`Foto ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {index === 0 && (
                              <span className="absolute bottom-0 inset-x-0 bg-[#2e7d4f]/90 text-white text-[10px] text-center py-0.5">
                                Foto Utama
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(index)}
                              className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white w-5 h-5 rounded-full text-[10px] flex items-center justify-center"
                              title="Hapus foto"
                            >
                              ✕
                            </button>
                          </div>
                        ))}

                        {photoItems.length < 4 && (
                          <label
                            htmlFor="editImageInput"
                            className="w-24 h-24 border-2 border-dashed border-[#d0d0d0] hover:border-[#2e7d4f] bg-[#fafafa] rounded-[3px] flex flex-col items-center justify-center cursor-pointer text-[#999] hover:text-[#2e7d4f] transition-colors shrink-0"
                          >
                            <span className="text-[20px] leading-none">+</span>
                            <span className="text-[12px] mt-1">
                              Tambah foto
                            </span>
                            <span className="text-[10px] text-[#aaa]">
                              ({photoItems.length}/4)
                            </span>
                          </label>
                        )}

                        <input
                          id="editImageInput"
                          type="file"
                          accept="image/jpeg,image/png,image/jpg,image/webp"
                          multiple
                          onChange={handleAddPhotos}
                          className="hidden"
                        />
                      </div>

                      <div className="text-[12px] text-[#777]">
                        Atur hingga 4 foto produk (JPG, PNG, atau WEBP, maks.
                        2MB per foto). Foto pertama menjadi Foto Utama.
                      </div>
                    </div>
                  </div>

                  {/* Nama Produk */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <label className="md:col-span-3 text-[13px] font-medium text-slate-700 md:text-right">
                      <span className="text-red-500 mr-1">*</span>Nama Produk
                    </label>
                    <div className="md:col-span-9">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] text-[13px] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  {/* Kategori */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <label className="md:col-span-3 text-[13px] font-medium text-slate-700 md:text-right">
                      <span className="text-red-500 mr-1">*</span>Kategori
                    </label>
                    <div className="md:col-span-9">
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] text-[13px] bg-white focus:outline-none"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Deskripsi Produk */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    <label className="md:col-span-3 text-[13px] font-medium text-slate-700 md:text-right md:pt-2">
                      <span className="text-red-500 mr-1">*</span>Deskripsi
                      Produk
                    </label>
                    <div className="md:col-span-9">
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows="4"
                        className="w-full px-3.5 py-2.5 border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] text-[13px] focus:outline-none"
                        required
                      ></textarea>
                    </div>
                  </div>
                </div>

                {/* Kartu 2: Informasi Penjualan */}
                <div className="bg-white p-5 md:p-6 rounded-[3px] border border-[#ececec] space-y-5">
                  <h2 className="text-[15px] font-semibold text-slate-900 border-b border-[#efefef] pb-3">
                    Informasi Penjualan
                  </h2>

                  {/* Harga & Satuan */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <label className="md:col-span-3 text-[13px] font-medium text-slate-700 md:text-right">
                      <span className="text-red-500 mr-1">*</span>Harga & Satuan
                    </label>
                    <div className="md:col-span-9 flex flex-col sm:flex-row gap-3">
                      <div className="flex items-center border border-[#d9d9d9] focus-within:border-[#2e7d4f] rounded-[3px] overflow-hidden flex-1">
                        <span className="bg-[#fafafa] px-3 py-2.5 text-[13px] text-[#555] border-r border-[#d9d9d9]">
                          Rp
                        </span>
                        <input
                          type="number"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          className="w-full px-3 py-2.5 text-[13px] font-medium focus:outline-none"
                          required
                        />
                      </div>

                      <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        className="sm:w-48 px-3.5 py-2.5 border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] text-[13px] bg-white text-slate-700 focus:outline-none"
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
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    <label className="md:col-span-3 text-[13px] font-medium text-slate-700 md:text-right md:pt-2.5">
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
                          className="w-10 h-10 border border-[#d9d9d9] hover:border-[#2e7d4f] rounded-[3px] text-[16px] font-semibold text-[#555] hover:text-[#2e7d4f] shrink-0"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={stock}
                          onChange={(e) => setStock(e.target.value)}
                          className="w-full px-3.5 py-2 border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] text-[13px] text-center font-semibold focus:outline-none"
                          required
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setStock((prev) => String(Number(prev || 0) + 1))
                          }
                          className="w-10 h-10 border border-[#d9d9d9] hover:border-[#2e7d4f] rounded-[3px] text-[16px] font-semibold text-[#555] hover:text-[#2e7d4f] shrink-0"
                        >
                          +
                        </button>
                        <span className="text-[13px] text-[#555] shrink-0">
                          {unit || "pot"}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#777]">
                        Ubah ke <strong>0</strong> jika produk sedang habis /
                        tidak tersedia sementara.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Aksi Simpan */}
                <div className="bg-white px-5 py-4 rounded-[3px] border border-[#ececec] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="px-5 py-2 border border-[#d9d9d9] hover:bg-[#f5f5f5] text-[#444] rounded-[3px] text-[13px] transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading || isSuccess}
                    className={`px-6 py-2 rounded-[3px] text-[13px] font-medium text-white transition-colors ${
                      isSuccess
                        ? "bg-[#2e7d4f]"
                        : loading
                        ? "bg-[#b8d9c7] cursor-not-allowed"
                        : "bg-[#2e7d4f] hover:bg-[#276b43]"
                    }`}
                  >
                    {isSuccess
                      ? "Tersimpan"
                      : loading
                      ? "Menyimpan..."
                      : "Simpan Perubahan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>
    </div>
  );
}

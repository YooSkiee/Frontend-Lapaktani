import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function AddProduct() {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("1");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");

  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const showToast = (message, type) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!image) {
      showToast(
        "Jangan lupa masukkan foto bunga atau tanaman terlebih dahulu.",
        "error"
      );
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("category_id", categoryId);
    formData.append("name", name);
    formData.append("description", description);
    formData.append("price", price);
    formData.append("stock", stock);
    formData.append("image", image);

    try {
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/products",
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
        showToast("Produk bunga berhasil ditambahkan.", "success");
        setTimeout(() => navigate("/"), 1500);
      } else {
        showToast(
          "Gagal menambahkan produk: " + (data.message || "Data tidak valid"),
          "error"
        );
        setLoading(false);
      }
    } catch (err) {
      showToast("Koneksi terputus. Coba lagi.", "error");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] relative overflow-hidden font-sans">
      {/* TOAST */}
      <div
        className={`fixed top-8 left-1/2 transform -translate-x-1/2 z-50 transition-all duration-500 ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-10 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`px-6 py-3.5 rounded-2xl shadow-2xl font-bold text-sm text-white ${
            toast.type === "success"
              ? "bg-[#2e7d4f] shadow-emerald-900/20"
              : "bg-red-600 shadow-red-500/30"
          }`}
        >
          {toast.message}
        </div>
      </div>

      <div className="flex-1 py-12 px-4">
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-500 hover:text-[#2e7d4f] font-bold text-sm rounded-full shadow-sm hover:shadow-md border border-slate-200 mb-6 transition-all hover:-translate-x-1 group"
            >
              <span className="transform group-hover:-translate-x-1 transition-transform">
                ←
              </span>{" "}
              Batal Tambah
            </Link>
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">
              Tambah Bunga & Tanaman
            </h2>
            <p className="text-slate-500 mt-2 font-medium">
              Unggah koleksi bunga dan tanaman hias dari kebunmu.
            </p>
          </div>

          <div className="bg-white p-6 md:p-10 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100">
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 md:grid-cols-5 gap-10"
            >
              {/* KOLOM FOTO */}
              <div className="md:col-span-2 flex flex-col">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Foto Asli Produk
                </label>

                <div className="relative group flex-1 min-h-[300px] w-full">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    title="Pilih Foto Produk"
                  />

                  <div
                    className={`absolute inset-0 border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center overflow-hidden transition-all duration-300 ${
                      imagePreview
                        ? "border-[#2e7d4f] bg-[#e6f2ea]/40"
                        : "border-slate-300 bg-slate-50 group-hover:bg-slate-100 group-hover:border-[#2e7d4f] group-hover:shadow-lg"
                    }`}
                  >
                    {imagePreview ? (
                      <>
                        <img
                          src={imagePreview}
                          className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-110"
                          alt="Preview"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                          <span className="bg-white/20 backdrop-blur-md text-white font-bold py-2 px-4 rounded-xl border border-white/40">
                            Ganti Foto
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-6 transform transition-transform group-hover:-translate-y-2">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mx-auto mb-4 text-slate-400 group-hover:text-[#2e7d4f] group-hover:border-[#2e7d4f]/30 transition-all">
                          <svg
                            className="w-7 h-7"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M12 4v16m8-8H4"
                            />
                          </svg>
                        </div>
                        <p className="font-bold text-slate-700 mb-1">
                          Klik untuk unggah foto
                        </p>
                        <p className="text-xs text-slate-400 font-medium">
                          Format: JPG, PNG, JPEG
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* KOLOM FORM */}
              <div className="md:col-span-3 space-y-6">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Nama Bunga / Tanaman
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Mawar Merah Holland Pot 20cm"
                    className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-semibold placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-[#2e7d4f]/15 focus:border-[#2e7d4f] transition-all shadow-sm"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Kategori
                  </label>
                  <select
                    className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-semibold focus:outline-none focus:ring-4 focus:ring-[#2e7d4f]/15 focus:border-[#2e7d4f] transition-all shadow-sm appearance-none cursor-pointer"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "right 1.5rem center",
                      backgroundSize: "1.2em",
                    }}
                  >
                    <option value="1">Bibit Bunga</option>
                    <option value="2">Tanaman Hias</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Harga (Rp)
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
                        Rp
                      </span>
                      <input
                        type="number"
                        placeholder="0"
                        className="w-full pl-12 p-4 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-black text-lg placeholder-slate-300 focus:outline-none focus:ring-4 focus:ring-[#2e7d4f]/15 focus:border-[#2e7d4f] transition-all shadow-sm"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Stok Fisik
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        placeholder="0"
                        className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-black text-lg placeholder-slate-300 focus:outline-none focus:ring-4 focus:ring-[#2e7d4f]/15 focus:border-[#2e7d4f] transition-all shadow-sm"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        required
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                        Pot
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Deskripsi Tanaman
                  </label>
                  <textarea
                    placeholder="Jelaskan tinggi tanaman, kebutuhan sinar matahari, penyiraman, dan kondisi pengiriman..."
                    className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-[#2e7d4f]/15 focus:border-[#2e7d4f] transition-all shadow-sm resize-none"
                    rows="4"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={loading || isSuccess}
                  className={`relative w-full h-16 rounded-2xl font-black text-lg text-white transition-all duration-300 overflow-hidden shadow-lg mt-4 ${
                    isSuccess
                      ? "bg-[#2e7d4f] shadow-emerald-900/20 scale-95"
                      : loading
                      ? "bg-slate-400 cursor-not-allowed shadow-none"
                      : "bg-slate-900 hover:bg-[#2e7d4f] hover:-translate-y-1"
                  }`}
                >
                  <div className="absolute inset-0 flex items-center justify-center transition-all duration-300">
                    {isSuccess ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="3"
                            d="M5 13l4 4L19 7"
                          ></path>
                        </svg>
                        Berhasil Dipublikasi!
                      </span>
                    ) : loading ? (
                      <span className="flex items-center gap-3">
                        <svg
                          className="animate-spin h-5 w-5 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Mengunggah Produk...
                      </span>
                    ) : (
                      <span>Tayangkan Produk Ini</span>
                    )}
                  </div>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>
    </div>
  );
}

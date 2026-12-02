import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("pembeli");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);
  const navigate = useNavigate();

  const showToast = (message, type) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            password,
            role,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        showToast(
          "Pendaftaran berhasil! Mengarahkan ke halaman login...",
          "success"
        );
        setTimeout(() => {
          navigate("/login");
        }, 1500);
      } else {
        const firstError = data.errors
          ? Object.values(data.errors)[0][0]
          : null;
        showToast(
          firstError ||
            data.message ||
            "Gagal mendaftar, periksa kembali data Anda.",
          "error"
        );
        setLoading(false);
      }
    } catch (err) {
      showToast("Tidak dapat terhubung ke server.", "error");
      setLoading(false);
    }
  };

  const roleBtn = (active) =>
    `py-2.5 text-[13px] font-medium rounded-[3px] border transition-colors ${
      active
        ? "border-[#2e7d4f] bg-[#e6f2ea] text-[#2e7d4f]"
        : "border-[#d9d9d9] bg-white text-[#555] hover:border-[#2e7d4f]"
    }`;

  const inputField =
    "w-full px-3.5 py-2.5 border border-[#d9d9d9] focus:border-[#2e7d4f] rounded-[3px] text-[13px] text-[#222] placeholder-[#999] focus:outline-none";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
      {/* TOAST */}
      <div
        className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md transition-all duration-300 ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-8 opacity-0 pointer-events-none"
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
      <header className="bg-white border-b border-[#ececec]">
        <div className="max-w-[1200px] mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-[26px] font-bold tracking-tight leading-none text-[#2e7d4f]"
            >
              KebunKita
            </Link>
            <span className="h-5 w-px bg-[#e0e0e0]"></span>
            <span className="text-[17px] text-[#222]">Daftar</span>
          </div>

          <Link to="/" className="text-[13px] text-[#2e7d4f] hover:underline">
            Kembali ke Beranda
          </Link>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex-1 bg-[#2e7d4f] flex items-center py-8 md:py-12 px-4">
        <div className="w-full max-w-[1040px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* BRANDING KIRI */}
          <div className="lg:col-span-7 text-white space-y-5">
            <span className="inline-block px-3 py-1 bg-white/15 rounded-[2px] text-[12px]">
              Komunitas Pecinta Taman & Nursery Lokal
            </span>

            <h1 className="text-[36px] md:text-[44px] font-bold tracking-tight leading-none">
              KebunKita
            </h1>

            <p className="text-[15px] md:text-[16px] text-white/90 leading-relaxed max-w-lg">
              Daftar sekarang untuk mulai mengoleksi bunga, tanaman hias, dan
              bibit buah pilihan, atau buka lapak kebun dan nursery untuk
              menjangkau lebih banyak pembeli.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 max-w-lg text-[12px]">
              <div className="bg-white/10 border border-white/15 rounded-[3px] p-3.5">
                <div className="font-semibold text-[13px] mb-1">
                  Akun Pembeli
                </div>
                <p className="text-white/80 leading-relaxed">
                  Cari bunga, tanaman hias, dan bibit buah sesuai kebutuhan,
                  konsultasi via chat penjual, dan transaksi aman.
                </p>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-[3px] p-3.5">
                <div className="font-semibold text-[13px] mb-1">
                  Akun Penjual / Nursery
                </div>
                <p className="text-white/80 leading-relaxed">
                  Jual bunga, tanaman hias, bibit buah, hingga media tanam
                  langsung dari kebun atau nursery-mu.
                </p>
              </div>
            </div>
          </div>

          {/* FORM DAFTAR KANAN */}
          <div className="lg:col-span-5 w-full max-w-[400px] mx-auto lg:ml-auto bg-white rounded-[3px] shadow-md p-6 md:p-7">
            <div className="mb-5">
              <h2 className="text-[20px] font-semibold text-[#222]">
                Daftar Akun Baru
              </h2>
              <p className="text-[12px] text-[#777] mt-0.5">
                Lengkapi data di bawah ini untuk membuat akun KebunKita
              </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-[12px] text-[#555] mb-1.5">
                  Daftar Sebagai
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole("pembeli")}
                    className={roleBtn(role === "pembeli")}
                  >
                    Pembeli
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("petani")}
                    className={roleBtn(role === "petani")}
                  >
                    Penjual / Nursery
                  </button>
                </div>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Nama Lengkap"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputField}
                  required
                />
              </div>

              <div>
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputField}
                  required
                />
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password (min. 6 karakter)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputField} pr-10`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888] hover:text-[#2e7d4f]"
                  title={
                    showPassword ? "Sembunyikan password" : "Lihat password"
                  }
                >
                  {showPassword ? (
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
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  ) : (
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
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13px] font-medium rounded-[3px] transition-colors"
              >
                {loading ? "Memproses..." : "Daftar"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px bg-[#ececec] flex-1"></span>
              <span className="text-[11px] text-[#aaa] uppercase">Atau</span>
              <span className="h-px bg-[#ececec] flex-1"></span>
            </div>

            <p className="text-center text-[13px] text-[#777]">
              Sudah punya akun?{" "}
              <Link
                to="/login"
                className="text-[#2e7d4f] font-medium hover:underline"
              >
                Masuk
              </Link>
            </p>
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

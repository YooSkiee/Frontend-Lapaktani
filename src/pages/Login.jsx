import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";

// Ilustrasi pot bunga taman (SVG inline, tanpa file gambar eksternal)
function FlowerPotIllustration({ className = "" }) {
  return (
    <svg
      viewBox="0 0 440 340"
      className={className}
      role="img"
      aria-label="Pot berisi bunga mekar dan tanaman hias taman"
    >
      {/* Latar bulat & bayangan */}
      <circle cx="220" cy="165" r="150" fill="#358e5a" />
      <ellipse cx="220" cy="312" rx="145" ry="13" fill="#1e5435" />

      {/* Batang & Dedaunan */}
      <path
        d="M220 225 C220 175 215 135 220 95"
        fill="none"
        stroke="#a6dc9a"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M218 225 C190 190 165 160 148 135"
        fill="none"
        stroke="#8fd182"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M222 225 C250 190 275 160 292 135"
        fill="none"
        stroke="#8fd182"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Daun rimbun */}
      <path d="M216 178 Q172 162 162 192 Q192 204 216 178 Z" fill="#a6dc9a" />
      <path d="M224 166 Q268 150 278 180 Q248 192 224 166 Z" fill="#78c273" />
      <path d="M180 218 Q134 202 126 232 Q158 242 180 218 Z" fill="#68b363" />
      <path d="M260 218 Q306 202 314 232 Q282 242 260 218 Z" fill="#a6dc9a" />

      {/* Bunga Tengah Besar */}
      <g transform="translate(220 92)">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-24"
            rx="15"
            ry="23"
            fill="#e65c96"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="14" fill="#f7c948" />
        <circle cx="-4" cy="-3" r="3" fill="#d99b1e" />
        <circle cx="5" cy="2" r="2.5" fill="#d99b1e" />
      </g>

      {/* Bunga Kiri */}
      <g transform="translate(148 132)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-18"
            rx="11"
            ry="17"
            fill="#f59eb8"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="10" fill="#f7c948" />
      </g>

      {/* Bunga Kanan */}
      <g transform="translate(292 132)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-18"
            rx="11"
            ry="17"
            fill="#ffffff"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="10" fill="#f7c948" />
      </g>

      {/* Pot Terakota */}
      <polygon points="145,232 295,232 276,310 164,310" fill="#d47a4c" />
      <polygon points="150,252 290,252 287,263 153,263" fill="#b86237" />
      <rect x="136" y="216" width="168" height="22" rx="4" fill="#e0885a" />
    </svg>
  );
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // State UI/UX & Animasi
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // State Toast Notifikasi
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const navigate = useNavigate();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const showToast = (message, type) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(
        "https://lapaktani-backend.wasmer.app/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );
      const data = await response.json();

      if (data.success) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.data));

        let targetPath = "/";
        if (data.data?.role === "admin") {
          targetPath = "/admin";
        } else if (data.data?.role === "petani") {
          // Cek apakah seller sudah mengajukan toko dan sudah disetujui Admin
          try {
            const shopRes = await fetch(
              "https://lapaktani-backend.wasmer.app/api/my-shop",
              {
                headers: {
                  Authorization: `Bearer ${data.token}`,
                  Accept: "application/json",
                },
              }
            );
            const shopData = await shopRes.json();
            if (shopData.success && shopData.data?.status === "approved") {
              targetPath = "/manage-products";
            } else {
              targetPath = "/open-shop";
            }
          } catch {
            targetPath = "/open-shop";
          }
        }

        setIsSuccess(true);
        showToast(
          targetPath === "/open-shop"
            ? "Berhasil masuk! Lengkapi & tunggu verifikasi profil tokomu..."
            : "Berhasil masuk! Mengalihkan...",
          "success"
        );

        setTimeout(() => navigate(targetPath), 1200);
      } else {
        setLoading(false);
        showToast(data.message || "Email atau password salah.", "error");
      }
    } catch (err) {
      setLoading(false);
      showToast("Terjadi kesalahan pada server.", "error");
    }
  };

  const inputCls =
    "w-full px-3.5 py-3 bg-white border border-[#d9d9d9] rounded-[3px] text-[14px] text-[#222] placeholder-[#aaa] focus:outline-none focus:border-[#2e7d4f] focus:ring-1 focus:ring-[#2e7d4f] transition-colors";

  const points = [
    "Tanaman sehat langsung dari kebun penjualnya",
    "Bayar tunai (COD), transfer, atau QRIS",
    "Pengemasan aman sampai ke halaman rumahmu",
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
      {/* TOAST */}
      <div
        className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md transition-all duration-300 ${
          toast.show
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0 pointer-events-none"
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

      {/* HEADER PUTIH */}
      <header className="bg-white border-b border-[#ececec]">
        <div className="max-w-[1200px] mx-auto px-4 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 md:gap-4">
            <Link
              to="/"
              className="text-[24px] md:text-[30px] font-bold tracking-tight leading-none text-[#2e7d4f]"
            >
              KebunKita
            </Link>
            <span className="h-6 w-px bg-[#e0e0e0]"></span>
            <span className="text-[16px] md:text-[20px]">Log In</span>
          </div>

          <Link
            to="/"
            className="text-[13px] md:text-[14px] text-[#2e7d4f] hover:underline"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </header>

      {/* HERO */}
      <main className="flex-1 bg-[#2e7d4f] flex items-center py-8 md:py-12 px-4">
        <div className="max-w-[1200px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* KIRI: pesan + ilustrasi (desktop) */}
          <div
            className={`hidden lg:flex lg:col-span-7 items-center gap-6 text-white transition-all duration-700 motion-reduce:transition-none ${
              isMounted
                ? "translate-y-0 opacity-100"
                : "translate-y-4 opacity-0"
            }`}
          >
            <div className="flex-1 min-w-0">
              <h1 className="text-[34px] xl:text-[38px] font-semibold leading-[1.25] tracking-tight">
                Bunga dan tanaman hias segar, langsung dari kebun penjualnya.
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-white/85 max-w-md">
                Percantik taman dan teras rumahmu dengan koleksi bunga pilihan
                dari seller lokal terpercaya.
              </p>

              <ul className="mt-7 space-y-3 text-[14px]">
                {points.map((text) => (
                  <li key={text} className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <FlowerPotIllustration className="hidden xl:block w-[300px] shrink-0" />
          </div>

          {/* KANAN: kartu login */}
          <div
            className={`lg:col-span-5 w-full max-w-[420px] mx-auto lg:ml-auto lg:mr-0 bg-white rounded-[4px] shadow-[0_2px_12px_rgba(0,0,0,0.15)] p-6 sm:p-8 transition-all duration-700 ease-out motion-reduce:transition-none ${
              isMounted
                ? "translate-y-0 opacity-100"
                : "translate-y-6 opacity-0"
            }`}
          >
            <h2 className="text-[22px] font-semibold">Log In</h2>
            <p className="text-[13px] text-[#777] mt-1 mb-6">
              Masuk ke akun pembeli, seller, atau admin KebunKita
            </p>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-[13px] text-[#555] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-[13px] text-[#555] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    required
                    className={`${inputCls} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 px-3.5 flex items-center text-[#999] hover:text-[#555] focus:outline-none focus-visible:text-[#2e7d4f]"
                    title={
                      showPassword ? "Sembunyikan password" : "Lihat password"
                    }
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Lihat password"
                    }
                  >
                    {showPassword ? (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || isSuccess}
                className={`w-full h-11 rounded-[3px] text-[14px] font-medium text-white transition-colors mt-2 ${
                  isSuccess
                    ? "bg-[#2e7d4f]"
                    : loading
                    ? "bg-[#6fb08f] cursor-not-allowed"
                    : "bg-[#2e7d4f] hover:bg-[#276b43]"
                }`}
              >
                {isSuccess
                  ? "Berhasil masuk"
                  : loading
                  ? "Memverifikasi..."
                  : "Log In"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px bg-[#ececec] flex-1"></div>
              <span className="text-[12px] text-[#999]">atau</span>
              <div className="h-px bg-[#ececec] flex-1"></div>
            </div>

            <div className="text-center text-[13px] text-[#777]">
              Baru di KebunKita?{" "}
              <Link
                to="/register"
                className="text-[#2e7d4f] font-medium hover:underline"
              >
                Daftar
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>
    </div>
  );
}
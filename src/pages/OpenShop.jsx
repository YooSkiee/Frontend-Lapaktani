import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const STORAGE_BASE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

const getImageUrl = (path) => {
  if (!path) return null;
  const clean = path.replace(/\\/g, "/");
  if (clean.startsWith("http")) return clean;
  return `${STORAGE_BASE_URL}/${clean}`;
};

export default function OpenShop() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() =>
    JSON.parse(localStorage.getItem("user"))
  );

  const [shop, setShop] = useState(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Pendaftaran Toko
  const [shopName, setShopName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState(currentUser?.address || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");

  // Pemilih Wilayah Indonesia (Provinsi -> Kab/Kota -> Kecamatan -> Kelurahan)
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);

  const [selectedProvince, setSelectedProvince] = useState({
    id: "",
    name: "",
  });
  const [selectedRegency, setSelectedRegency] = useState({ id: "", name: "" });
  const [selectedDistrict, setSelectedDistrict] = useState({
    id: "",
    name: "",
  });
  const [selectedVillage, setSelectedVillage] = useState({ id: "", name: "" });
  const [streetDetail, setStreetDetail] = useState("");

  // Koordinat GPS & Peta Lokasi Kebun
  const [coords, setCoords] = useState(null);
  const [locatingGps, setLocatingGps] = useState(false);

  // Foto Logo dan Kebun / Nursery
  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [farmImage, setFarmImage] = useState(null);
  const [farmPreview, setFarmPreview] = useState(null);

  // Toast
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3500);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const toTitleCase = (str) =>
    str
      ? str
          .toLowerCase()
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      : "";

  const normalizeRegion = (str = "") =>
    str
      .toLowerCase()
      .replace(
        /^(provinsi|province|daerah istimewa|daerah khusus ibukota|dki|di|kabupaten|kab\.|kota|city|kecamatan|kec\.|kelurahan|kel\.|desa)\s+/gi,
        ""
      )
      .replace(/\s+(city|regency|province)$/gi, "")
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const syncRegionDropdowns = async (
    { stateText, cityText, districtText, villageText, extraCandidates = [] },
    provSource = provinces
  ) => {
    let provList = provSource;
    if (!provList || provList.length === 0) {
      const pRes = await fetch(
        "https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json"
      );
      provList = await pRes.json();
      if (Array.isArray(provList)) setProvinces(provList);
    }

    const normState = normalizeRegion(stateText);
    if (!normState) return false;

    const matchedProv = provList.find((p) => {
      const np = normalizeRegion(p.name);
      return (
        np === normState || np.includes(normState) || normState.includes(np)
      );
    });

    if (!matchedProv) return false;

    setSelectedProvince({ id: matchedProv.id, name: matchedProv.name });
    setSelectedRegency({ id: "", name: "" });
    setSelectedDistrict({ id: "", name: "" });
    setSelectedVillage({ id: "", name: "" });
    setRegencies([]);
    setDistricts([]);
    setVillages([]);

    const rRes = await fetch(
      `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${matchedProv.id}.json`
    );
    const rData = await rRes.json();
    if (!Array.isArray(rData)) return true;
    setRegencies(rData);

    const normCity = normalizeRegion(cityText);
    if (!normCity) return true;

    const isKota = /^kota\b|\bcity$/i.test((cityText || "").trim());
    const matchedReg =
      rData.find((r) => {
        const nr = normalizeRegion(r.name);
        const regIsKota = r.name.toLowerCase().startsWith("kota ");
        return nr === normCity && regIsKota === isKota;
      }) ||
      rData.find((r) => {
        const nr = normalizeRegion(r.name);
        return (
          nr === normCity || nr.includes(normCity) || normCity.includes(nr)
        );
      });

    if (!matchedReg) return true;
    setSelectedRegency({ id: matchedReg.id, name: matchedReg.name });

    const dRes = await fetch(
      `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${matchedReg.id}.json`
    );
    const dData = await dRes.json();
    if (!Array.isArray(dData)) return true;
    setDistricts(dData);

    const cityShort = normalizeRegion(matchedReg.name);
    const rawDistrictCandidates = [
      districtText,
      villageText,
      ...extraCandidates,
    ]
      .filter(Boolean)
      .map(normalizeRegion)
      .filter(Boolean);

    const expandedDistrictCandidates = [];
    for (const cand of rawDistrictCandidates) {
      expandedDistrictCandidates.push(cand);
      if (cityShort && !cand.startsWith(cityShort)) {
        expandedDistrictCandidates.push(`${cityShort} ${cand}`);
      }
    }

    const matchedDist =
      dData.find((d) =>
        expandedDistrictCandidates.includes(normalizeRegion(d.name))
      ) ||
      dData.find((d) => {
        const nd = normalizeRegion(d.name);
        return expandedDistrictCandidates.some(
          (c) => nd.includes(c) || c.includes(nd)
        );
      });

    if (!matchedDist) return true;
    setSelectedDistrict({ id: matchedDist.id, name: matchedDist.name });

    const vRes = await fetch(
      `https://www.emsifa.com/api-wilayah-indonesia/api/villages/${matchedDist.id}.json`
    );
    const vData = await vRes.json();
    if (!Array.isArray(vData)) return true;
    setVillages(vData);

    const villageCandidates = [villageText, districtText, ...extraCandidates]
      .filter(Boolean)
      .map(normalizeRegion)
      .filter((c) => c && c !== normalizeRegion(matchedDist.name));

    const matchedVill =
      vData.find((v) => villageCandidates.includes(normalizeRegion(v.name))) ||
      vData.find((v) => {
        const nv = normalizeRegion(v.name);
        return villageCandidates.some((c) => nv.includes(c) || c.includes(nv));
      });

    if (matchedVill) {
      setSelectedVillage({ id: matchedVill.id, name: matchedVill.name });
    }

    return true;
  };

  // Ambil Daftar Provinsi Indonesia
  useEffect(() => {
    fetch("https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setProvinces(data);
      })
      .catch((err) => console.error("Gagal memuat daftar provinsi:", err));
  }, []);

  // Cek status toko user saat ini & sinkronkan role di localStorage
  const fetchMyShop = async () => {
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const [shopRes, userRes] = await Promise.all([
        fetch("https://lapaktani-backend.wasmer.app/api/my-shop", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch("https://lapaktani-backend.wasmer.app/api/user", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }).catch(() => null),
      ]);

      let latestUser = currentUser;
      if (userRes && userRes.ok) {
        const userData = await userRes.json();
        latestUser = userData.data || userData;
        localStorage.setItem("user", JSON.stringify(latestUser));
        setCurrentUser(latestUser);
      }

      const result = await shopRes.json();
      if (result.success && result.data) {
        setShop(result.data);

        if (
          result.data.status === "approved" &&
          latestUser &&
          latestUser.role !== "petani"
        ) {
          const updatedUser = { ...latestUser, role: "petani" };
          localStorage.setItem("user", JSON.stringify(updatedUser));
          setCurrentUser(updatedUser);
        }

        if (result.data.status === "rejected") {
          setShopName(result.data.shop_name || "");
          setDescription(result.data.description || "");
          setAddress(result.data.address || "");
          setPhone(result.data.phone || "");
          if (result.data.logo) {
            setLogoPreview(getImageUrl(result.data.logo));
          }
          if (result.data.farm_image) {
            setFarmPreview(getImageUrl(result.data.farm_image));
          }
        }
      }
    } catch (err) {
      console.error("Gagal mengecek status toko:", err);
    } finally {
      setLoadingShop(false);
    }
  };

  useEffect(() => {
    fetchMyShop();
  }, [token]);

  // Handler Dropdown Wilayah Berjenjang
  const handleProvinceChange = async (e) => {
    const id = e.target.value;
    const found = provinces.find((p) => String(p.id) === String(id));
    setSelectedProvince({ id, name: found?.name || "" });
    setSelectedRegency({ id: "", name: "" });
    setSelectedDistrict({ id: "", name: "" });
    setSelectedVillage({ id: "", name: "" });
    setRegencies([]);
    setDistricts([]);
    setVillages([]);
    setCoords(null);

    if (id) {
      try {
        const res = await fetch(
          `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${id}.json`
        );
        const data = await res.json();
        if (Array.isArray(data)) setRegencies(data);
      } catch (err) {
        console.error("Gagal memuat kabupaten/kota:", err);
      }
    }
  };

  const handleRegencyChange = async (e) => {
    const id = e.target.value;
    const found = regencies.find((r) => String(r.id) === String(id));
    setSelectedRegency({ id, name: found?.name || "" });
    setSelectedDistrict({ id: "", name: "" });
    setSelectedVillage({ id: "", name: "" });
    setDistricts([]);
    setVillages([]);
    setCoords(null);

    if (id) {
      try {
        const res = await fetch(
          `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${id}.json`
        );
        const data = await res.json();
        if (Array.isArray(data)) setDistricts(data);
      } catch (err) {
        console.error("Gagal memuat kecamatan:", err);
      }
    }
  };

  const handleDistrictChange = async (e) => {
    const id = e.target.value;
    const found = districts.find((d) => String(d.id) === String(id));
    setSelectedDistrict({ id, name: found?.name || "" });
    setSelectedVillage({ id: "", name: "" });
    setVillages([]);
    setCoords(null);

    if (id) {
      try {
        const res = await fetch(
          `https://www.emsifa.com/api-wilayah-indonesia/api/villages/${id}.json`
        );
        const data = await res.json();
        if (Array.isArray(data)) setVillages(data);
      } catch (err) {
        console.error("Gagal memuat kelurahan/desa:", err);
      }
    }
  };

  const handleVillageChange = (e) => {
    const id = e.target.value;
    const found = villages.find((v) => String(v.id) === String(id));
    setSelectedVillage({ id, name: found?.name || "" });
    setCoords(null);
  };

  // Gabungkan Wilayah + Detail Jalan ke Alamat Lengkap Kebun
  useEffect(() => {
    const regionParts = [
      selectedVillage.name ? `Kel. ${toTitleCase(selectedVillage.name)}` : "",
      selectedDistrict.name ? `Kec. ${toTitleCase(selectedDistrict.name)}` : "",
      selectedRegency.name ? toTitleCase(selectedRegency.name) : "",
      selectedProvince.name ? toTitleCase(selectedProvince.name) : "",
    ].filter(Boolean);

    if (regionParts.length > 0 || streetDetail.trim()) {
      const combined = [streetDetail.trim(), regionParts.join(", ")]
        .filter(Boolean)
        .join(", ");
      setAddress(combined);
    }
  }, [
    selectedProvince,
    selectedRegency,
    selectedDistrict,
    selectedVillage,
    streetDetail,
  ]);

  // Deteksi Lokasi GPS & Isi Otomatis Dropdown Wilayah Kebun
  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      showToast("Browser tidak mendukung deteksi lokasi GPS.", "error");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({
          lat: latitude.toFixed(6),
          lng: longitude.toFixed(6),
        });

        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            { headers: { "Accept-Language": "id" } }
          );
          const geoData = await geoRes.json();
          const addr = geoData?.address || {};

          const rawState = addr.state || addr.region || "";
          const rawCity =
            addr.city || addr.county || addr.town || addr.municipality || "";
          const rawDistrict =
            addr.city_district ||
            addr.district ||
            addr.suburb ||
            addr.borough ||
            "";
          const rawVillage =
            addr.village ||
            addr.suburb ||
            addr.quarter ||
            addr.neighbourhood ||
            addr.hamlet ||
            "";
          const rawRoad = [addr.road, addr.house_number]
            .filter(Boolean)
            .join(" ");

          const displayParts = (geoData?.display_name || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

          const extraCandidates = [
            addr.suburb,
            addr.city_district,
            addr.district,
            addr.quarter,
            addr.village,
            addr.neighbourhood,
            addr.hamlet,
            ...displayParts,
          ].filter(Boolean);

          setStreetDetail(rawRoad || "");

          const matched = await syncRegionDropdowns({
            stateText: rawState,
            cityText: rawCity,
            districtText: rawDistrict,
            villageText: rawVillage,
            extraCandidates,
          });

          if (matched) {
            showToast(
              "Lokasi GPS kebun berhasil dideteksi dan kolom wilayah terisi otomatis!",
              "success"
            );
          } else if (geoData?.display_name) {
            setAddress(geoData.display_name);
            showToast(
              "Koordinat GPS & alamat kebun berhasil diambil.",
              "success"
            );
          } else {
            showToast(
              "Koordinat ditemukan, silakan pilih wilayah secara manual.",
              "error"
            );
          }
        } catch {
          showToast("Gagal menerjemahkan koordinat GPS ke alamat.", "error");
        } finally {
          setLocatingGps(false);
        }
      },
      (err) => {
        setLocatingGps(false);
        if (err.code === 1) {
          showToast(
            "Izin akses lokasi ditolak. Aktifkan izin lokasi di browser kamu.",
            "error"
          );
        } else {
          showToast("Tidak dapat mengambil lokasi GPS saat ini.", "error");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogo(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleFarmChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFarmImage(file);
      setFarmPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!shopName.trim() || !address.trim() || !phone.trim()) {
      showToast(
        "Nama toko/nursery, alamat kebun, dan nomor WhatsApp wajib diisi!",
        "error"
      );
      return;
    }

    if (!farmImage && !farmPreview) {
      showToast(
        "Foto kebun / nursery wajib diunggah sebagai bukti penjual!",
        "error"
      );
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("shop_name", shopName);
    if (description) formData.append("description", description);
    formData.append("address", address);
    formData.append("phone", phone);
    if (logo) formData.append("logo", logo);
    if (farmImage) formData.append("farm_image", farmImage);

    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/shops/register",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: formData,
        }
      );
      const result = await res.json();

      if (res.ok && result.success) {
        showToast(
          result.message || "Pendaftaran toko berhasil dikirim!",
          "success"
        );
        setShop(result.data);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const firstError = result.errors
          ? Object.values(result.errors)[0][0]
          : null;
        showToast(
          firstError || result.message || "Gagal mendaftarkan toko.",
          "error"
        );
      }
    } catch (err) {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const mapQuery = coords
    ? `${coords.lat},${coords.lng}`
    : address.trim()
    ? encodeURIComponent(address.trim())
    : "";

  const topLink = "hover:opacity-75 transition-opacity";
  const card = "bg-white rounded-[3px] border border-[#ececec]";
  const cardHead = "border-b border-[#efefef] pb-3";
  const rowLabel =
    "md:col-span-3 text-[13px] md:text-[14px] text-[#555] md:text-right";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d0d0d0] focus:border-[#2e7d4f] rounded-[3px] text-[13px] md:text-[14px] text-[#222] focus:outline-none";
  const dropZone =
    "border-2 border-dashed border-[#d0d0d0] hover:border-[#2e7d4f] bg-[#fafafa] flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-colors";
  const btnPrimary =
    "px-6 py-2.5 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13px] md:text-[14px] rounded-[3px] transition-colors";
  const stepDot = (cls) =>
    `w-7 h-7 md:w-8 md:h-8 rounded-full text-[12px] font-semibold flex items-center justify-center mb-1.5 ${cls}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
      {/* TOAST */}
      <div
        className={`fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md transition-all duration-300 ${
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

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        <div className="hidden md:block">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
            <div className="flex items-center gap-4">
              <Link to="/" className={topLink}>
                Beranda KebunKita
              </Link>
              <span className="text-white/60">
                Program Mitra Nursery & Kebun Lokal
              </span>
            </div>

            <div className="flex items-center gap-5">
              <Link to="/my-orders" className={topLink}>
                Pesanan Saya
              </Link>
              <NotificationBell />
              <Link to="/chat" className={topLink}>
                Chat
              </Link>
              <Link to="/profile" className={topLink}>
                {currentUser?.name || "Akun"}
              </Link>
              <button onClick={handleLogout} className={topLink}>
                Keluar
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2.5 md:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <Link
              to="/"
              className="md:hidden w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-base shrink-0"
              title="Kembali"
            >
              ←
            </Link>

            <Link
              to="/"
              className="hidden md:inline-block text-[28px] font-bold tracking-tight leading-none text-white shrink-0"
            >
              KebunKita
            </Link>
            <span className="hidden md:inline-block h-6 w-px bg-white/30"></span>
            <span className="text-[15px] md:text-[18px] text-white md:text-white/90 truncate">
              Pendaftaran Toko & Nursery
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>

            <Link
              to="/"
              className="hidden md:inline-block text-[13px] border border-white/50 hover:bg-white/10 px-4 py-1.5 rounded-[3px] transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[900px] mx-auto px-3 md:px-4 pt-4 md:pt-6">
        {/* STEPPER */}
        <div className={`${card} p-4 md:p-5 mb-3`}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col items-center">
              <div
                className={stepDot(
                  !shop || shop.status === "rejected"
                    ? "bg-[#2e7d4f] text-white"
                    : "bg-[#e6f2ea] text-[#2e7d4f]"
                )}
              >
                1
              </div>
              <span className="text-[12px] md:text-[13px] font-medium text-[#222]">
                Isi Profil Toko
              </span>
              <span className="text-[11px] text-[#999] hidden sm:block">
                Nama nursery, alamat & foto kebun
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div
                className={stepDot(
                  shop?.status === "pending"
                    ? "bg-amber-500 text-white"
                    : shop?.status === "approved"
                    ? "bg-[#e6f2ea] text-[#2e7d4f]"
                    : "bg-[#efefef] text-[#aaa]"
                )}
              >
                2
              </div>
              <span className="text-[12px] md:text-[13px] font-medium text-[#222]">
                Verifikasi Admin
              </span>
              <span className="text-[11px] text-[#999] hidden sm:block">
                Peninjauan data penjual
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div
                className={stepDot(
                  shop?.status === "approved"
                    ? "bg-[#2e7d4f] text-white"
                    : "bg-[#efefef] text-[#aaa]"
                )}
              >
                3
              </div>
              <span className="text-[12px] md:text-[13px] font-medium text-[#222]">
                Mulai Jualan
              </span>
              <span className="text-[11px] text-[#999] hidden sm:block">
                Akses Seller Centre
              </span>
            </div>
          </div>
        </div>

        {loadingShop ? (
          <div className="bg-white p-6 md:p-8 rounded-[3px] space-y-4 animate-pulse">
            <div className="h-6 bg-[#e9e9e9] rounded w-1/3"></div>
            <div className="h-24 bg-[#e9e9e9] rounded w-full"></div>
            <div className="h-24 bg-[#e9e9e9] rounded w-full"></div>
          </div>
        ) : shop?.status === "pending" ? (
          <div
            className={`${card} border-t-[3px] border-t-amber-500 p-6 md:p-10 text-center`}
          >
            <span className="inline-block px-3 leading-6 bg-amber-50 text-amber-700 border border-amber-200 rounded-[2px] text-[12px] mb-3">
              Menunggu persetujuan Admin
            </span>
            <h1 className="text-[18px] md:text-[22px] font-semibold text-[#222] mb-2">
              Pendaftaran toko "{shop.shop_name}" sedang ditinjau
            </h1>
            <p className="text-[13px] md:text-[14px] text-[#777] max-w-lg mx-auto leading-relaxed mb-6">
              Terima kasih telah mendaftar sebagai mitra penjual KebunKita. Tim
              Admin kami sedang memverifikasi profil usaha dan foto
              kebun/nursery milikmu. Kamu bisa mulai mengunggah koleksi bunga,
              tanaman hias, dan bibit buah segera setelah disetujui.
            </p>

            <div className="max-w-md mx-auto bg-[#fafafa] border border-[#ececec] rounded-[3px] p-4 text-left text-[13px] space-y-2.5 mb-6">
              <div className="flex justify-between gap-4">
                <span className="text-[#888]">Nama Toko / Nursery</span>
                <span className="text-[#222]">{shop.shop_name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#888]">No. WhatsApp</span>
                <span className="text-[#2e7d4f]">{shop.phone}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#888] shrink-0">Alamat Kebun</span>
                <span className="text-[#444] text-right">{shop.address}</span>
              </div>
            </div>

            <Link to="/" className={`${btnPrimary} inline-block`}>
              Kembali ke Beranda
            </Link>
          </div>
        ) : shop?.status === "approved" ? (
          <div
            className={`${card} border-t-[3px] border-t-[#2e7d4f] p-6 md:p-10 text-center`}
          >
            <span className="inline-block px-3 leading-6 bg-[#e6f2ea] text-[#2e7d4f] border border-[#cde5d6] rounded-[2px] text-[12px] mb-3">
              Toko aktif & terverifikasi
            </span>
            <h1 className="text-[18px] md:text-[22px] font-semibold text-[#222] mb-2">
              Selamat! Toko "{shop.shop_name}" sudah siap jualan
            </h1>
            <p className="text-[13px] md:text-[14px] text-[#777] max-w-lg mx-auto leading-relaxed mb-6">
              Akunmu telah diverifikasi sebagai penjual di KebunKita. Masuk ke
              Seller Centre untuk mulai menambahkan koleksi bunga, tanaman hias,
              dan bibit buah ke etalase tokomu.
            </p>

            <Link
              to="/manage-products"
              className={`${btnPrimary} inline-block`}
            >
              Masuk ke Seller Centre
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {shop?.status === "rejected" && (
              <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-600 p-4 rounded-[3px]">
                <div className="font-medium text-[13px] md:text-[14px] text-red-800 mb-1">
                  Pengajuan toko sebelumnya ditolak Admin
                </div>
                <p className="text-[13px] text-red-700">
                  Alasan:{" "}
                  <strong>
                    {shop.rejection_reason ||
                      "Data usaha atau foto kebun belum lengkap/jelas."}
                  </strong>
                </p>
                <p className="text-[12px] text-red-600 mt-1">
                  Silakan perbaiki data di bawah ini dan kirim ulang pengajuan
                  tokomu.
                </p>
              </div>
            )}

            {/* Informasi toko */}
            <div className={`${card} p-4 md:p-7 space-y-4 md:space-y-5`}>
              <div className={cardHead}>
                <h2 className="text-[15px] font-semibold">
                  Informasi Profil Toko
                </h2>
                <p className="text-[12px] text-[#777] mt-0.5">
                  Nama dan logo toko akan tampil di halaman produkmu kepada
                  pembeli
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-center">
                <label className={rowLabel}>Logo Toko</label>
                <div className="md:col-span-9 flex items-center gap-4">
                  <label
                    htmlFor="logoInput"
                    className={`${dropZone} w-16 h-16 md:w-20 md:h-20 rounded-full shrink-0`}
                  >
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="Logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <span className="text-[18px] leading-none text-[#999]">
                          +
                        </span>
                        <span className="text-[11px] text-[#999]">Logo</span>
                      </>
                    )}
                  </label>
                  <input
                    id="logoInput"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <div className="text-[12px] text-[#999] space-y-0.5">
                    <p className="text-[#555]">
                      Unggah foto profil toko (opsional)
                    </p>
                    <p>Format JPG, PNG, WEBP (maks. 2MB)</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                <label className={rowLabel}>
                  <span className="text-red-500 mr-1">*</span>Nama Toko /
                  Nursery
                </label>
                <div className="md:col-span-9">
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Contoh: Kebun Bunga Berastagi / Flora & Bibit Nursery"
                    className={inputBase}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start">
                <label className={`${rowLabel} md:pt-2`}>Deskripsi Toko</label>
                <div className="md:col-span-9">
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ceritakan koleksi bunga, tanaman hias, atau bibit buah unggulan dari kebunmu..."
                    rows="3"
                    className={inputBase}
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Alamat & kontak */}
            <div className={`${card} p-4 md:p-7 space-y-4 md:space-y-5`}>
              <div className={cardHead}>
                <h2 className="text-[15px] font-semibold">
                  Alamat Kebun & Kontak Toko
                </h2>
                <p className="text-[12px] text-[#777] mt-0.5">
                  Digunakan sebagai lokasi asal pengiriman dan koordinasi
                  pesanan
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                <label className={rowLabel}>
                  <span className="text-red-500 mr-1">*</span>No. WhatsApp Toko
                </label>
                <div className="md:col-span-9">
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className={inputBase}
                    required
                  />
                </div>
              </div>

              {/* Pemilih Wilayah Berjenjang */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start">
                <label className={`${rowLabel} md:pt-2`}>
                  <span className="text-red-500 mr-1">*</span>Wilayah Kebun
                </label>
                <div className="md:col-span-9 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleUseCurrentGps}
                      disabled={locatingGps}
                      className="px-3.5 py-1.5 bg-[#e6f2ea] hover:bg-[#d7ebde] border border-[#cde5d6] text-[#2e7d4f] text-[12px] font-medium rounded-[3px] transition-colors"
                    >
                      {locatingGps
                        ? "Mendeteksi titik lokasi kebun..."
                        : "Gunakan Lokasi GPS Kebun Saat Ini"}
                    </button>
                    <span className="text-[11px] text-[#888]">
                      Isi wilayah otomatis lewat GPS atau pilih manual
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={selectedProvince.id}
                      onChange={handleProvinceChange}
                      className={`${inputBase} bg-white`}
                    >
                      <option value="">-- Pilih Provinsi --</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.id}>
                          {toTitleCase(p.name)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedRegency.id}
                      onChange={handleRegencyChange}
                      disabled={!selectedProvince.id}
                      className={`${inputBase} bg-white disabled:bg-[#fafafa] disabled:text-[#999]`}
                    >
                      <option value="">-- Pilih Kabupaten / Kota --</option>
                      {regencies.map((r) => (
                        <option key={r.id} value={r.id}>
                          {toTitleCase(r.name)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedDistrict.id}
                      onChange={handleDistrictChange}
                      disabled={!selectedRegency.id}
                      className={`${inputBase} bg-white disabled:bg-[#fafafa] disabled:text-[#999]`}
                    >
                      <option value="">-- Pilih Kecamatan --</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {toTitleCase(d.name)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedVillage.id}
                      onChange={handleVillageChange}
                      disabled={!selectedDistrict.id}
                      className={`${inputBase} bg-white disabled:bg-[#fafafa] disabled:text-[#999]`}
                    >
                      <option value="">-- Pilih Kelurahan / Desa --</option>
                      {villages.map((v) => (
                        <option key={v.id} value={v.id}>
                          {toTitleCase(v.name)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Detail Jalan / Patokan Kebun (tidak mereset pin GPS) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                <label className={rowLabel}>Detail Jalan / Patokan</label>
                <div className="md:col-span-9">
                  <input
                    type="text"
                    value={streetDetail}
                    onChange={(e) => {
                      setStreetDetail(e.target.value);
                    }}
                    placeholder="Contoh: Jl. Jamin Ginting Km. 12, Samping Gerbang Perumahan..."
                    className={inputBase}
                  />
                </div>
              </div>

              {/* Alamat Lengkap Kebun + Peta Lokasi */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start">
                <label className={`${rowLabel} md:pt-2`}>
                  <span className="text-red-500 mr-1">*</span>Alamat Lengkap
                  Kebun
                </label>
                <div className="md:col-span-9 space-y-2.5">
                  <textarea
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                    }}
                    placeholder="Alamat lengkap kebun / nursery akan terisi otomatis dari pilihan wilayah di atas..."
                    rows="3"
                    className={inputBase}
                    required
                  ></textarea>

                  {mapQuery && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#777]">
                        {coords
                          ? `Pin GPS terkunci: ${coords.lat}, ${coords.lng}`
                          : "Titik peta berdasarkan wilayah alamat"}
                      </span>
                      <div className="flex items-center gap-3">
                        {coords && (
                          <button
                            type="button"
                            onClick={() => setCoords(null)}
                            className="text-[11px] text-[#777] hover:text-red-600 underline"
                          >
                            Reset Pin GPS
                          </button>
                        )}
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12px] text-[#2e7d4f] hover:underline"
                        >
                          Buka di Google Maps
                        </a>
                      </div>
                    </div>
                  )}

                  {mapQuery && (
                    <div className="border border-[#d0d0d0] rounded-[3px] overflow-hidden bg-[#fafafa]">
                      <iframe
                        title="Peta Lokasi Kebun"
                        src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                        className="w-full h-52 border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      ></iframe>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bukti Kebun / Nursery */}
            <div className={`${card} p-4 md:p-7 space-y-5 md:space-y-6`}>
              <div className={cardHead}>
                <h2 className="text-[15px] font-semibold">
                  Bukti Kebun / Nursery
                </h2>
                <p className="text-[12px] text-[#777] mt-0.5">
                  Data ini dilihat oleh Admin KebunKita untuk memastikan keaslian
                  kebun atau nursery lokal
                </p>
              </div>

              {/* Kebun */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-start">
                <label className={`${rowLabel} md:pt-2`}>
                  <span className="text-red-500 mr-1">*</span>Foto Kebun /
                  Nursery
                </label>
                <div className="md:col-span-9 flex flex-col sm:flex-row sm:items-center gap-3 md:gap-4">
                  <label
                    htmlFor="farmInput"
                    className={`${dropZone} w-full sm:w-48 h-36 sm:h-32 rounded-[3px] shrink-0 relative group`}
                  >
                    {farmPreview ? (
                      <>
                        <img
                          src={farmPreview}
                          alt="Kebun Preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-white text-[12px] border border-white/70 px-2.5 py-1 rounded-[2px]">
                            Ganti foto kebun
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-2">
                        <span className="text-[13px] text-[#555] block">
                          Unggah foto kebun
                        </span>
                        <span className="text-[11px] text-[#999]">
                          Klik untuk memilih file
                        </span>
                      </div>
                    )}
                  </label>
                  <input
                    id="farmInput"
                    type="file"
                    accept="image/*"
                    onChange={handleFarmChange}
                    className="hidden"
                  />
                  <div className="text-[12px] text-[#777] space-y-1 max-w-xs">
                    <p className="text-[#444]">
                      Ketentuan foto kebun / nursery
                    </p>
                    <p>
                      Tampilkan area kebun, green house, atau koleksi bunga,
                      tanaman hias & bibit buah yang dikelola.
                    </p>
                    <p>Format JPG, PNG, atau WEBP maksimal 2MB.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Kirim */}
            <div
              className={`${card} px-4 md:px-5 py-3.5 md:py-4 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 md:gap-3`}
            >
              <Link
                to="/"
                className="px-5 py-2.5 bg-white border border-[#d0d0d0] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] md:text-[14px] rounded-[3px] text-center transition-colors"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className={btnPrimary}
              >
                {isSubmitting ? "Mengirim..." : "Ajukan Toko"}
              </button>
            </div>
          </form>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 pb-20 md:pb-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      <MobileBottomNav />
    </div>
  );
}
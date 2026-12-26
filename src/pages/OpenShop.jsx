import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ImagePlus,
  Navigation,
  MapPin,
  ExternalLink,
  RotateCcw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Store,
} from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const API_BASE = "https://lapaktani-backend.wasmer.app/api";
const STORAGE_BASE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

const PROVINCE_ALIASES = {
  "north sumatra": "sumatera utara",
  "west sumatra": "sumatera barat",
  "south sumatra": "sumatera selatan",
  "west java": "jawa barat",
  "central java": "jawa tengah",
  "east java": "jawa timur",
  "special region of yogyakarta": "di yogyakarta",
  yogyakarta: "di yogyakarta",
  "special capital region of jakarta": "dki jakarta",
  jakarta: "dki jakarta",
  "west kalimantan": "kalimantan barat",
  "central kalimantan": "kalimantan tengah",
  "south kalimantan": "kalimantan selatan",
  "east kalimantan": "kalimantan timur",
  "north kalimantan": "kalimantan utara",
  "north sulawesi": "sulawesi utara",
  "central sulawesi": "sulawesi tengah",
  "south sulawesi": "sulawesi selatan",
  "southeast sulawesi": "sulawesi tenggara",
  "west sulawesi": "sulawesi barat",
  "west nusa tenggara": "nusa tenggara barat",
  "east nusa tenggara": "nusa tenggara timur",
  "west papua": "papua barat",
};

const getImageUrl = (path) => {
  if (!path) return null;
  const clean = path.replace(/\\/g, "/");
  if (clean.startsWith("http")) return clean;
  return `${STORAGE_BASE_URL}/${clean}`;
};

export default function OpenShop() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  const [shop, setShop] = useState(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const [shopName, setShopName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState(currentUser?.address || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");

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

  const [coords, setCoords] = useState(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [farmImage, setFarmImage] = useState(null);
  const [farmPreview, setFarmPreview] = useState(null);

  const logoBlobRef = useRef(null);
  const farmBlobRef = useRef(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (logoBlobRef.current) URL.revokeObjectURL(logoBlobRef.current);
      if (farmBlobRef.current) URL.revokeObjectURL(farmBlobRef.current);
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
    }, 3500);
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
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

  const normalizeRegion = (str = "") => {
    const cleaned = String(str)
      .toLowerCase()
      .replace(
        /^(provinsi|province|daerah istimewa|daerah khusus ibukota|dki|di|kabupaten|kab\.|kota|city|kecamatan|kec\.|kelurahan|kel\.|desa)\s+/gi,
        ""
      )
      .replace(/\s+(city|regency|province)$/gi, "")
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return PROVINCE_ALIASES[cleaned] || cleaned;
  };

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
    const stateCandidates = [
      normState,
      ...extraCandidates.map(normalizeRegion),
    ].filter(Boolean);

    const matchedProv =
      provList.find((p) => normalizeRegion(p.name) === normState) ||
      provList.find((p) => {
        const np = normalizeRegion(p.name);
        return stateCandidates.some(
          (c) => c === np || c.includes(np) || np.includes(c)
        );
      });

    if (!matchedProv) return false;

    const provId = String(matchedProv.id);
    setSelectedProvince({ id: provId, name: matchedProv.name });
    setSelectedRegency({ id: "", name: "" });
    setSelectedDistrict({ id: "", name: "" });
    setSelectedVillage({ id: "", name: "" });
    setRegencies([]);
    setDistricts([]);
    setVillages([]);

    const rRes = await fetch(
      `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${provId}.json`
    );
    const rData = await rRes.json();
    if (!Array.isArray(rData)) return true;
    setRegencies(rData);

    const normCity = normalizeRegion(cityText);
    const cityCandidates = [
      normCity,
      ...extraCandidates.map(normalizeRegion),
    ].filter(Boolean);
    const isKota = /^kota\b|\bcity$/i.test((cityText || "").trim());

    const matchedReg =
      rData.find((r) => {
        const nr = normalizeRegion(r.name);
        const regIsKota = r.name.toLowerCase().startsWith("kota ");
        return nr === normCity && regIsKota === isKota;
      }) ||
      rData.find((r) => {
        const nr = normalizeRegion(r.name);
        return cityCandidates.some(
          (c) => nr === c || nr.includes(c) || c.includes(nr)
        );
      });

    if (!matchedReg) return true;
    const regId = String(matchedReg.id);
    setSelectedRegency({ id: regId, name: matchedReg.name });

    const dRes = await fetch(
      `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${regId}.json`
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
    const distId = String(matchedDist.id);
    setSelectedDistrict({ id: distId, name: matchedDist.name });

    const vRes = await fetch(
      `https://www.emsifa.com/api-wilayah-indonesia/api/villages/${distId}.json`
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
      setSelectedVillage({
        id: String(matchedVill.id),
        name: matchedVill.name,
      });
    }

    return true;
  };

  useEffect(() => {
    fetch("https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setProvinces(data);
      })
      .catch((err) => console.error("Gagal memuat daftar provinsi:", err));
  }, []);

  const fetchMyShop = async () => {
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const [shopRes, userRes] = await Promise.all([
        fetch(`${API_BASE}/my-shop`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        fetch(`${API_BASE}/user`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }).catch(() => null),
      ]);

      let latestUser = currentUser;
      if (userRes && userRes.ok) {
        const userData = await userRes.json().catch(() => null);
        if (userData) {
          latestUser = userData.data || userData;
          localStorage.setItem("user", JSON.stringify(latestUser));
          setCurrentUser(latestUser);
        }
      }

      const result = await shopRes.json().catch(() => ({}));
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

  const handleProvinceChange = async (e) => {
    const id = String(e.target.value);
    const found = provinces.find((p) => String(p.id) === id);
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
    const id = String(e.target.value);
    const found = regencies.find((r) => String(r.id) === id);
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
    const id = String(e.target.value);
    const found = districts.find((d) => String(d.id) === id);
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
    const id = String(e.target.value);
    const found = villages.find((v) => String(v.id) === id);
    setSelectedVillage({ id, name: found?.name || "" });
    setCoords(null);
  };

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
              "Lokasi GPS kebun berhasil dideteksi dan kolom wilayah terisi otomatis.",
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
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Ukuran file logo maksimal 2MB.", "error");
      e.target.value = "";
      return;
    }
    if (logoBlobRef.current) URL.revokeObjectURL(logoBlobRef.current);
    const url = URL.createObjectURL(file);
    logoBlobRef.current = url;
    setLogo(file);
    setLogoPreview(url);
  };

  const handleFarmChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Ukuran foto kebun maksimal 2MB.", "error");
      e.target.value = "";
      return;
    }
    if (farmBlobRef.current) URL.revokeObjectURL(farmBlobRef.current);
    const url = URL.createObjectURL(file);
    farmBlobRef.current = url;
    setFarmImage(file);
    setFarmPreview(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!shopName.trim() || !address.trim() || !phone.trim()) {
      showToast(
        "Nama toko/nursery, alamat kebun, dan nomor WhatsApp wajib diisi.",
        "error"
      );
      return;
    }

    if (!farmImage && !farmPreview) {
      showToast(
        "Foto kebun / nursery wajib diunggah sebagai bukti penjual.",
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
      const res = await fetch(`${API_BASE}/shops/register`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: formData,
      });
      const result = await res.json().catch(() => ({}));

      if (res.ok && result.success) {
        showToast(
          result.message || "Pendaftaran toko berhasil dikirim.",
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
    } catch {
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

  const topLink = "hover:opacity-80 transition-opacity whitespace-nowrap";
  const card = "bg-white rounded-[4px] border border-[#e8e8e8]";
  const cardHead = "border-b border-[#efefef] pb-3";
  const rowLabel =
    "md:col-span-3 text-[13px] md:text-[13.5px] font-medium text-[#444] md:text-right";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d4d4d4] focus:border-[#2e7d4f] rounded-[4px] text-[13px] md:text-[13.5px] text-[#222] focus:outline-none";
  const dropZone =
    "border border-dashed border-[#c8c8c8] hover:border-[#2e7d4f] bg-[#fafafa] hover:bg-[#f4faf6] flex flex-col items-center justify-center cursor-pointer overflow-hidden text-[#757575] hover:text-[#2e7d4f] transition-colors";
  const btnPrimary =
    "px-6 h-10 bg-[#2e7d4f] hover:bg-[#24663f] disabled:bg-[#cfcfcf] disabled:cursor-not-allowed text-white text-[13px] md:text-[13.5px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap";
  const btnOutline =
    "px-5 h-10 bg-white border border-[#d4d4d4] hover:border-[#2e7d4f] text-[#444] hover:text-[#2e7d4f] text-[13px] md:text-[13.5px] font-medium rounded-[4px] inline-flex items-center justify-center transition-colors whitespace-nowrap";
  const stepDot = (cls) =>
    `w-7 h-7 md:w-8 md:h-8 rounded-full text-[12px] font-semibold flex items-center justify-center mb-1.5 tabular-nums ${cls}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222]">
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

      <header className="sticky top-0 z-40 bg-[#2e7d4f] text-white">
        <div className="hidden md:block border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
            <div className="flex items-center gap-4">
              <Link to="/" className={topLink}>
                Beranda KebunKita
              </Link>
              <span className="text-white/65">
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
                      : "A"}
                  </span>
                  <span className="max-w-[150px] truncate">
                    {currentUser?.name || "Akun"}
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

                    {currentUser?.role === "petani" && (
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
            <Link
              to="/"
              className="md:hidden w-8 h-8 rounded-[4px] hover:bg-white/10 flex items-center justify-center shrink-0"
              title="Kembali"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <Link
              to="/"
              className="hidden md:inline-block text-[26px] font-bold tracking-tight leading-none text-white shrink-0"
            >
              KebunKita
            </Link>
            <span className="hidden md:inline-block h-5 w-px bg-white/30" />
            <span className="text-[15px] md:text-[16px] text-white md:text-white/90 truncate">
              Pendaftaran Toko & Nursery
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>

            <Link
              to="/"
              className="hidden md:inline-block text-[12.5px] font-medium border border-white/45 hover:bg-white/10 px-3.5 py-1.5 rounded-[4px] transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[900px] mx-auto px-2.5 md:px-4 pt-3.5 md:pt-5">
        <div className={`${card} p-4 md:p-5 mb-3`}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col items-center">
              <div
                className={stepDot(
                  !shop || shop.status === "rejected"
                    ? "bg-[#2e7d4f] text-white"
                    : "bg-[#eef6f1] text-[#2e7d4f] border border-[#cde3d5]"
                )}
              >
                1
              </div>
              <span className="text-[12px] md:text-[13px] font-semibold text-[#1f1f1f]">
                Isi Profil Toko
              </span>
              <span className="text-[11px] text-[#888] hidden sm:block mt-0.5">
                Nama nursery, alamat & foto kebun
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div
                className={stepDot(
                  shop?.status === "pending"
                    ? "bg-amber-500 text-white"
                    : shop?.status === "approved"
                    ? "bg-[#eef6f1] text-[#2e7d4f] border border-[#cde3d5]"
                    : "bg-[#efefef] text-[#999]"
                )}
              >
                2
              </div>
              <span className="text-[12px] md:text-[13px] font-semibold text-[#1f1f1f]">
                Verifikasi Admin
              </span>
              <span className="text-[11px] text-[#888] hidden sm:block mt-0.5">
                Peninjauan data penjual
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div
                className={stepDot(
                  shop?.status === "approved"
                    ? "bg-[#2e7d4f] text-white"
                    : "bg-[#efefef] text-[#999]"
                )}
              >
                3
              </div>
              <span className="text-[12px] md:text-[13px] font-semibold text-[#1f1f1f]">
                Mulai Jualan
              </span>
              <span className="text-[11px] text-[#888] hidden sm:block mt-0.5">
                Akses Seller Centre
              </span>
            </div>
          </div>
        </div>

        {loadingShop ? (
          <div className={`${card} p-6 md:p-8 space-y-4 animate-pulse`}>
            <div className="h-6 bg-[#eaeaea] rounded w-1/3" />
            <div className="h-24 bg-[#eaeaea] rounded-[4px] w-full" />
            <div className="h-24 bg-[#eaeaea] rounded-[4px] w-full" />
          </div>
        ) : shop?.status === "pending" ? (
          <div
            className={`${card} border-t-[3px] border-t-amber-500 p-6 md:p-10 text-center`}
          >
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-600" strokeWidth={1.7} />
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-[3px] text-[12px] font-medium mb-3">
              Menunggu persetujuan Admin
            </span>
            <h1 className="text-[18px] md:text-[21px] font-semibold text-[#1f1f1f] mb-2">
              Pendaftaran toko "{shop.shop_name}" sedang ditinjau
            </h1>
            <p className="text-[13px] md:text-[13.5px] text-[#757575] max-w-lg mx-auto leading-relaxed mb-6">
              Terima kasih telah mendaftar sebagai mitra penjual KebunKita. Tim
              Admin kami sedang memverifikasi profil usaha dan foto
              kebun/nursery milikmu. Kamu bisa mulai mengunggah koleksi bunga,
              tanaman hias, dan bibit buah segera setelah disetujui.
            </p>

            <div className="max-w-md mx-auto bg-[#fafafa] border border-[#e8e8e8] rounded-[4px] p-4 text-left text-[13px] space-y-2.5 mb-6">
              <div className="flex justify-between gap-4">
                <span className="text-[#757575]">Nama Toko / Nursery</span>
                <span className="font-medium text-[#1f1f1f] text-right">
                  {shop.shop_name}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#757575]">No. WhatsApp</span>
                <span className="text-[#2e7d4f] font-medium tabular-nums">
                  {shop.phone}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#757575] shrink-0">Alamat Kebun</span>
                <span className="text-[#444] text-right">{shop.address}</span>
              </div>
            </div>

            <Link to="/" className={btnPrimary}>
              Kembali ke Beranda
            </Link>
          </div>
        ) : shop?.status === "approved" ? (
          <div
            className={`${card} border-t-[3px] border-t-[#2e7d4f] p-6 md:p-10 text-center`}
          >
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#eef6f1] border border-[#cde3d5] flex items-center justify-center">
              <CheckCircle2
                className="w-6 h-6 text-[#2e7d4f]"
                strokeWidth={1.7}
              />
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#eef6f1] text-[#2e7d4f] border border-[#cde3d5] rounded-[3px] text-[12px] font-medium mb-3">
              Toko aktif & terverifikasi
            </span>
            <h1 className="text-[18px] md:text-[21px] font-semibold text-[#1f1f1f] mb-2">
              Selamat! Toko "{shop.shop_name}" sudah siap jualan
            </h1>
            <p className="text-[13px] md:text-[13.5px] text-[#757575] max-w-lg mx-auto leading-relaxed mb-6">
              Akunmu telah diverifikasi sebagai penjual di KebunKita. Masuk ke
              Seller Centre untuk mulai menambahkan koleksi bunga, tanaman hias,
              dan bibit buah ke etalase tokomu.
            </p>

            <Link to="/manage-products" className={btnPrimary}>
              <Store className="w-4 h-4" />
              <span>Masuk ke Seller Centre</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {shop?.status === "rejected" && (
              <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-600 p-4 rounded-[4px] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold text-[13.5px] text-red-800 mb-0.5">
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
              </div>
            )}

            <div className={`${card} p-4 md:p-7 space-y-4 md:space-y-5`}>
              <div className={cardHead}>
                <h2 className="text-[15px] font-semibold text-[#1f1f1f]">
                  Informasi Profil Toko
                </h2>
                <p className="text-[12px] text-[#757575] mt-0.5">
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
                      <div className="flex flex-col items-center gap-0.5">
                        <ImagePlus className="w-4 h-4" strokeWidth={1.7} />
                        <span className="text-[10.5px] font-medium">Logo</span>
                      </div>
                    )}
                  </label>
                  <input
                    id="logoInput"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <div className="text-[12px] text-[#757575] space-y-0.5">
                    <p className="text-[#444] font-medium">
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
                  />
                </div>
              </div>
            </div>

            <div className={`${card} p-4 md:p-7 space-y-4 md:space-y-5`}>
              <div className={cardHead}>
                <h2 className="text-[15px] font-semibold text-[#1f1f1f]">
                  Alamat Kebun & Kontak Toko
                </h2>
                <p className="text-[12px] text-[#757575] mt-0.5">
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
                    className={`${inputBase} tabular-nums`}
                    required
                  />
                </div>
              </div>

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
                      className="px-3.5 h-8 bg-[#eef6f1] hover:bg-[#e1efe6] border border-[#cde3d5] text-[#2e7d4f] text-[12px] font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                    >
                      {locatingGps ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Navigation className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {locatingGps
                          ? "Mendeteksi titik lokasi kebun..."
                          : "Gunakan Lokasi GPS Kebun Saat Ini"}
                      </span>
                    </button>
                    <span className="text-[11.5px] text-[#757575]">
                      Isi wilayah otomatis lewat GPS atau pilih manual
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={String(selectedProvince.id || "")}
                      onChange={handleProvinceChange}
                      className={`${inputBase} bg-white`}
                    >
                      <option value="">-- Pilih Provinsi --</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {toTitleCase(p.name)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={String(selectedRegency.id || "")}
                      onChange={handleRegencyChange}
                      disabled={!selectedProvince.id}
                      className={`${inputBase} bg-white disabled:bg-[#fafafa] disabled:text-[#999]`}
                    >
                      <option value="">-- Pilih Kabupaten / Kota --</option>
                      {regencies.map((r) => (
                        <option key={r.id} value={String(r.id)}>
                          {toTitleCase(r.name)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={String(selectedDistrict.id || "")}
                      onChange={handleDistrictChange}
                      disabled={!selectedRegency.id}
                      className={`${inputBase} bg-white disabled:bg-[#fafafa] disabled:text-[#999]`}
                    >
                      <option value="">-- Pilih Kecamatan --</option>
                      {districts.map((d) => (
                        <option key={d.id} value={String(d.id)}>
                          {toTitleCase(d.name)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={String(selectedVillage.id || "")}
                      onChange={handleVillageChange}
                      disabled={!selectedDistrict.id}
                      className={`${inputBase} bg-white disabled:bg-[#fafafa] disabled:text-[#999]`}
                    >
                      <option value="">-- Pilih Kelurahan / Desa --</option>
                      {villages.map((v) => (
                        <option key={v.id} value={String(v.id)}>
                          {toTitleCase(v.name)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                <label className={rowLabel}>Detail Jalan / Patokan</label>
                <div className="md:col-span-9">
                  <input
                    type="text"
                    value={streetDetail}
                    onChange={(e) => setStreetDetail(e.target.value)}
                    placeholder="Contoh: Jl. Jamin Ginting Km. 12, Samping Gerbang Perumahan..."
                    className={inputBase}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start">
                <label className={`${rowLabel} md:pt-2`}>
                  <span className="text-red-500 mr-1">*</span>Alamat Lengkap
                  Kebun
                </label>
                <div className="md:col-span-9 space-y-2.5">
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Alamat lengkap kebun / nursery akan terisi otomatis dari pilihan wilayah di atas..."
                    rows="3"
                    className={inputBase}
                    required
                  />

                  {mapQuery && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#757575] tabular-nums">
                        <MapPin className="w-3.5 h-3.5 text-[#2e7d4f] shrink-0" />
                        <span>
                          {coords
                            ? `Pin GPS terkunci: ${coords.lat}, ${coords.lng}`
                            : "Titik peta berdasarkan wilayah alamat"}
                        </span>
                      </span>
                      <div className="flex items-center gap-3">
                        {coords && (
                          <button
                            type="button"
                            onClick={() => setCoords(null)}
                            className="inline-flex items-center gap-1 text-[11.5px] text-[#757575] hover:text-red-600 transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset Pin GPS</span>
                          </button>
                        )}
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2e7d4f] hover:underline"
                        >
                          <span>Buka di Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  )}

                  {mapQuery && (
                    <div className="border border-[#d4d4d4] rounded-[4px] overflow-hidden bg-[#fafafa]">
                      <iframe
                        title="Peta Lokasi Kebun"
                        src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                        className="w-full h-52 border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className={`${card} p-4 md:p-7 space-y-5 md:space-y-6`}>
              <div className={cardHead}>
                <h2 className="text-[15px] font-semibold text-[#1f1f1f]">
                  Bukti Kebun / Nursery
                </h2>
                <p className="text-[12px] text-[#757575] mt-0.5">
                  Data ini dilihat oleh Admin KebunKita untuk memastikan keaslian
                  kebun atau nursery lokal
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-start">
                <label className={`${rowLabel} md:pt-2`}>
                  <span className="text-red-500 mr-1">*</span>Foto Kebun /
                  Nursery
                </label>
                <div className="md:col-span-9 flex flex-col sm:flex-row sm:items-center gap-3 md:gap-4">
                  <label
                    htmlFor="farmInput"
                    className={`${dropZone} w-full sm:w-48 h-36 sm:h-32 rounded-[4px] shrink-0 relative group`}
                  >
                    {farmPreview ? (
                      <>
                        <img
                          src={farmPreview}
                          alt="Kebun Preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-white text-[12px] font-medium border border-white/70 px-2.5 py-1 rounded-[3px]">
                            Ganti foto kebun
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-2 flex flex-col items-center gap-1">
                        <ImagePlus className="w-5 h-5" strokeWidth={1.6} />
                        <span className="text-[12.5px] font-medium text-[#444]">
                          Unggah foto kebun
                        </span>
                        <span className="text-[11px] text-[#888]">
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
                  <div className="text-[12px] text-[#757575] space-y-1 max-w-xs leading-relaxed">
                    <p className="text-[#444] font-medium">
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

            <div
              className={`${card} px-4 md:px-5 py-3.5 md:py-4 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 md:gap-3`}
            >
              <Link to="/" className={btnOutline}>
                Batal
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className={btnPrimary}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  "Ajukan Toko"
                )}
              </button>
            </div>
          </form>
        )}
      </main>

      <footer className="bg-white border-t border-[#e5e5e5] mt-8 py-4 pb-20 md:pb-4 px-4 text-center text-[12px] text-[#888]">
        © {new Date().getFullYear()} KebunKita. Bunga, tanaman hias, dan bibit
        buah langsung dari kebun penjualnya.
      </footer>

      <MobileBottomNav />
    </div>
  );
}
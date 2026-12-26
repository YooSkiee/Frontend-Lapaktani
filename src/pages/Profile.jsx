import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";
import MobileBottomNav from "../components/MobileBottomNav";

const STORAGE_BASE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

export default function Profile() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = localStorage.getItem("token");
  const savedUser = JSON.parse(localStorage.getItem("user"));

  const rawRedirect =
    searchParams.get("redirect") ||
    localStorage.getItem("postProfileRedirect") ||
    "";
  const redirectAfterSave = rawRedirect.startsWith("/") ? rawRedirect : "";

  const [name, setName] = useState(savedUser?.name || "");
  const [email, setEmail] = useState(savedUser?.email || "");
  const [phone, setPhone] = useState(savedUser?.phone || "");
  const [address, setAddress] = useState(savedUser?.address || "");
  const [role, setRole] = useState(savedUser?.role || "pembeli");

  // State Pemilih Wilayah Indonesia (Provinsi -> Kab/Kota -> Kecamatan -> Kelurahan)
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

  // State GPS & Google Map
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const hasHydratedInitialAddress = useRef(false);

  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(
    savedUser?.avatar ? `${STORAGE_BASE_URL}/${savedUser.avatar}` : null
  );

  // State Khusus Penjual (Deskripsi Toko & 1 Foto Latar Belakang Kebun)
  const [shopData, setShopData] = useState(null);
  const [shopStatus, setShopStatus] = useState(null);
  const [shopDescription, setShopDescription] = useState("");
  const [existingFarmImage, setExistingFarmImage] = useState(""); // path relatif di storage
  const [newFarmFile, setNewFarmFile] = useState(null); // File object baru
  const [newFarmPreview, setNewFarmPreview] = useState(""); // blob URL

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const toastTimer = useRef(null);

  const showToast = (message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3200);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("postProfileRedirect");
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

  const hydrateDropdownFromSavedAddress = async (savedAddr, provList) => {
    if (!savedAddr || savedAddr === "-" || hasHydratedInitialAddress.current)
      return;
    hasHydratedInitialAddress.current = true;

    const parts = savedAddr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length < 2) return;

    const stateText = parts[parts.length - 1] || "";
    const cityText = parts[parts.length - 2] || "";
    const districtPart =
      parts.find((p) => /^kec\.?\s/i.test(p)) ||
      (parts.length >= 3 ? parts[parts.length - 3] : "");
    const villagePart =
      parts.find((p) => /^(kel|desa)\.?\s/i.test(p)) ||
      (parts.length >= 4 ? parts[parts.length - 4] : "");

    const regionIndex = parts.findIndex(
      (p) =>
        /^(kel|desa|kec|kab|kota)\.?\s/i.test(p) ||
        normalizeRegion(p) === normalizeRegion(cityText) ||
        normalizeRegion(p) === normalizeRegion(stateText)
    );
    if (regionIndex > 0) {
      setStreetDetail(parts.slice(0, regionIndex).join(", "));
    }

    try {
      await syncRegionDropdowns(
        {
          stateText,
          cityText,
          districtText: districtPart,
          villageText: villagePart,
          extraCandidates: parts,
        },
        provList
      );
    } catch (err) {
      console.error("Gagal sinkronisasi wilayah awal:", err);
    }
  };

  useEffect(() => {
    fetch("https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setProvinces(data);
          const candidateAddr =
            (address && address !== "-" ? address : "") ||
            (savedUser?.address && savedUser.address !== "-"
              ? savedUser.address
              : "");
          if (candidateAddr) {
            hydrateDropdownFromSavedAddress(candidateAddr, data);
          }
        }
      })
      .catch((err) => console.error("Gagal memuat daftar provinsi:", err));
  }, []);

  const extractSingleFarmImage = (shop) => {
    if (!shop) return "";
    if (Array.isArray(shop.farm_images) && shop.farm_images.length > 0) {
      return shop.farm_images[0];
    }
    if (typeof shop.farm_images === "string" && shop.farm_images.trim()) {
      try {
        const parsed = JSON.parse(shop.farm_images);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
      } catch (_) {}
    }
    return shop.farm_image || "";
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchProfileData = async () => {
      try {
        const [userRes, shopRes] = await Promise.all([
          fetch("https://lapaktani-backend.wasmer.app/api/user", {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }),
          fetch("https://lapaktani-backend.wasmer.app/api/my-shop", {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }).catch(() => null),
        ]);

        let fetchedUser = null;
        if (userRes.ok) {
          const userData = await userRes.json();
          fetchedUser = userData.data || userData;
          setName(fetchedUser.name || "");
          setEmail(fetchedUser.email || "");
          setPhone(
            fetchedUser.phone && fetchedUser.phone !== "-"
              ? fetchedUser.phone
              : ""
          );
          setAddress(
            fetchedUser.address && fetchedUser.address !== "-"
              ? fetchedUser.address
              : ""
          );
          setRole(fetchedUser.role || "pembeli");
          if (fetchedUser.avatar) {
            setAvatarPreview(`${STORAGE_BASE_URL}/${fetchedUser.avatar}`);
          }
          localStorage.setItem("user", JSON.stringify(fetchedUser));

          if (
            fetchedUser.address &&
            fetchedUser.address !== "-" &&
            provinces.length > 0
          ) {
            hydrateDropdownFromSavedAddress(fetchedUser.address, provinces);
          }
        }

        if (shopRes && shopRes.ok) {
          const shopResult = await shopRes.json();
          if (shopResult.success && shopResult.data) {
            const s = shopResult.data;
            setShopData(s);
            setShopStatus(s.status);
            setShopDescription(s.description || "");
            setExistingFarmImage(extractSingleFarmImage(s));

            // Sinkronkan data dari form Tahap 1 (/open-shop) ke form Profil
            if (s.shop_name) {
              setName(s.shop_name);
            }
            if (
              (!fetchedUser?.phone || fetchedUser.phone === "-") &&
              s.phone &&
              s.phone !== "-"
            ) {
              setPhone(s.phone);
            }
            if (
              (!fetchedUser?.address || fetchedUser.address === "-") &&
              s.address &&
              s.address !== "-"
            ) {
              setAddress(s.address);
              if (provinces.length > 0) {
                hydrateDropdownFromSavedAddress(s.address, provinces);
              }
            }
            if (s.logo && !fetchedUser?.avatar) {
              setAvatarPreview(`${STORAGE_BASE_URL}/${s.logo}`);
            }
          }
        }
      } catch (err) {
        console.error("Gagal memuat profil:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [token, navigate]);

  const handleUseGpsLocation = () => {
    if (!navigator.geolocation) {
      showToast("Browser kamu tidak mendukung fitur GPS.", "error");
      return;
    }

    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setGpsCoords({ lat: latitude, lng: longitude });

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
              "Lokasi GPS berhasil dideteksi dan kolom wilayah terisi otomatis!",
              "success"
            );
          } else if (geoData?.display_name) {
            setAddress(geoData.display_name);
            showToast("Koordinat GPS & alamat berhasil diambil.", "success");
          } else {
            showToast(
              "Koordinat ditemukan, silakan pilih wilayah secara manual.",
              "error"
            );
          }
        } catch (err) {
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

  const handleProvinceChange = async (e) => {
    const id = e.target.value;
    const found = provinces.find((p) => String(p.id) === String(id));
    setGpsCoords(null);
    setSelectedProvince({ id, name: found?.name || "" });
    setSelectedRegency({ id: "", name: "" });
    setSelectedDistrict({ id: "", name: "" });
    setSelectedVillage({ id: "", name: "" });
    setRegencies([]);
    setDistricts([]);
    setVillages([]);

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
    setGpsCoords(null);
    setSelectedRegency({ id, name: found?.name || "" });
    setSelectedDistrict({ id: "", name: "" });
    setSelectedVillage({ id: "", name: "" });
    setDistricts([]);
    setVillages([]);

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
    setGpsCoords(null);
    setSelectedDistrict({ id, name: found?.name || "" });
    setSelectedVillage({ id: "", name: "" });
    setVillages([]);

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
    setGpsCoords(null);
    setSelectedVillage({ id, name: found?.name || "" });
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

  const mapConfig = (() => {
    if (gpsCoords) {
      return {
        queryLabel: `${gpsCoords.lat.toFixed(6)}, ${gpsCoords.lng.toFixed(6)}`,
        embedUrl: `https://maps.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}&t=&z=17&ie=UTF8&iwloc=&output=embed`,
        externalUrl: `https://www.google.com/maps/search/?api=1&query=${gpsCoords.lat},${gpsCoords.lng}`,
      };
    }

    const mapParts = [
      streetDetail.trim(),
      selectedVillage.name ? toTitleCase(selectedVillage.name) : "",
      selectedDistrict.name
        ? `Kecamatan ${toTitleCase(selectedDistrict.name)}`
        : "",
      selectedRegency.name ? toTitleCase(selectedRegency.name) : "",
      selectedProvince.name
        ? `Provinsi ${toTitleCase(selectedProvince.name)}`
        : "",
    ].filter(Boolean);

    let zoom = 5;
    if (streetDetail.trim()) zoom = 16;
    else if (selectedVillage.name) zoom = 14;
    else if (selectedDistrict.name) zoom = 13;
    else if (selectedRegency.name) zoom = 11;
    else if (selectedProvince.name) zoom = 8;
    else if (address.trim()) zoom = 14;

    const searchQuery =
      mapParts.length > 0
        ? `${mapParts.join(", ")}, Indonesia`
        : address.trim() || "Indonesia";

    return {
      queryLabel: searchQuery,
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(
        searchQuery
      )}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`,
      externalUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        searchQuery
      )}`,
    };
  })();

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast("Ukuran foto profil maksimal 2MB!", "error");
      return;
    }

    setAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleFarmImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast(`File "${file.name}" melebihi ukuran maksimal 2MB!`, "error");
      return;
    }

    if (newFarmPreview) {
      URL.revokeObjectURL(newFarmPreview);
    }

    setNewFarmFile(file);
    setNewFarmPreview(URL.createObjectURL(file));
    setExistingFarmImage("");
  };

  const handleRemoveFarmImage = () => {
    if (newFarmPreview) {
      URL.revokeObjectURL(newFarmPreview);
    }
    setNewFarmFile(null);
    setNewFarmPreview("");
    setExistingFarmImage("");
  };

  const activeFarmPreviewUrl = newFarmPreview
    ? newFarmPreview
    : existingFarmImage
    ? `${STORAGE_BASE_URL}/${existingFarmImage}`
    : "";

  // Toko aktif hanya jika sudah diverifikasi / disetujui Admin
  const isApprovedSeller = shopStatus === "approved";

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Nama lengkap wajib diisi!", "error");
      return;
    }
    if (!phone.trim()) {
      showToast("Nomor HP / WhatsApp wajib diisi!", "error");
      return;
    }
    if (!address.trim()) {
      showToast("Pilih wilayah dan isi alamat pengiriman lengkap!", "error");
      return;
    }

    setSaving(true);
    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("name", name.trim());
    formData.append("phone", phone.trim());
    formData.append("address", address.trim());
    if (avatar) {
      formData.append("avatar", avatar);
    }

    try {
      const requests = [
        fetch("https://lapaktani-backend.wasmer.app/api/profile", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: formData,
        }),
      ];

      if (isApprovedSeller) {
        const shopFormData = new FormData();
        shopFormData.append("shop_name", name.trim());
        shopFormData.append("phone", phone.trim());
        shopFormData.append("address", address.trim());
        shopFormData.append("description", shopDescription.trim());
        shopFormData.append(
          "retained_farm_images",
          JSON.stringify(existingFarmImage ? [existingFarmImage] : [])
        );
        if (avatar) {
          shopFormData.append("logo", avatar);
        }
        if (newFarmFile) {
          shopFormData.append("farm_images[]", newFarmFile);
        }

        requests.push(
          fetch("https://lapaktani-backend.wasmer.app/api/my-shop", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
            body: shopFormData,
          })
        );
      }

      const [res, shopRes] = await Promise.all(requests);
      const result = await res.json();
      const shopResult = shopRes ? await shopRes.json() : null;

      if (
        res.ok &&
        result.success &&
        (!shopRes || (shopRes.ok && shopResult?.success))
      ) {
        const updatedUser = result.data || {
          ...savedUser,
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
        };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setAvatar(null);

        if (shopResult?.data) {
          setShopData(shopResult.data);
          setExistingFarmImage(extractSingleFarmImage(shopResult.data));
          if (newFarmPreview) URL.revokeObjectURL(newFarmPreview);
          setNewFarmFile(null);
          setNewFarmPreview("");
        }

        if (redirectAfterSave) {
          localStorage.removeItem("postProfileRedirect");
          showToast(
            "Profil tersimpan! Mengarahkan kembali ke halaman pembelian...",
            "success"
          );
          setTimeout(() => navigate(redirectAfterSave), 900);
        } else {
          showToast(
            isApprovedSeller
              ? "Profil akun, deskripsi toko, dan foto latar kebun berhasil diperbarui!"
              : "Profil dan alamat pengiriman berhasil diperbarui!",
            "success"
          );
        }
      } else {
        const errObj = result.errors || shopResult?.errors;
        const firstErr = errObj ? Object.values(errObj)[0][0] : null;
        showToast(
          firstErr ||
            shopResult?.message ||
            result.message ||
            "Gagal menyimpan perubahan profil.",
          "error"
        );
      }
    } catch (err) {
      showToast("Terjadi kesalahan koneksi ke server.", "error");
    } finally {
      setSaving(false);
    }
  };

  const topLink = "hover:opacity-75 transition-opacity";
  const card = "bg-white rounded-[3px] border border-[#ececec]";
  const rowLabel =
    "md:col-span-3 text-[13px] md:text-[14px] text-[#555] md:text-right";
  const inputBase =
    "w-full px-3.5 py-2.5 border border-[#d0d0d0] focus:border-[#2e7d4f] rounded-[3px] text-[13px] md:text-[14px] text-[#222] focus:outline-none";
  const btnPrimary =
    "px-6 py-2.5 bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#cfcfcf] text-white text-[13px] md:text-[14px] rounded-[3px] transition-colors";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f5] text-[#222] pb-16 md:pb-0">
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
                Beranda
              </Link>
              {role === "admin" && (
                <Link to="/admin" className={topLink}>
                  Admin Centre
                </Link>
              )}
              {isApprovedSeller ? (
                <>
                  <Link to="/manage-products" className={topLink}>
                    Seller Centre
                  </Link>
                  <Link to="/incoming-orders" className={topLink}>
                    Pesanan Masuk
                  </Link>
                </>
              ) : (
                role !== "admin" && (
                  <Link to="/open-shop" className={topLink}>
                    {shopStatus === "pending"
                      ? "Status Verifikasi Toko"
                      : "Buka Toko / Nursery"}
                  </Link>
                )
              )}
            </div>

            <div className="flex items-center gap-5">
              <Link to="/my-orders" className={topLink}>
                Pesanan Saya
              </Link>
              <NotificationBell />
              <Link to="/chat" className={topLink}>
                Chat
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
              to={redirectAfterSave || "/"}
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
            <span className="text-[16px] md:text-[18px] text-white md:text-white/90 truncate">
              Profil Saya
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <NotificationBell />
            </div>
            <Link to="/cart" className="p-1.5" title="Keranjang Belanja">
              <svg
                className="w-7 h-7"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                ></path>
              </svg>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1000px] mx-auto px-3 md:px-4 pt-3 md:pt-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-start">
          {/* SIDEBAR AKUN */}
          <aside className={`lg:col-span-4 ${card} p-4 space-y-4`}>
            <div className="flex items-center gap-3 pb-4 border-b border-[#efefef]">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={name}
                  className="w-12 h-12 rounded-full object-cover border border-[#ececec] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#e6f2ea] text-[#2e7d4f] font-semibold text-[18px] flex items-center justify-center shrink-0">
                  {(name || "U").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-[14px] text-[#222] truncate">
                  {name || "Pengguna"}
                </div>
                <div className="text-[12px] text-[#888] truncate">{email}</div>
              </div>
            </div>

            <div className="space-y-1 text-[13px]">
              <Link
                to="/my-orders"
                className="block px-3 py-2 rounded-[3px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors"
              >
                Riwayat Pesanan Saya
              </Link>
              <Link
                to="/chat"
                className="block px-3 py-2 rounded-[3px] text-[#555] hover:bg-[#f5f5f5] hover:text-[#2e7d4f] transition-colors"
              >
                Pesan & Chat
              </Link>

              {role === "admin" && (
                <Link
                  to="/admin"
                  className="block px-3 py-2 rounded-[3px] bg-[#e6f2ea] text-[#2e7d4f] font-medium transition-colors"
                >
                  Masuk ke Admin Centre
                </Link>
              )}

              {isApprovedSeller ? (
                <Link
                  to="/manage-products"
                  className="block px-3 py-2 rounded-[3px] bg-[#e6f2ea] text-[#2e7d4f] font-medium transition-colors"
                >
                  Masuk ke Seller Centre
                </Link>
              ) : (
                role !== "admin" && (
                  <Link
                    to="/open-shop"
                    className={`block px-3 py-2 rounded-[3px] font-medium transition-colors ${
                      shopStatus === "pending"
                        ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                        : "text-[#2e7d4f] hover:bg-[#e6f2ea]"
                    }`}
                  >
                    {shopStatus === "pending"
                      ? "Status Pengajuan Toko (Menunggu Admin)"
                      : role === "petani"
                      ? "Lengkapi & Ajukan Profil Toko"
                      : "Buka Toko / Nursery"}
                  </Link>
                )
              )}
            </div>

            <div className="pt-3 border-t border-[#efefef]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 border border-[#e5b4b4] hover:bg-red-50 text-red-600 text-[13px] rounded-[3px] transition-colors"
              >
                Keluar dari Akun
              </button>
            </div>
          </aside>

          {/* FORM PROFIL */}
          <div className="lg:col-span-8">
            {loading ? (
              <div className={`${card} p-6 space-y-4 animate-pulse`}>
                <div className="h-5 bg-[#e9e9e9] rounded w-1/3"></div>
                <div className="h-10 bg-[#e9e9e9] rounded w-full"></div>
                <div className="h-10 bg-[#e9e9e9] rounded w-full"></div>
                <div className="h-24 bg-[#e9e9e9] rounded w-full"></div>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-3">
                {(!phone || !address || redirectAfterSave) && (
                  <div className="bg-amber-50 border border-amber-200 px-4 py-3 rounded-[3px] text-[13px] text-amber-800">
                    <strong>Lengkapi data pengiriman:</strong> isi Nomor HP dan
                    pilih wilayah alamat, lalu klik{" "}
                    <strong>Simpan Perubahan</strong> untuk langsung melanjutkan
                    pembelianmu.
                  </div>
                )}

                <div className={`${card} p-4 md:p-6 space-y-5`}>
                  <div>
                    <h1 className="text-[16px] font-semibold text-[#222]">
                      Informasi Akun & Alamat
                    </h1>
                    <p className="text-[12px] text-[#777] mt-0.5">
                      Kelola informasi profil dan alamat utama pengiriman
                      pesananmu
                    </p>
                  </div>

                  <div className="border-t border-[#efefef] pt-4 space-y-4">
                    {/* Foto Profil */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-center">
                      <label className={rowLabel}>Foto Profil</label>
                      <div className="md:col-span-9 flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-[#f0f0ee] border border-[#d0d0d0] overflow-hidden shrink-0 flex items-center justify-center">
                          {avatarPreview ? (
                            <img
                              src={avatarPreview}
                              alt="Avatar"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[20px] font-semibold text-[#2e7d4f]">
                              {(name || "U").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor="avatarInput"
                            className="inline-block px-3.5 py-1.5 bg-white border border-[#d0d0d0] hover:border-[#2e7d4f] text-[13px] text-[#444] hover:text-[#2e7d4f] rounded-[3px] cursor-pointer transition-colors"
                          >
                            Pilih Foto
                          </label>
                          <input
                            id="avatarInput"
                            type="file"
                            accept="image/jpeg,image/png,image/jpg,image/webp"
                            onChange={handleAvatarChange}
                            className="hidden"
                          />
                          <p className="text-[11px] text-[#999]">
                            Format JPG, PNG, atau WEBP (maks. 2MB)
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Email (Read-only) */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                      <label className={rowLabel}>Email</label>
                      <div className="md:col-span-9">
                        <input
                          type="email"
                          value={email}
                          disabled
                          className={`${inputBase} bg-[#fafafa] text-[#888] cursor-not-allowed`}
                        />
                      </div>
                    </div>

                    {/* Nama Lengkap / Nama Toko */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                      <label className={rowLabel}>
                        <span className="text-red-500 mr-1">*</span>
                        {isApprovedSeller
                          ? "Nama Toko / Lengkap"
                          : "Nama Lengkap"}
                      </label>
                      <div className="md:col-span-9">
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Masukkan nama lengkap"
                          required
                          className={inputBase}
                        />
                      </div>
                    </div>

                    {/* Nomor HP / WhatsApp */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                      <label className={rowLabel}>
                        <span className="text-red-500 mr-1">*</span>No. HP /
                        WhatsApp
                      </label>
                      <div className="md:col-span-9">
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Contoh: 081234567890"
                          required
                          className={inputBase}
                        />
                      </div>
                    </div>

                    {/* Pemilih Wilayah Berjenjang + Tombol GPS */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start pt-1">
                      <label className={`${rowLabel} md:pt-2`}>
                        <span className="text-red-500 mr-1">*</span>Wilayah
                        Tujuan
                      </label>
                      <div className="md:col-span-9 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={handleUseGpsLocation}
                            disabled={locatingGps}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#e6f2ea] hover:bg-[#d7ebde] disabled:opacity-60 border border-[#2e7d4f]/30 text-[#2e7d4f] text-[12px] font-medium rounded-[3px] transition-colors"
                          >
                            {locatingGps ? (
                              <>
                                <svg
                                  className="animate-spin w-3.5 h-3.5"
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
                                  />
                                  <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                  />
                                </svg>
                                <span>Mendeteksi lokasi GPS...</span>
                              </>
                            ) : (
                              <>
                                <svg
                                  className="w-3.5 h-3.5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 2v2m0 16v2M2 12h2m16 0h2m-4.93-5.07A7 7 0 1 0 19 12a7 7 0 0 0-1.93-5.07z"
                                  />
                                  <circle cx="12" cy="12" r="2.5" />
                                </svg>
                                <span>Gunakan Lokasi GPS Saat Ini</span>
                              </>
                            )}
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
                            <option value="">
                              -- Pilih Kabupaten / Kota --
                            </option>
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
                            <option value="">
                              -- Pilih Kelurahan / Desa --
                            </option>
                            {villages.map((v) => (
                              <option key={v.id} value={v.id}>
                                {toTitleCase(v.name)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Detail Jalan / Nomor Rumah (tidak mereset pin GPS) */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-center">
                      <label className={rowLabel}>Detail Jalan / Patokan</label>
                      <div className="md:col-span-9">
                        <input
                          type="text"
                          value={streetDetail}
                          onChange={(e) => {
                            setStreetDetail(e.target.value);
                          }}
                          placeholder="Contoh: Jl. Jamin Ginting No. 45, Depan Masjid Al-Ikhlas"
                          className={inputBase}
                        />
                      </div>
                    </div>

                    {/* Alamat Lengkap Tersimpan (Otomatis Terisi / Dapat Diedit) */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start">
                      <label className={`${rowLabel} md:pt-2`}>
                        <span className="text-red-500 mr-1">*</span>Alamat
                        Lengkap
                      </label>
                      <div className="md:col-span-9 space-y-1">
                        <textarea
                          rows="3"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Alamat lengkap akan terisi otomatis dari pilihan wilayah di atas..."
                          required
                          className={inputBase}
                        ></textarea>
                        <p className="text-[11px] text-[#888]">
                          Otomatis tergabung dari pilihan Provinsi,
                          Kabupaten/Kota, Kecamatan, Kelurahan, dan Detail
                          Jalan.
                        </p>
                      </div>
                    </div>

                    {/* Pratinjau Google Map Otomatis */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start">
                      <label className={`${rowLabel} md:pt-2`}>
                        Titik Google Map
                      </label>
                      <div className="md:col-span-9 space-y-1.5">
                        <div className="rounded-[3px] overflow-hidden border border-[#d0d0d0] bg-[#f0f0ee]">
                          <iframe
                            title="Pratinjau Lokasi Google Map"
                            src={mapConfig.embedUrl}
                            className="w-full h-56 md:h-64 border-0"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                          ></iframe>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#777]">
                          <span className="truncate max-w-full sm:max-w-[65%]">
                            Lokasi peta:{" "}
                            <strong className="font-medium text-[#333]">
                              {mapConfig.queryLabel}
                            </strong>
                          </span>
                          <div className="flex items-center gap-3 shrink-0">
                            {gpsCoords && (
                              <button
                                type="button"
                                onClick={() => setGpsCoords(null)}
                                className="text-[#777] hover:text-red-600 underline"
                              >
                                Reset Pin GPS
                              </button>
                            )}
                            <a
                              href={mapConfig.externalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#2e7d4f] hover:underline font-medium"
                            >
                              Buka di Google Maps ↗
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* KHUSUS PENJUAL TERVERIFIKASI: DESKRIPSI TOKO & 1 FOTO LATAR BELAKANG KEBUN */}
                    {isApprovedSeller && (
                      <>
                        <div className="border-t border-[#efefef] pt-4 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 items-start">
                          <label className={`${rowLabel} md:pt-2`}>
                            Deskripsi Toko
                          </label>
                          <div className="md:col-span-9 space-y-1">
                            <textarea
                              rows="3"
                              value={shopDescription}
                              onChange={(e) =>
                                setShopDescription(e.target.value)
                              }
                              placeholder="Ceritakan singkat tentang kebun/nursery dan jenis tanaman hias atau bunga yang kamu jual..."
                              className={inputBase}
                            ></textarea>
                            <p className="text-[11px] text-[#888]">
                              Deskripsi ini akan tampil di halaman profil toko
                              yang dilihat pembeli.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-start">
                          <label className={`${rowLabel} md:pt-2`}>
                            Foto Latar Kebun
                          </label>
                          <div className="md:col-span-9 flex flex-col sm:flex-row sm:items-center gap-3.5">
                            {activeFarmPreviewUrl ? (
                              <div className="relative w-full sm:w-52 h-28 rounded-[3px] overflow-hidden border border-[#d0d0d0] bg-[#fafafa] shrink-0 group">
                                <img
                                  src={activeFarmPreviewUrl}
                                  alt="Foto Latar Kebun"
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={handleRemoveFarmImage}
                                  title="Hapus foto latar kebun"
                                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 hover:bg-red-600 text-white text-[12px] flex items-center justify-center transition-colors"
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <label
                                htmlFor="farmImageInput"
                                className="w-full sm:w-52 h-28 rounded-[3px] border border-dashed border-[#c7c7c7] hover:border-[#2e7d4f] bg-[#fafafa] hover:bg-[#f3f9f5] flex flex-col items-center justify-center gap-1 cursor-pointer text-[#666] hover:text-[#2e7d4f] transition-colors p-2 text-center shrink-0"
                              >
                                <span className="text-[20px] leading-none">
                                  +
                                </span>
                                <span className="text-[12px] font-medium">
                                  Pilih Foto Kebun
                                </span>
                              </label>
                            )}

                            <input
                              id="farmImageInput"
                              type="file"
                              accept="image/jpeg,image/png,image/jpg,image/webp"
                              onChange={handleFarmImageChange}
                              className="hidden"
                            />

                            <div className="space-y-1.5">
                              <label
                                htmlFor="farmImageInput"
                                className="inline-block px-3.5 py-1.5 bg-white border border-[#d0d0d0] hover:border-[#2e7d4f] text-[12.5px] text-[#444] hover:text-[#2e7d4f] rounded-[3px] cursor-pointer transition-colors"
                              >
                                {activeFarmPreviewUrl
                                  ? "Ganti Foto Kebun"
                                  : "Unggah Foto Kebun"}
                              </label>
                              <p className="text-[11px] text-[#888] leading-relaxed">
                                Cukup 1 foto yang akan tampil sebagai latar
                                belakang halaman toko (JPG, PNG, atau WEBP,
                                maks. 2MB).
                              </p>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div
                  className={`${card} px-4 md:px-6 py-3.5 flex justify-end gap-2.5`}
                >
                  {redirectAfterSave && (
                    <Link
                      to={redirectAfterSave}
                      className="px-4 py-2.5 border border-[#d0d0d0] hover:border-[#2e7d4f] text-[#555] hover:text-[#2e7d4f] text-[13px] md:text-[14px] rounded-[3px] transition-colors"
                    >
                      Kembali ke Produk
                    </Link>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className={`${btnPrimary} w-full sm:w-auto`}
                  >
                    {saving
                      ? "Menyimpan..."
                      : redirectAfterSave
                      ? "Simpan & Lanjut Beli"
                      : "Simpan Perubahan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#ececec] mt-6 py-4 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>

      <MobileBottomNav />
    </div>
  );
}
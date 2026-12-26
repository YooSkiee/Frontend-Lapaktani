import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";

export default function FarmerRoute({ children }) {
  const token = localStorage.getItem("token");
  const initialUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();

  const [status, setStatus] = useState(() => {
    if (!token || !initialUser) return "denied";
    if (initialUser.role === "petani") return "allowed";
    return "checking";
  });

  useEffect(() => {
    if (status !== "checking") return;

    let isMounted = true;
    const syncUserRole = async () => {
      try {
        const res = await fetch(
          "https://lapaktani-backend.wasmer.app/api/user",
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );

        if (res.ok) {
          const data = await res.json();
          const latestUser = data.data || data;
          localStorage.setItem("user", JSON.stringify(latestUser));

          if (isMounted) {
            if (latestUser.role === "petani") {
              setStatus("allowed");
            } else {
              alert("⛔ Akses Ditolak! Halaman ini khusus untuk Petani.");
              setStatus("denied");
            }
          }
          return;
        }
      } catch (err) {
        console.error("Gagal memverifikasi role penjual:", err);
      }

      if (isMounted) {
        alert("⛔ Akses Ditolak! Halaman ini khusus untuk Petani.");
        setStatus("denied");
      }
    };

    syncUserRole();
    return () => {
      isMounted = false;
    };
  }, [status, token]);

  if (status === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5] text-[#555] text-[13px]">
        Memverifikasi akses Seller Centre...
      </div>
    );
  }

  if (status === "denied") {
    return <Navigate to="/" replace />;
  }

  return children;
}
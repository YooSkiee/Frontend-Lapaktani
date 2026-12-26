import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { MoreVertical } from "lucide-react";

const SUPABASE_STORAGE_URL =
  "https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani";

export default function ProductCard({ product, isOwner, onDeleteRequest }) {
  const [imgError, setImgError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const sellerDisplayName =
    product.shop?.shop_name ||
    product.farmer?.shop?.shop_name ||
    product.farmer?.name ||
    "Toko KebunKita";

  const stockCount = Number(product.stock ?? 0);
  const isOutOfStock = product.stock !== undefined && stockCount <= 0;
  const isLowStock =
    product.stock !== undefined && stockCount > 0 && stockCount <= 5;

  return (
    <article className="bg-white rounded-[4px] border border-[#e8e8e8] hover:border-[#2e7d4f]/70 hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all flex flex-col overflow-hidden">
      {/* Foto */}
      <div className="relative w-full aspect-square bg-[#f2f2f2] overflow-hidden">
        <Link to={`/product/${product.id}`} className="block w-full h-full">
          {product.image && !imgError ? (
            <img
              src={`${SUPABASE_STORAGE_URL}/${product.image}`}
              alt={product.name}
              loading="lazy"
              onError={() => setImgError(true)}
              className={`w-full h-full object-cover ${
                isOutOfStock ? "opacity-60 grayscale-[35%]" : ""
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#999] text-[12px]">
              Tanpa Foto
            </div>
          )}
        </Link>

        {isOutOfStock && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65 text-white text-[11px] py-1 text-center">
            Habis
          </span>
        )}

        {isOwner && (
          <div className="absolute top-1.5 right-1.5 z-20" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="w-7 h-7 rounded-[4px] bg-white/95 hover:bg-white text-[#444] border border-[#ddd] flex items-center justify-center"
              title="Opsi produk"
              aria-label="Opsi produk"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-32 bg-white rounded-[4px] border border-[#e0e0e0] shadow-md py-1 text-[12.5px]">
                <Link
                  to={`/edit-product/${product.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-1.5 text-[#222] hover:bg-[#f5f5f5]"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteRequest?.(product);
                  }}
                  className="w-full text-left px-3 py-1.5 text-red-600 hover:bg-red-50"
                >
                  Hapus
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <Link
        to={`/product/${product.id}`}
        className="p-2.5 flex-1 flex flex-col min-w-0"
      >
        <h3 className="text-[13px] font-medium text-[#222] leading-snug line-clamp-1">
          {product.name}
        </h3>

        <p className="mt-0.5 text-[11.5px] text-[#757575] leading-[1.35] line-clamp-2 min-h-[2.7em]">
          {product.description ||
            "Bunga, tanaman hias, dan bibit buah sehat langsung dari kebun."}
        </p>

        <div className="mt-2 flex items-baseline gap-0.5 min-w-0">
          <span className="text-[15px] font-bold text-[#1f1f1f] tabular-nums truncate">
            Rp{Number(product.price).toLocaleString("id-ID")}
          </span>
          <span className="text-[11px] text-[#888] shrink-0">
            /{product.unit || "pot"}
          </span>
        </div>

        <div className="mt-auto pt-1.5 flex items-center justify-between gap-2 text-[11px] min-w-0">
          <span className="text-[#757575] truncate">{sellerDisplayName}</span>
          {product.stock !== undefined && (
            <span
              className={`tabular-nums shrink-0 ${
                isOutOfStock
                  ? "text-red-600"
                  : isLowStock
                  ? "text-amber-700 font-medium"
                  : "text-[#888]"
              }`}
            >
              {isOutOfStock
                ? "Habis"
                : isLowStock
                ? `Sisa ${stockCount}`
                : `Stok ${stockCount}`}
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}
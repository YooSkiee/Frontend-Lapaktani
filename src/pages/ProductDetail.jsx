import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';

export default function ProductDetail() {
    const { id } = useParams(); // Ambil ID dari URL (misal: /product/2)
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));

    useEffect(() => {
        // Ambil detail satu produk dari backend
        fetch(`http://127.0.0.1:8000/api/products/${id}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        })
        .then(res => res.json())
        .then(result => {
            if (result.success) {
                setProduct(result.data);
            } else {
                alert('Produk tidak ditemukan!');
                navigate('/');
            }
        })
        .catch(err => console.error("Error memuat detail:", err))
        .finally(() => setLoading(false));
    }, [id, token, navigate]);

    const handleAddToCart = async () => {
        if (user?.role === 'petani' && user?.id === product.farmer_id) {
            alert('Petani tidak bisa membeli barang dagangannya sendiri ya!');
            return;
        }

        setAdding(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/api/cart', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ product_id: product.id, quantity: 1 })
            });

            const data = await response.json();
            if (response.ok && data.success) {
                alert('🛒 Produk berhasil dimasukkan ke keranjang!');
                navigate('/cart');
            } else {
                alert('Gagal menambah ke keranjang: ' + data.message);
            }
        } catch (error) {
            alert('Kesalahan jaringan saat memasukkan ke keranjang.');
        } finally {
            setAdding(false);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Detail Produk...</div>;
    if (!product) return null;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-4xl mx-auto">
                <Link to="/" className="text-green-600 font-semibold hover:text-green-700 mb-6 inline-block">
                    ← Kembali ke Lapak
                </Link>

                <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden flex flex-col md:flex-row">
                    {/* Foto Produk Kiri */}
                    <div className="md:w-1/2 bg-gray-100 flex items-center justify-center p-8">
                        {product.image ? (
                            <img 
                                src={`http://127.0.0.1:8000/storage/${product.image}`} 
                                alt={product.name} 
                                className="w-full h-auto object-cover rounded-xl shadow-md"
                            />
                        ) : (
                            <span className="text-gray-400 text-lg font-medium">Belum ada foto</span>
                        )}
                    </div>

                    {/* Detail Kanan */}
                    <div className="md:w-1/2 p-10 flex flex-col justify-center">
                        <div className="uppercase tracking-wide text-sm text-green-600 font-bold mb-2">
                            {product.category?.name || 'Sayuran'}
                        </div>
                        <h1 className="text-4xl font-black text-gray-900 mb-4">{product.name}</h1>
                        <p className="text-gray-600 leading-relaxed mb-8">
                            {product.description}
                        </p>

                        <div className="flex items-end gap-2 mb-8 border-t border-gray-100 pt-6">
                            <span className="text-4xl font-black text-green-600">
                                Rp {Number(product.price).toLocaleString('id-ID')}
                            </span>
                            {/* 👇 BAGIAN INI YANG DIUBAH WAK 👇 */}
                            <span className="text-gray-500 font-medium mb-1">
                                / {product.unit || 'kg'}
                            </span>
                        </div>

                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-8">
                            <div className="text-sm font-semibold text-blue-800">Dijual Oleh:</div>
                            <div className="text-lg font-bold text-blue-900">🧑‍🌾 {product.farmer?.name}</div>
                        </div>

                        <button 
                            onClick={handleAddToCart}
                            disabled={adding}
                            className={`w-full py-4 rounded-xl font-bold text-lg text-white transition-all shadow-md ${
                                adding ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 hover:shadow-lg'
                            }`}
                        >
                            {adding ? 'Memasukkan...' : '🛒 Tambah ke Keranjang'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
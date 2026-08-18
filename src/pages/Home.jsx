import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Home() {
    const [products, setProducts] = useState([]);
    const [activeCategory, setActiveCategory] = useState('Semua');
    const [searchQuery, setSearchQuery] = useState(''); 
    
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user'));

    useEffect(() => {
        fetch('http://127.0.0.1:8000/api/products')
            .then(res => res.json())
            .then(result => setProducts(result.data))
            .catch(err => console.error("Gagal memuat produk:", err));
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Yakin ingin menghapus produk ini? Foto juga akan terhapus permanen.')) return;

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://127.0.0.1:8000/api/products/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setProducts(products.filter(product => product.id !== id));
            } else {
                alert('Gagal menghapus produk: ' + data.message);
            }
        } catch (err) {
            alert('Terjadi kesalahan pada server saat menghapus.');
        }
    };

    const filteredProducts = products.filter(p => {
        const matchCategory = activeCategory === 'Semua' || p.category?.name === activeCategory;
        const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.description.toLowerCase().includes(searchQuery.toLowerCase());
        
        return matchCategory && matchSearch;
    });

    return (
        <div className="min-h-screen bg-gray-50 text-gray-800">
            {/* Navigasi Atas (Navbar) */}
            <nav className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
                <h1 className="text-2xl font-bold text-green-700 tracking-tight">LapakTani</h1>
                <div className="flex items-center gap-5">
                    <span className="text-sm font-medium text-gray-600 hidden md:block">
                        Halo, <strong className="text-gray-900">{user?.name}</strong>
                    </span>
                    
                    {user?.role === 'petani' && (
                        <>
                            <Link 
                                to="/analytics"
                                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow-sm flex items-center gap-2 text-sm"
                            >
                                Statistik
                            </Link>
                            <Link 
                                to="/incoming-orders"
                                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow-sm flex items-center gap-2 text-sm"
                            >
                                Pesanan Masuk
                            </Link>
                            <Link 
                                to="/manage-products"
                                className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow-sm flex items-center gap-2 text-sm"
                            >
                                <span></span> Tambah Produk
                            </Link>
                        </>
                    )}
                    
                    <Link to="/cart" className="text-sm font-semibold text-gray-600 hover:text-green-600 transition-colors">
                        🛒 Keranjang
                    </Link>

                    <Link to="/profile" className="text-sm font-semibold text-gray-600 hover:text-green-600 transition-colors">
                        Profil Saya
                    </Link>
                    
                    <Link to="/orders" className="text-sm font-semibold text-gray-600 hover:text-green-600 transition-colors">
                        Riwayat Pesanan
                    </Link>
                    
                    <button 
                        onClick={handleLogout} 
                        className="text-sm bg-white hover:bg-red-50 text-red-600 font-semibold py-2 px-4 rounded-lg transition-colors border border-red-200"
                    >
                        Keluar
                    </button>
                </div>
            </nav>

            {/* Konten Utama */}
            <main className="max-w-6xl mx-auto p-8">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h2 className="text-3xl font-bold text-gray-900">Hasil Panen Terbaru</h2>
                        <p className="text-gray-500 mt-2 text-sm">Pilih bahan pangan segar langsung dari petaninya.</p>
                    </div>

                    {/* Input Search Bar */}
                    <div className="w-full md:w-1/3 relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                            🔍
                        </span>
                        <input
                            type="text"
                            placeholder="Cari nama sayur atau deskripsi..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all shadow-sm"
                        />
                    </div>
                </div>

                {/* Tombol Filter Kategori */}
                <div className="flex gap-3 mb-8 overflow-x-auto pb-2">
                    {['Semua', 'Sayuran Segar', 'Buah-buahan'].map(category => (
                        <button
                            key={category}
                            onClick={() => setActiveCategory(category)}
                            className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                                activeCategory === category 
                                    ? 'bg-green-600 text-white shadow-md' 
                                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-green-50 hover:text-green-700 hover:border-green-200'
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                {/* Daftar Produk */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredProducts.map(product => (
                        <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col group">
                            
                            <Link to={`/product/${product.id}`} className="block w-full aspect-square bg-gray-100 relative overflow-hidden border-b border-gray-100 cursor-pointer">
                                {product.image ? (
                                    <img 
                                        src={`http://127.0.0.1:8000/storage/${product.image}`} 
                                        alt={product.name} 
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <span className="text-gray-400 text-sm font-medium">Tanpa Foto</span>
                                    </div>
                                )}
                            </Link>
                            
                            {/* Detail Produk */}
                            <div className="p-5 flex-1 flex flex-col">
                                <div className="flex justify-between items-start mb-2 gap-2">
                                    <Link to={`/product/${product.id}`}>
                                        <h3 className="text-lg font-bold text-gray-800 leading-tight hover:text-green-600 transition-colors cursor-pointer">
                                            {product.name}
                                        </h3>
                                    </Link>
                                    <span className="text-[10px] font-semibold bg-green-100 text-green-700 px-2 py-1 rounded-md whitespace-nowrap uppercase tracking-wider">
                                        {product.category?.name}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-500 mb-6 flex-1 line-clamp-2">
                                    {product.description}
                                </p>
                                
                                {/* Bagian Bawah: Harga & Tombol */}
                                <div className="mt-auto border-t border-gray-100 pt-4 flex flex-col gap-3">
                                    <div>
                                        <div className="text-lg font-bold text-green-600 flex items-baseline gap-1 whitespace-nowrap">
                                            <span>Rp {product.price.toLocaleString('id-ID')}</span>
                                            <span className="text-xs text-gray-500 font-normal">/ {product.unit || 'kg'}</span>
                                        </div>
                                        <div className="text-xs text-gray-400 font-medium mt-1">
                                            Petani: <span className="text-gray-600">{product.farmer?.name}</span>
                                        </div>
                                    </div>

                                    {/* Tombol Aksi Petani */}
                                    {user?.id == product.farmer_id && (
                                        <div className="flex gap-2 w-full pt-2 border-t border-dashed border-gray-100">
                                            <Link 
                                                to={`/edit-product/${product.id}`}
                                                className="flex-1 text-center text-xs bg-yellow-50 hover:bg-yellow-100 text-yellow-600 font-semibold px-3 py-2 rounded-lg border border-yellow-100 transition-colors"
                                            >
                                                Edit
                                            </Link>
                                            <button 
                                                onClick={() => handleDelete(product.id)}
                                                className="flex-1 text-center text-xs bg-red-50 hover:bg-red-100 text-red-600 font-semibold px-3 py-2 rounded-lg border border-red-100 transition-colors"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Pesan Jika Filter Kosong */}
                    {filteredProducts.length === 0 && (
                        <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-300 flex flex-col items-center justify-center gap-2">
                            <span className="text-3xl">🥬</span>
                            <span>Yah, produk yang kamu cari tidak ditemukan. Coba kata kunci lain!</span>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
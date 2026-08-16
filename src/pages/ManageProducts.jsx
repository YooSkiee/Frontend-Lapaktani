import { useState, useEffect } from 'react';

export default function ManageProducts() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // State untuk form input
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [description, setDescription] = useState('');
    const [image, setImage] = useState(null);

    const token = localStorage.getItem('token');

    // Mengambil daftar sayur dari Laravel
    const fetchProducts = async () => {
        try {
            const response = await fetch('http://127.0.0.1:8000/api/farmer/products', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
            const result = await response.json();
            if (result.success) {
                setProducts(result.data);
            }
        } catch (err) {
            console.error("Gagal mengambil data produk:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, [token]);

    // Fungsi kirim data sayur baru (beserta foto)
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name || !price) {
            alert('Nama dan Harga wajib diisi!');
            return;
        }

        setIsSubmitting(true);
        // Kita pakai FormData karena kita mengirim FILE gambar, bukan teks biasa
        const formData = new FormData();
        formData.append('name', name);
        formData.append('price', price);
        if (description) formData.append('description', description);
        if (image) formData.append('image', image);

        try {
            const response = await fetch('http://127.0.0.1:8000/api/farmer/products', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                    // PERHATIAN: Jangan pasang 'Content-Type': 'application/json' di sini karena kita pakai FormData!
                },
                body: formData
            });

            const data = await response.json();
            if (response.ok && data.success) {
                alert('🥦 Berhasil menambah sayur ke etalase!');
                // Bersihkan form setelah sukses
                setName('');
                setPrice('');
                setDescription('');
                setImage(null);
                document.getElementById('imageInput').value = ''; 
                fetchProducts(); // Refresh daftar sayur otomatis
            } else {
                alert('Gagal menambah sayur: ' + (data.message || 'Error tidak diketahui'));
            }
        } catch (err) {
            console.error("Gagal submit:", err);
            alert('Terjadi kesalahan pada sistem.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Fungsi hapus sayur
    const handleDelete = async (id, productName) => {
        if (!window.confirm(`Yakin ingin membuang "${productName}" dari etalase?`)) return;

        try {
            const response = await fetch(`http://127.0.0.1:8000/api/farmer/products/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
            const data = await response.json();
            if (response.ok && data.success) {
                alert('🗑️ Sayur berhasil dihapus!');
                fetchProducts();
            } else {
                alert('Gagal menghapus sayur.');
            }
        } catch (err) {
            console.error("Gagal hapus:", err);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Etalase...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-6xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Manajemen Etalase 🥦</h1>
                    <p className="text-gray-600">Tambah, cek, atau buang sayuran jualanmu di sini.</p>
                </div>

                {/* Form Tambah Produk */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                    <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Tambah Sayur Baru</h2>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-gray-700">Nama Sayur / Produk</label>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Tomat Segar" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none" required />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-gray-700">Harga (Rp)</label>
                            <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="Contoh: 8000" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none" required />
                        </div>
                        <div className="md:col-span-2 space-y-2">
                            <label className="text-sm font-bold text-gray-700">Deskripsi Singkat</label>
                            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Deskripsikan kesegaran sayurmu..." className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none" rows="3"></textarea>
                        </div>
                        <div className="md:col-span-2 space-y-2">
                            <label className="text-sm font-bold text-gray-700">Foto Sayur (Opsional, Maks 2MB)</label>
                            <input id="imageInput" type="file" accept="image/*" onChange={e => setImage(e.target.files[0])} className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white" />
                        </div>
                        <div className="md:col-span-2 pt-2">
                            <button type="submit" disabled={isSubmitting} className="w-full md:w-auto bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 px-6 rounded-lg transition-colors disabled:bg-gray-400">
                                {isSubmitting ? 'Menyimpan...' : '➕ Tambahkan ke Etalase'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Daftar Produk */}
                <div>
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Daftar Sayurmu Saat Ini</h2>
                    {products.length === 0 ? (
                        <div className="bg-white p-12 text-center rounded-2xl shadow-sm border border-gray-200 text-gray-500">
                            Etalasemu masih kosong. Yuk tambah sayur pertamamu di atas!
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {products.map(product => (
                                <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                                    <div className="h-40 bg-gray-100 relative">
                                        {product.image ? (
                                            <img src={`http://127.0.0.1:8000/storage/${product.image}`} alt={product.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="flex items-center justify-center h-full text-gray-400 text-sm">Tidak ada foto</div>
                                        )}
                                    </div>
                                    <div className="p-4 flex-1 flex flex-col">
                                        <h3 className="font-bold text-gray-800 mb-1">{product.name}</h3>
                                        <p className="text-green-600 font-bold mb-2">Rp {product.price.toLocaleString('id-ID')}</p>
                                        <p className="text-sm text-gray-500 line-clamp-2 mb-4 flex-1">{product.description || 'Tidak ada deskripsi.'}</p>
                                        <button onClick={() => handleDelete(product.id, product.name)} className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-bold py-2 rounded-lg text-sm transition-colors">
                                            🗑️ Hapus Sayur
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
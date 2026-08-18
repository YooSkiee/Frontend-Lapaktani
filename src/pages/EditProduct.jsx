import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';

export default function EditProduct() {
    const { id } = useParams(); // Mengambil ID produk dari URL
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    // State untuk menyimpan data form
    const [name, setName] = useState('');
    const [categoryId, setCategoryId] = useState('1');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    
    // 👇 STATE BARU: Untuk menyimpan satuan (Default: kg)
    const [unit, setUnit] = useState('kg'); 
    
    const [stock, setStock] = useState('');
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(false);

    // Menarik data produk lama saat halaman dimuat
    useEffect(() => {
        fetch('http://127.0.0.1:8000/api/products')
            .then(res => res.json())
            .then(result => {
                // Cari produk yang ID-nya cocok dengan URL
                const product = result.data.find(p => p.id == id);
                if (product) {
                    setName(product.name);
                    setCategoryId(product.category_id);
                    setDescription(product.description);
                    setPrice(product.price);
                    
                    // 👇 TAMBAHAN BARU: Tarik data satuan lama (kalau kosong, otomatis 'kg')
                    setUnit(product.unit || 'kg'); 
                    
                    setStock(product.stock);
                }
            })
            .catch(err => console.error("Gagal memuat data produk:", err));
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData();
        formData.append('category_id', categoryId);
        formData.append('name', name);
        formData.append('description', description);
        formData.append('price', price);
        
        // 👇 TAMBAHAN BARU: Masukkan satuan ke karung data untuk di-update
        formData.append('unit', unit); 
        
        formData.append('stock', stock);
        
        // Hanya kirim gambar jika pengguna memilih gambar baru
        if (image) {
            formData.append('image', image);
        }

        try {
            // Perhatikan: Kita mengirim ke /products/{id} menggunakan POST
            const response = await fetch(`http://127.0.0.1:8000/api/products/${id}`, {
                method: 'POST', 
                headers: { 
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: formData 
            });

            const data = await response.json();

            if (response.ok && data.success) {
                alert('✨ Produk berhasil diperbarui!');
                navigate(-1); // Kembali ke halaman sebelumnya (Manajemen Etalase)
            } else {
                alert('Gagal memperbarui produk: ' + (data.message || 'Data tidak valid'));
            }
        } catch (err) {
            alert('Tidak bisa terhubung ke server.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Edit Produk</h2>
                        <p className="text-sm text-gray-500 mt-1">Perbarui detail hasil panen Anda.</p>
                    </div>
                    {/* Tombol batal diubah agar kembali ke halaman sebelumnya dengan aman */}
                    <button onClick={() => navigate(-1)} className="text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors">Batal</button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
                        <input type="text" className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                            value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                        <select className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-500 bg-white"
                            value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                            <option value="1">Sayuran Segar</option>
                            <option value="2">Buah-buahan</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Foto Hasil Panen (Opsional)</label>
                        <p className="text-xs text-gray-400 mb-2">Biarkan kosong jika tidak ingin mengganti foto lama.</p>
                        <input type="file" accept="image/*" className="w-full p-2 rounded-lg border border-gray-300 bg-gray-50 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-yellow-50 file:text-yellow-700 hover:file:bg-yellow-100"
                            onChange={(e) => setImage(e.target.files[0])} />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi Produk</label>
                        <textarea className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-500" rows="3"
                            value={description} onChange={(e) => setDescription(e.target.value)} required ></textarea>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* 👇 TAMBAHAN BARU: Kotak Harga digabung dengan Satuan 👇 */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Harga & Satuan</label>
                            <div className="flex gap-2">
                                <input type="number" className="w-2/3 p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                                    value={price} onChange={(e) => setPrice(e.target.value)} required />
                                <select className="w-1/3 p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-500 bg-white"
                                    value={unit} onChange={(e) => setUnit(e.target.value)}>
                                    <option value="kg">/ kg</option>
                                    <option value="ikat">/ ikat</option>
                                    <option value="gram">/ 100 gram</option>
                                    <option value="pcs">/ pcs</option>
                                    <option value="pack">/ pack</option>
                                </select>
                            </div>
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Stok Tersedia</label>
                            <input type="number" className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                                value={stock} onChange={(e) => setStock(e.target.value)} required />
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 rounded-lg transition-colors mt-6 disabled:opacity-50">
                        {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                </form>
            </div>
        </div>
    );
}
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function AddProduct() {
    const [name, setName] = useState('');
    const [categoryId, setCategoryId] = useState('1');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [stock, setStock] = useState('');
    const [image, setImage] = useState(null); // 👈 State baru untuk gambar
    const [loading, setLoading] = useState(false);
    
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        // Menggunakan FormData untuk mengirim file dan teks sekaligus
        const formData = new FormData();
        formData.append('category_id', categoryId);
        formData.append('name', name);
        formData.append('description', description);
        formData.append('price', price);
        formData.append('stock', stock);
        
        // Jika ada gambar yang dipilih, masukkan ke form
        if (image) {
            formData.append('image', image);
        }

        try {
            const response = await fetch('http://127.0.0.1:8000/api/products', {
                method: 'POST',
                headers: { 
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                    // PERHATIAN: Jangan tulis 'Content-Type': 'application/json' di sini!
                    // Browser akan otomatis mengatur Content-Type menjadi multipart/form-data.
                },
                body: formData // 👈 Kirim format data yang baru
            });

            const data = await response.json();

            if (response.ok && data.success) {
                alert('Produk beserta foto berhasil ditambahkan!');
                navigate('/');
            } else {
                alert('Gagal menambahkan produk: ' + (data.message || 'Data tidak valid'));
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
                        <h2 className="text-2xl font-bold text-gray-800">Tambah Produk Baru</h2>
                        <p className="text-sm text-gray-500 mt-1">Masukkan detail hasil panen beserta foto aslinya.</p>
                    </div>
                    <Link to="/" className="text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors">Batal</Link>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* ... Input Nama dan Kategori (Tetap Sama) ... */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
                        <input type="text" className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500"
                            value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                        <select className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                            value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                            <option value="1">Sayuran Segar</option>
                            <option value="2">Buah-buahan</option>
                        </select>
                    </div>

                    {/* 👈 Input File Gambar Baru */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Foto Hasil Panen</label>
                        <input type="file" accept="image/*" className="w-full p-2 rounded-lg border border-gray-300 bg-gray-50 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                            onChange={(e) => setImage(e.target.files[0])} required />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi Produk</label>
                        <textarea className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500" rows="3"
                            value={description} onChange={(e) => setDescription(e.target.value)} required ></textarea>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Harga (Rp)</label>
                            <input type="number" className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500"
                                value={price} onChange={(e) => setPrice(e.target.value)} required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Stok Tersedia</label>
                            <input type="number" className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500"
                                value={stock} onChange={(e) => setStock(e.target.value)} required />
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors mt-6 disabled:opacity-50">
                        {loading ? 'Mengunggah...' : 'Simpan Produk & Foto'}
                    </button>
                </form>
            </div>
        </div>
    );
}
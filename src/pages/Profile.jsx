import { useState, useEffect } from 'react';
// 1. Tambahkan useNavigate di sini 👇
import { Link, useNavigate } from 'react-router-dom'; 

export default function Profile() {
    const [formData, setFormData] = useState({ name: '', phone: '', address: '' });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const token = localStorage.getItem('token');
    
    // 2. Deklarasikan fungsi navigasi 👇
    const navigate = useNavigate(); 

    useEffect(() => {
        fetch('http://127.0.0.1:8000/api/profile', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        })
        .then(res => res.json())
        .then(result => {
            if (result.success) {
                setFormData({
                    name: result.data.name || '',
                    phone: result.data.phone || '',
                    address: result.data.address || ''
                });
            }
        })
        .catch(err => console.error("Error memuat profil:", err))
        .finally(() => setLoading(false));
    }, [token]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            const response = await fetch('http://127.0.0.1:8000/api/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok && data.success) {
                alert('🎉 Profil & Alamat berhasil diperbarui!');
                localStorage.setItem('user', JSON.stringify(data.data));
                
                // 3. Tendang kembali ke Beranda setelah klik OK 👇
                navigate('/'); 
            } else {
                alert('Gagal memperbarui profil: ' + data.message);
            }
        } catch (err) {
            alert('Kesalahan jaringan. Pastikan server aktif.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Profil...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-2xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Pengaturan Profil ⚙️</h1>
                    <Link to="/" className="text-green-600 font-semibold hover:text-green-700">Kembali ke Beranda</Link>
                </div>

                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Nama Lengkap</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors bg-gray-50 focus:bg-white"
                                placeholder="Masukkan nama lengkapmu..."
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Nomor HP / WhatsApp</label>
                            <input
                                type="text"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors bg-gray-50 focus:bg-white"
                                placeholder="Contoh: 081234567890"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Alamat Pengiriman Lengkap</label>
                            <textarea
                                name="address"
                                value={formData.address}
                                onChange={handleChange}
                                rows="4"
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors bg-gray-50 focus:bg-white resize-none"
                                placeholder="Tuliskan alamat lengkap rumah/kantor beserta kodepos agar kurir tidak nyasar..."
                            ></textarea>
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className={`w-full py-3.5 rounded-xl font-bold text-white transition-all shadow-md ${
                                saving ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 hover:shadow-lg'
                            }`}
                        >
                            {saving ? 'Menyimpan...' : '💾 Simpan Perubahan'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('pembeli');
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch('http://127.0.0.1:8000/api/register', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ name, email, password, role })
            });
            const data = await response.json();

            if (response.ok && data.success) {
                alert('Pendaftaran berhasil! Silakan login.');
                navigate('/login');
            } else {
                alert('Pendaftaran Gagal: ' + (data.message || 'Data tidak valid'));
            }
        } catch (err) {
            alert('Tidak bisa terhubung ke server.');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-sm bg-white p-8 rounded-xl shadow-sm border border-gray-200">
                <div className="text-center mb-8">
                    <h2 className="text-2xl font-bold text-gray-800">Buat Akun</h2>
                    <p className="text-sm text-gray-500 mt-1">Mulai belanja atau jualan di LapakTani</p>
                </div>

                <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
                        <input 
                            type="text" 
                            className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                            value={name} onChange={(e) => setName(e.target.value)} 
                            placeholder="Nama Anda" required 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <input 
                            type="email" 
                            className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                            value={email} onChange={(e) => setEmail(e.target.value)} 
                            placeholder="nama@email.com" required 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                        <input 
                            type="password" 
                            className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                            value={password} onChange={(e) => setPassword(e.target.value)} 
                            placeholder="Minimal 6 karakter" required 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Daftar Sebagai</label>
                        <select 
                            className="w-full p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors bg-white"
                            value={role} onChange={(e) => setRole(e.target.value)}
                        >
                            <option value="pembeli">Masyarakat (Pembeli)</option>
                            <option value="petani">Petani (Penjual)</option>
                        </select>
                    </div>
                    <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg transition-colors mt-4">
                        Daftar Sekarang
                    </button>
                </form>
                
                <p className="text-sm text-gray-600 text-center mt-6">
                    Sudah punya akun? <Link to="/login" className="font-semibold text-green-600 hover:text-green-700">Masuk</Link>
                </p>
            </div>
        </div>
    );
}
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import AddProduct from './pages/AddProduct';
import Cart from './pages/Cart';
import Invoice from './pages/Invoice';
import OrderHistory from './pages/OrderHistory';
import IncomingOrders from './pages/IncomingOrders';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';
import ProductDetail from './pages/ProductDetail';
import ManageProducts from './pages/ManageProducts';
import FarmerRoute from './components/FarmerRoute';
import EditProduct from './pages/EditProduct';
import Chat from './pages/Chat';
import OpenShop from './pages/OpenShop';
import AdminDashboard from './pages/AdminDashboard';
import ShopProfile from './pages/ShopProfile';

// Komponen Penjaga Pintu (Harus Login)
function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Router>
      <Routes>
        {/* RUTE PUBLIK (Bisa diakses tanpa login) */}
        <Route path="/" element={<Home />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/shop/:sellerId" element={<ShopProfile />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* RUTE UMUM (Wajib Login) */}
        <Route path="/open-shop" element={<ProtectedRoute><OpenShop /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
        <Route path="/chat/:userId" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
        <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
        <Route path="/invoice/:id" element={<ProtectedRoute><Invoice /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/my-orders" element={<ProtectedRoute><OrderHistory /></ProtectedRoute>} />

        {/* RUTE KHUSUS PETANI / SELLER */}
        <Route path="/add-product" element={
          <ProtectedRoute>
            <FarmerRoute>
              <AddProduct />
            </FarmerRoute>
          </ProtectedRoute>
        } />

        <Route path="/incoming-orders" element={
          <ProtectedRoute>
            <FarmerRoute>
              <IncomingOrders />
            </FarmerRoute>
          </ProtectedRoute>
        } />

        <Route path="/analytics" element={
          <ProtectedRoute>
            <FarmerRoute>
              <Analytics />
            </FarmerRoute>
          </ProtectedRoute>
        } />

        <Route path="/manage-products" element={
          <ProtectedRoute>
            <FarmerRoute>
              <ManageProducts />
            </FarmerRoute>
          </ProtectedRoute>
        } />

        <Route path="/edit-product/:id" element={
          <ProtectedRoute>
            <FarmerRoute>
              <EditProduct />
            </FarmerRoute>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}
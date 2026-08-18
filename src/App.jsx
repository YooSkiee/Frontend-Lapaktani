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
import Orders from './pages/Orders';
import EditProduct from './pages/EditProduct';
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
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
        <Route path="/invoice/:id" element={<ProtectedRoute><Invoice /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><OrderHistory /></ProtectedRoute>} />

        {/* 👇 RUTE SUPER KETAT (Hanya Petani yang boleh lewat) 👇 */}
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

        <Route path="/profile" element={<ProtectedRoute>
          <Profile />
            </ProtectedRoute>
        } 
        />

        <Route path="/product/:id" element={<ProtectedRoute><ProductDetail />
        </ProtectedRoute>} />

        <Route path="/manage-products" element={<ManageProducts />} />
        <Route path="/edit-product/:id" element={<EditProduct />} />
        {/* 👆 AKHIR RUTE KETAT 👆 */}
        <Route path="/orders" element={<Orders />} />

        <Route path="/analytics" element={<Analytics />} />
      </Routes>
    </Router>
    
  );
}
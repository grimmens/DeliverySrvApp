import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import 'devextreme/dist/css/dx.light.css';
import './App.css';
import { AuthProvider, useAuth } from './auth/AuthContext';
import LoginPage from './pages/LoginPage';
import MainLayout from './layout/MainLayout';
import MenuItemsPage from './pages/MenuItemsPage';
import ToppingsPage from './pages/ToppingsPage';
import SidesPage from './pages/SidesPage';
import AllergensPage from './pages/AllergensPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import NewOrderPage from './pages/NewOrderPage';

function UsersPage() {
    return <div><h2>Users</h2><p>Users management coming soon.</p></div>;
}

function RolesPage() {
    return <div><h2>Roles &amp; Permissions</h2><p>Roles management coming soon.</p></div>;
}

function AppRoutes() {
    const { isAuthenticated, loading } = useAuth();

    if (loading) return null;

    if (!isAuthenticated) {
        return <LoginPage />;
    }

    return (
        <MainLayout>
            <Routes>
                <Route path="/" element={<Navigate to="/orders" replace />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/new" element={<NewOrderPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/menu-items" element={<MenuItemsPage />} />
                <Route path="/toppings" element={<ToppingsPage />} />
                <Route path="/sides" element={<SidesPage />} />
                <Route path="/allergens" element={<AllergensPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/roles" element={<RolesPage />} />
            </Routes>
        </MainLayout>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;

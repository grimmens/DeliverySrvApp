import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import 'devextreme/dist/css/dx.light.css';
import './App.css';
import { AuthProvider, useAuth } from './auth/AuthContext';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import MainLayout from './layout/MainLayout';
import MenuItemsPage from './pages/MenuItemsPage';
import ToppingsPage from './pages/ToppingsPage';
import SidesPage from './pages/SidesPage';
import AllergensPage from './pages/AllergensPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import NewOrderPage from './pages/NewOrderPage';
import UsersPage from './pages/UsersPage';
import RolesPermissionsPage from './pages/RolesPermissionsPage';
import OrderManagerPage from './pages/OrderManagerPage';

function ProtectedRoute({ permission, children }) {
    const { hasPermission } = useAuth();
    if (!hasPermission(permission)) {
        return (
            <div style={{ padding: 40, textAlign: 'center' }}>
                <h2>Access Denied</h2>
                <p>You do not have permission to view this page.</p>
            </div>
        );
    }
    return children;
}

function AppRoutes() {
    const { isAuthenticated, loading } = useAuth();
    const [showSignUp, setShowSignUp] = useState(false);

    if (loading) return null;

    if (!isAuthenticated) {
        return showSignUp
            ? <SignUpPage onSwitchToLogin={() => setShowSignUp(false)} />
            : <LoginPage onSwitchToSignUp={() => setShowSignUp(true)} />;
    }

    return (
        <MainLayout>
            <Routes>
                <Route path="/" element={<Navigate to="/orders/manager" replace />} />
                <Route path="/orders" element={<ProtectedRoute permission="Orders.View"><OrdersPage /></ProtectedRoute>} />
                <Route path="/orders/new" element={<ProtectedRoute permission="Orders.Create"><NewOrderPage /></ProtectedRoute>} />
                <Route path="/orders/manager" element={<ProtectedRoute permission="Orders.View"><OrderManagerPage /></ProtectedRoute>} />
                <Route path="/orders/:id" element={<ProtectedRoute permission="Orders.View"><OrderDetailPage /></ProtectedRoute>} />
                <Route path="/menu-items" element={<ProtectedRoute permission="MenuItems.View"><MenuItemsPage /></ProtectedRoute>} />
                <Route path="/toppings" element={<ProtectedRoute permission="Toppings.View"><ToppingsPage /></ProtectedRoute>} />
                <Route path="/sides" element={<ProtectedRoute permission="Sides.View"><SidesPage /></ProtectedRoute>} />
                <Route path="/allergens" element={<ProtectedRoute permission="Allergens.View"><AllergensPage /></ProtectedRoute>} />
                <Route path="/users" element={<ProtectedRoute permission="Users.View"><UsersPage /></ProtectedRoute>} />
                <Route path="/roles" element={<ProtectedRoute permission="Users.ManageRoles"><RolesPermissionsPage /></ProtectedRoute>} />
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

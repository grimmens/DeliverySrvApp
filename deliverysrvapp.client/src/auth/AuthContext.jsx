import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import notify from 'devextreme/ui/notify';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const isAuthenticated = !!user;

    const fetchMe = useCallback(async () => {
        try {
            const res = await fetch('/api/auth/me', { credentials: 'include' });
            if (res.ok) {
                setUser(await res.json());
            } else {
                setUser(null);
            }
        } catch {
            setUser(null);
        }
    }, []);

    useEffect(() => {
        fetchMe().finally(() => setLoading(false));
    }, [fetchMe]);

    useEffect(() => {
        const handleSessionExpired = () => {
            setUser(null);
            notify('Your session has expired. Please log in again.', 'warning', 4000);
        };
        window.addEventListener('session-expired', handleSessionExpired);
        return () => window.removeEventListener('session-expired', handleSessionExpired);
    }, []);

    const login = useCallback(async (email, password) => {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email, password }),
        });
        if (!res.ok) {
            const text = await res.text();
            throw new Error(text || res.statusText);
        }
        await fetchMe();
    }, [fetchMe]);

    const logout = useCallback(async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
        setUser(null);
    }, []);

    const hasPermission = useCallback(
        (permission) => user?.permissions?.includes(permission) ?? false,
        [user]
    );

    const hasAnyPermission = useCallback(
        (permissions) => permissions.some((p) => user?.permissions?.includes(p)),
        [user]
    );

    const hasRole = useCallback(
        (role) => user?.roles?.includes(role) ?? false,
        [user]
    );

    return (
        <AuthContext.Provider
            value={{ user, loading, isAuthenticated, login, logout, fetchMe, hasPermission, hasAnyPermission, hasRole }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

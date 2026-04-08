import { useState, useCallback } from 'react';
import TextBox from 'devextreme-react/text-box';
import Button from 'devextreme-react/button';
import { register } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';

export default function SignUpPage({ onSwitchToLogin }) {
    const { fetchMe } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = useCallback(async () => {
        setError('');
        if (!email || !password || !firstName || !lastName) {
            setError('Please fill in all fields.');
            return;
        }
        setLoading(true);
        try {
            await register({ email, password, firstName, lastName });
            await fetchMe();
        } catch (err) {
            setError(err.message || 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [email, password, firstName, lastName, fetchMe]);

    const handleKeyDown = useCallback((e) => {
        if (e.event.key === 'Enter') {
            handleSubmit();
        }
    }, [handleSubmit]);

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '100vh',
            background: '#f5f5f5',
        }}>
            <div style={{
                background: '#fff',
                borderRadius: 8,
                boxShadow: '0 2px 12px rgba(0,0,0,0.10)',
                padding: '40px 36px 32px',
                width: 360,
                maxWidth: '90vw',
            }}>
                <h1 style={{
                    textAlign: 'center',
                    margin: '0 0 8px',
                    fontSize: 24,
                    fontWeight: 600,
                    color: '#333',
                }}>Delivery Service</h1>
                <p style={{
                    textAlign: 'center',
                    margin: '0 0 28px',
                    color: '#888',
                    fontSize: 14,
                }}>Create a new account</p>

                {error && (
                    <div style={{
                        background: '#fef2f2',
                        color: '#b91c1c',
                        border: '1px solid #fecaca',
                        borderRadius: 4,
                        padding: '10px 12px',
                        marginBottom: 16,
                        fontSize: 13,
                    }}>{error}</div>
                )}

                <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', marginBottom: 4, fontSize: 13, color: '#555' }}>First Name</label>
                    <TextBox
                        value={firstName}
                        onValueChanged={(e) => setFirstName(e.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="First name"
                        stylingMode="outlined"
                    />
                </div>

                <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', marginBottom: 4, fontSize: 13, color: '#555' }}>Last Name</label>
                    <TextBox
                        value={lastName}
                        onValueChanged={(e) => setLastName(e.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Last name"
                        stylingMode="outlined"
                    />
                </div>

                <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', marginBottom: 4, fontSize: 13, color: '#555' }}>Email</label>
                    <TextBox
                        value={email}
                        onValueChanged={(e) => setEmail(e.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="you@example.com"
                        stylingMode="outlined"
                    />
                </div>

                <div style={{ marginBottom: 24 }}>
                    <label style={{ display: 'block', marginBottom: 4, fontSize: 13, color: '#555' }}>Password</label>
                    <TextBox
                        value={password}
                        onValueChanged={(e) => setPassword(e.value)}
                        onKeyDown={handleKeyDown}
                        mode="password"
                        placeholder="Choose a password"
                        stylingMode="outlined"
                    />
                </div>

                <Button
                    text={loading ? 'Creating account...' : 'Sign Up'}
                    type="default"
                    stylingMode="contained"
                    width="100%"
                    onClick={handleSubmit}
                    disabled={loading}
                />

                <p style={{
                    textAlign: 'center',
                    marginTop: 20,
                    marginBottom: 0,
                    fontSize: 13,
                    color: '#888',
                }}>
                    Already have an account?{' '}
                    <a
                        href="#"
                        onClick={(e) => { e.preventDefault(); onSwitchToLogin(); }}
                        style={{ color: '#1976d2', textDecoration: 'none' }}
                    >Sign in</a>
                </p>
            </div>
        </div>
    );
}

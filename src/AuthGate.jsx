import { useEffect, useState } from 'react';

const API = 'http://localhost:5284/api/auth';

export default function AuthGate({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [show, setShow] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        fetch(`${API}/me`, { credentials: 'include' })
            .then(r => r.ok ? r.json() : null)
            .then(setUser)
            .catch(() => setError('Sunucuya baglanilamadi.'))
            .finally(() => setLoading(false));
    }, []);

    async function login(e) {
        e.preventDefault();
        setError('');
        setBusy(true);

        try {
            const response = await fetch(`${API}/login`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (!response.ok)
                throw new Error('Giris basarisiz. Bilgilerinizi kontrol edin.');

            setUser(await response.json());
            setPassword('');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function logout() {
        try {
            const response = await fetch(`${API}/logout`, {
                method: 'POST',
                credentials: 'include'
            });
            if (!response.ok && response.status !== 401)
                throw new Error();
            setUser(null);
            setPassword('');
        } catch {
            alert('Cikis yapilamadi. Tekrar deneyin.');
        }
    }

    if (loading) return <div>Yukleniyor...</div>;

    if (user) return <>
        {children}
        <button className="studio-logout" onClick={logout}>
            Cikis Yap
        </button>
    </>;

    return (
        <div className="studio-login">
            <form className="studio-login-card" onSubmit={login}>
                <div className="studio-login-logo">♫</div>
                <h1>STUDIO MUSIC</h1>
                <p>Muzik Studyosu Yonetim Sistemi</p>
                <h2>Yonetici Girisi</h2>

                <label>Kullanici adi</label>
                <input
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                />

                <label>Sifre</label>
                <input
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                />

                <button type="button" className="show-password"
                    onClick={() => setShow(!show)}>
                    {show ? 'Sifreyi gizle' : 'Sifreyi goster'}
                </button>

                {error && <p className="login-error">{error}</p>}

                <button className="login-submit" disabled={busy}>
                    {busy ? 'Giris yapiliyor...' : 'Giris Yap'}
                </button>
            </form>
        </div>
    );
}

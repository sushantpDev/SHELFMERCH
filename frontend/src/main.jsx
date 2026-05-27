import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import './styles.css';

// Empty = same origin; Vite proxies /api → http://localhost:5000 (avoids CORS on SSO + fetch)
const API_URL = import.meta.env.VITE_API_URL ?? '';
const SSO_IDP_NAME = import.meta.env.VITE_SSO_IDP_NAME || 'Toast';

const PRODUCTS = [
  { id: 1, name: 'Branded T-Shirt', price: 24.99 },
  { id: 2, name: 'Merch Tote Bag', price: 18.5 },
  { id: 3, name: 'Team Hoodie', price: 49.99 },
  { id: 4, name: 'Sticker Pack', price: 9.99 }
];

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function useCurrentUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        credentials: 'include'
      });
      const data = await response.json();
      setUser(response.ok && data.user ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  return { user, loading, refreshUser };
}

function LoadingScreen() {
  return (
    <main className="auth-page auth-page--loading">
      <div className="loader">
        <div className="spinner" aria-hidden="true" />
        <span>Loading…</span>
      </div>
    </main>
  );
}

function ShelfMerchLogo() {
  return (
    <div className="site-logo" aria-label="ShelfMerch">
      <svg className="site-logo-icon" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="14" cy="20" r="11" fill="#34c759" opacity="0.95" />
        <circle cx="26" cy="20" r="11" fill="#007aff" opacity="0.92" />
      </svg>
      <span className="site-logo-text">shelfmerch</span>
    </div>
  );
}

function AuthPage({ user, loading, refreshUser }) {
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const samlError = params.get('error') === 'saml';

  const [view, setView] = useState('sso');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return <LoadingScreen />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const isRegister = view === 'register';
  const isPassword = view === 'password' || isRegister;

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister
      ? { email, password, name }
      : { email, password };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body)
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Something went wrong');
        return;
      }

      await refreshUser();
      navigate('/dashboard', { replace: true });
    } catch {
      setError('Could not reach the server');
    } finally {
      setSubmitting(false);
    }
  }

  function switchView(next) {
    setView(next);
    setError('');
  }

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <ShelfMerchLogo />

        <section className="auth-card">
          <h1 className="auth-card-title">
            {isRegister ? 'Create your account' : 'Welcome to ShelfMerch'}
          </h1>
          {!isRegister && !isPassword && (
            <p className="auth-card-lead">
              {SSO_IDP_NAME} employees: sign in with your company SSO to shop.
            </p>
          )}

          {(samlError || error) && (
            <p className="auth-alert" role="alert">
              {samlError
                ? 'SSO login failed. Check your Okta SAML settings and certificate.'
                : error}
            </p>
          )}

          {isPassword ? (
            <form onSubmit={handlePasswordSubmit}>
              <label className="field">
                <span className="field-label">Email</span>
                <input
                  type="email"
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@example.com"
                  required
                  autoComplete="email"
                />
              </label>

              {isRegister && (
                <label className="field">
                  <span className="field-label">Name</span>
                  <input
                    type="text"
                    className="field-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                  />
                </label>
              )}

              <label className="field">
                <span className="field-label">Password</span>
                <input
                  type="password"
                  className="field-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'At least 6 characters' : 'Your password'}
                  required
                  minLength={isRegister ? 6 : undefined}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                />
              </label>

              <button type="submit" className="btn-pill btn-pill--primary" disabled={submitting}>
                {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
              </button>
            </form>
          ) : (
            <>
              <label className="field">
                <span className="field-label">Email</span>
                <input
                  type="email"
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@example.com"
                  autoComplete="email"
                />
              </label>

              <p className="sso-hint">
                <LockIcon />
                <span>{SSO_IDP_NAME} single sign-on enabled</span>
              </p>
              <button
                type="button"
                className="link-button"
                onClick={() => switchView('password')}
              >
                Use password instead
              </button>
              <button
                type="button"
                className="btn-pill btn-pill--primary"
                onClick={() => {
                  window.location.assign(`${API_URL}/api/auth/saml/login`);
                }}
              >
                Continue with {SSO_IDP_NAME} SSO
              </button>
            </>
          )}

          {isPassword && (
            <button
              type="button"
              className="link-button link-button--block"
              onClick={() => switchView('sso')}
            >
              Use single sign-on instead
            </button>
          )}


          <p className="auth-card-footer">
            {isRegister ? (
              <>
                Already have an account?{' '}
                <button type="button" className="link-inline" onClick={() => switchView('sso')}>
                  Sign in
                </button>
              </>
            ) : (
              <>
                No ShelfMerch account yet?{' '}
                <button type="button" className="link-inline" onClick={() => switchView('register')}>
                  Create account
                </button>
              </>
            )}
          </p>
        </section>
      </div>
    </main>
  );
}

function authLabel(user) {
  if (user?.authMethod === 'saml') {
    return `${user.idp || SSO_IDP_NAME} SSO (SAML 2.0)`;
  }
  if (user?.authMethod === 'local') return 'Email & password';
  return 'Unknown';
}

function RequireAuth({ user, loading, children }) {
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function DashboardPage({ user, loading, refreshUser }) {
  const navigate = useNavigate();

  async function logout() {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include'
    });
    await refreshUser();
    navigate('/login', { replace: true });
  }

  return (
    <RequireAuth user={user} loading={loading}>
      <DashboardContent user={user} onLogout={logout} onNavigate={navigate} />
    </RequireAuth>
  );
}

function DashboardContent({ user, onLogout, onNavigate }) {
  const initial = (user.name?.[0] || user.email?.[0] || '?').toUpperCase();
  const isSaml = user.authMethod === 'saml';

  return (
    <div className="app-shell">
      <header className="app-nav">
        <ShelfMerchLogo />
        <nav className="app-nav-links">
          <button type="button" className="nav-link active" onClick={() => onNavigate('/dashboard')}>
            Dashboard
          </button>
          <button type="button" className="nav-link" onClick={() => onNavigate('/shop')}>
            Shop
          </button>
        </nav>
        <button type="button" className="btn-ghost" onClick={onLogout}>
          Sign out
        </button>
      </header>

      <main className="app-main">
        <h1 className="app-title">Dashboard</h1>
        <p className="app-subtitle">Signed in and ready to shop corporate merch.</p>

        <div className="app-cards">
          <article className="app-card app-card--hero">
            <div className="app-avatar">{initial}</div>
            <div>
              <p className="app-card-eyebrow">Signed in</p>
              <h2 className="app-card-name">{user.name || user.email}</h2>
              <p className="app-card-email">{user.email}</p>
              <p className="app-card-meta">{authLabel(user)}</p>
            </div>
          </article>

          <article className="app-card">
            <p className="app-card-eyebrow">Session</p>
            <p className="app-card-stat">Active</p>
          </article>

          <article className="app-card">
            <p className="app-card-eyebrow">Method</p>
            <p className="app-card-stat">{isSaml ? 'SSO' : 'Password'}</p>
          </article>
        </div>

        <div className="cta-row">
          <button type="button" className="btn-pill btn-pill--primary btn-pill--inline" onClick={() => onNavigate('/shop')}>
            Browse products
          </button>
        </div>
      </main>
    </div>
  );
}

function ShopPage({ user, loading, refreshUser }) {
  const navigate = useNavigate();

  async function logout() {
    await fetch(`${API_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    await refreshUser();
    navigate('/login', { replace: true });
  }

  return (
    <RequireAuth user={user} loading={loading}>
      <div className="app-shell">
        <header className="app-nav">
          <ShelfMerchLogo />
          <nav className="app-nav-links">
            <button type="button" className="nav-link" onClick={() => navigate('/dashboard')}>
              Dashboard
            </button>
            <button type="button" className="nav-link active" onClick={() => navigate('/shop')}>
              Shop
            </button>
          </nav>
          <button type="button" className="btn-ghost" onClick={logout}>
            Sign out
          </button>
        </header>

        <main className="app-main">
          <h1 className="app-title">Shop</h1>
          <p className="app-subtitle">
            Welcome{user.name ? `, ${user.name}` : ''}. Browse merch as a {user.idp || SSO_IDP_NAME} employee.
          </p>

          <div className="product-grid">
            {PRODUCTS.map((product) => (
              <article key={product.id} className="product-card">
                <div className="product-thumb" aria-hidden="true" />
                <h2 className="product-name">{product.name}</h2>
                <p className="product-price">${product.price.toFixed(2)}</p>
                <button type="button" className="btn-ghost product-buy">
                  Add to cart
                </button>
              </article>
            ))}
          </div>
        </main>
      </div>
    </RequireAuth>
  );
}

function App() {
  const auth = useCurrentUser();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<AuthPage {...auth} />} />
        <Route path="/dashboard" element={<DashboardPage {...auth} />} />
        <Route path="/shop" element={<ShopPage {...auth} />} />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<App />);

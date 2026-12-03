import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

/* ─── Constants ─────────────────────────────────────────────── */

/* ─── Nav config ─────────────────────────────────────────────── */
const GUEST_NAV = [
  { path: '/issues',      label: 'Issue Feed'  },
  { path: '/noticeboard', label: 'Noticeboard' },
  { path: '/lost-found',  label: 'Lost & Found' },
  { path: '/about',       label: 'About'       },
];

const STUDENT_NAV = [
  { path: '/complaint',   label: 'Report Issue' },
  { path: '/issues',      label: 'Issue Feed'   },
  { path: '/noticeboard', label: 'Noticeboard'  },
  { path: '/lost-found',  label: 'Lost & Found' },
  { path: '/about',       label: 'About'        },
];

/* ─── Component ─────────────────────────────────────────────── */
function Header() {
  const [user,        setUser]        = useState(null);
  const [dropOpen,    setDropOpen]    = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const navigate  = useNavigate();
  const dropRef   = useRef(null);
  const mobileRef = useRef(null);

  /* sync user from localStorage */
  useEffect(() => {
    const sync = () => {
      try {
        const raw = window.localStorage.getItem('resolveXUser');
        setUser(raw ? JSON.parse(raw) : null);
      } catch {
        window.localStorage.removeItem('resolveXUser');
        setUser(null);
      }
    };
    sync();
    window.addEventListener('storage',     sync);
    window.addEventListener('userChanged', sync);
    return () => {
      window.removeEventListener('storage',     sync);
      window.removeEventListener('userChanged', sync);
    };
  }, []);

  /* close dropdowns on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current   && !dropRef.current.contains(e.target))   setDropOpen(false);
      if (mobileRef.current && !mobileRef.current.contains(e.target)) setMobileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* close mobile menu on route change */
  const closeMobile = () => setMobileOpen(false);

  const logout = () => {
    window.localStorage.removeItem('resolveXUser');
    setUser(null);
    setDropOpen(false);
    setMobileOpen(false);
    window.dispatchEvent(new Event('userChanged'));
    navigate('/');
  };

  const roleLabel = '🎓 Student';
  const navItems = !user ? GUEST_NAV : STUDENT_NAV;
  const firstName = (user?.full_name || user?.name || 'User').split(' ')[0];

  return (
    <>
      {/* ── Inline styles (scoped, no external dep) ── */}
      <style>{`
        /* ── Header shell ── */
        .rx-header {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          width: 100%;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 2rem;
          height: 64px;
          background: linear-gradient(115deg, rgba(255,255,255,0.96), rgba(247,250,252,0.92));
          border-bottom: 1px solid rgba(148,163,184,0.22);
          box-shadow: 0 10px 32px rgba(15,23,42,0.07);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
        }
        .rx-header::before {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: -1px;
          height: 2px;
          background: linear-gradient(90deg, #2563eb 0%, #8b5cf6 40%, #14b8a6 72%, transparent 100%);
          opacity: 0.78;
        }

        /* ── Brand ── */
        .rx-brand {
          font-size: 1.35rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.03em;
          flex-shrink: 0;
        }
        .rx-brand span {
          background: linear-gradient(135deg, #2563eb, #7c3aed);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        /* ── Desktop nav ── */
        .rx-nav {
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }
        .rx-nav-link {
          font-size: 0.875rem;
          font-weight: 600;
          color: #475569;
          padding: 0.5rem 0.85rem;
          border-radius: 9999px;
          transition: background 180ms, color 180ms, transform 180ms, box-shadow 180ms;
          white-space: nowrap;
        }
        .rx-nav-link:hover {
          background: linear-gradient(135deg, #eff6ff, #f5f3ff);
          color: #1d4ed8;
          transform: translateY(-1px);
        }
        .rx-nav-link.active {
          background: linear-gradient(135deg, #2563eb, #6657d9);
          color: #fff;
          box-shadow: 0 8px 18px rgba(37,99,235,0.22);
        }

        /* ── Auth buttons (desktop) ── */
        .rx-nav-divider {
          width: 1px;
          height: 22px;
          background: #e2e8f0;
          margin: 0 0.5rem;
        }
        .rx-btn-login {
          font-size: 0.875rem;
          font-weight: 600;
          color: #334155;
          padding: 0.5rem 0.85rem;
          border-radius: 9999px;
          border: 1px solid #cbd5e1;
          transition: border-color 140ms, color 140ms;
        }
        .rx-btn-login:hover { border-color: #94a3b8; color: #0f172a; }

        .rx-btn-signup {
          font-size: 0.875rem;
          font-weight: 700;
          color: #fff;
          padding: 0.5rem 1.1rem;
          border-radius: 9999px;
          background: linear-gradient(135deg, #2563eb, #7c3aed);
          box-shadow: 0 8px 18px rgba(37,99,235,0.18);
          transition: transform 180ms, box-shadow 180ms, filter 180ms;
        }
        .rx-btn-signup:hover  { transform: translateY(-1px); box-shadow: 0 11px 24px rgba(37,99,235,0.24); filter: saturate(1.08); }
        .rx-btn-signup.active { background: #1e40af; }

        /* ── Profile button ── */
        .rx-profile-wrap { position: relative; }

        .rx-profile-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.6rem;
          background: linear-gradient(135deg, #0f172a, #1e293b);
          color: #fff;
          border: none;
          border-radius: 9999px;
          padding: 0.45rem 0.9rem 0.45rem 0.45rem;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 180ms, box-shadow 180ms, filter 180ms;
        }
        .rx-profile-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 10px 22px rgba(15,23,42,0.18);
          filter: saturate(1.04);
        }

        .rx-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #2563eb;
          color: #fff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 800;
          flex-shrink: 0;
          overflow: hidden;
        }
        .rx-avatar img { width: 100%; height: 100%; object-fit: cover; }

        /* ── Dropdown ── */
        .rx-dropdown {
          position: absolute;
          right: 0;
          top: calc(100% + 10px);
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 20px 48px rgba(15,23,42,0.12);
          min-width: 228px;
          overflow: hidden;
          animation: rxDropIn 140ms ease;
        }
        @keyframes rxDropIn {
          from { opacity: 0; transform: translateY(-6px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)    scale(1);    }
        }

        .rx-drop-badge {
          padding: 0.65rem 1rem;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          border-bottom: 1px solid #f1f5f9;
        }
        .rx-drop-badge.admin  { color: #4f46e5; background: rgba(99,102,241,0.06); }
        .rx-drop-badge.student{ color: #059669; background: rgba(5,150,105,0.06);  }

        .rx-drop-item {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          width: 100%;
          padding: 0.75rem 1rem;
          font-size: 0.875rem;
          font-weight: 600;
          color: #0f172a;
          background: transparent;
          border: none;
          border-bottom: 1px solid #f8fafc;
          text-align: left;
          cursor: pointer;
          transition: background 120ms;
        }
        .rx-drop-item:hover { background: #f8fafc; }
        .rx-drop-item.danger { color: #dc2626; }
        .rx-drop-item.danger:hover { background: #fef2f2; }
        .rx-drop-item:last-child { border-bottom: none; }

        /* ── Hamburger (mobile only) ── */
        .rx-hamburger {
          display: none;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 5px;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: transparent;
          border: 1px solid #e2e8f0;
          cursor: pointer;
          transition: background 140ms;
          flex-shrink: 0;
        }
        .rx-hamburger:hover { background: #f1f5f9; }
        .rx-hamburger span {
          display: block;
          width: 18px;
          height: 2px;
          background: #0f172a;
          border-radius: 2px;
          transition: transform 200ms, opacity 200ms;
        }
        .rx-hamburger.open span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
        .rx-hamburger.open span:nth-child(2) { opacity: 0; }
        .rx-hamburger.open span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }

        /* ── Mobile drawer ── */
        .rx-mobile-drawer {
          display: none;
          position: fixed;
          inset: 64px 0 0 0;
          background: rgba(15,23,42,0.4);
          z-index: 99;
          backdrop-filter: blur(2px);
        }
        .rx-mobile-drawer.open { display: block; }

        .rx-mobile-panel {
          position: absolute;
          top: 0;
          right: 0;
          width: min(88vw, 320px);
          height: 100%;
          background: #fff;
          box-shadow: -12px 0 40px rgba(15,23,42,0.12);
          padding: 1.25rem 1rem;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          animation: rxSlideIn 200ms ease;
        }
        @keyframes rxSlideIn {
          from { transform: translateX(100%); }
          to   { transform: translateX(0);    }
        }

        .rx-mobile-section-title {
          font-size: 0.7rem;
          font-weight: 700;
          color: #94a3b8;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 0.75rem 0.5rem 0.25rem;
          margin-top: 0.5rem;
        }

        .rx-mobile-link {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          padding: 0.75rem 0.75rem;
          border-radius: 10px;
          font-size: 0.9rem;
          font-weight: 600;
          color: #334155;
          transition: background 120ms, color 120ms;
        }
        .rx-mobile-link:hover  { background: #f1f5f9; color: #0f172a; }
        .rx-mobile-link.active { background: #eff6ff; color: #2563eb; }

        .rx-mobile-divider {
          height: 1px;
          background: #f1f5f9;
          margin: 0.5rem 0;
        }

        .rx-mobile-user-card {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 12px;
          margin-bottom: 0.5rem;
        }
        .rx-mobile-user-info { display: flex; flex-direction: column; gap: 2px; }
        .rx-mobile-user-name { font-size: 0.9rem; font-weight: 700; color: #0f172a; }
        .rx-mobile-user-role { font-size: 0.72rem; font-weight: 600; color: #64748b; }

        .rx-mobile-btn {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          width: 100%;
          padding: 0.75rem 0.75rem;
          border-radius: 10px;
          font-size: 0.9rem;
          font-weight: 600;
          background: transparent;
          border: none;
          cursor: pointer;
          text-align: left;
          transition: background 120ms;
        }
        .rx-mobile-btn:hover { background: #f1f5f9; }
        .rx-mobile-btn.danger { color: #dc2626; }
        .rx-mobile-btn.danger:hover { background: #fef2f2; }

        .rx-mobile-auth {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          padding: 0 0.25rem;
          margin-top: 0.5rem;
        }
        .rx-mobile-auth-signup {
          display: flex;
          justify-content: center;
          padding: 0.8rem;
          border-radius: 10px;
          background: #2563eb;
          color: #fff;
          font-size: 0.9rem;
          font-weight: 700;
          text-align: center;
          transition: background 140ms;
        }
        .rx-mobile-auth-signup:hover { background: #1d4ed8; }
        .rx-mobile-auth-login {
          display: flex;
          justify-content: center;
          padding: 0.8rem;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          color: #334155;
          font-size: 0.9rem;
          font-weight: 600;
          text-align: center;
          transition: border-color 140ms;
        }
        .rx-mobile-auth-login:hover { border-color: #94a3b8; }

        /* ── Responsive breakpoints ── */
        @media (max-width: 768px) {
          .rx-nav        { display: none; }
          .rx-hamburger  { display: flex; }
          .rx-header     { padding: 0 1rem; }
        }
        @media (min-width: 769px) {
          .rx-mobile-drawer { display: none !important; }
        }
      `}</style>

      {/* ═══════════════════════ HEADER BAR ═══════════════════════ */}
      <header className="rx-header">

        {/* Brand */}
        <NavLink to="/" className="rx-brand">
          Resolve<span>X</span>
        </NavLink>

        {/* ── Desktop nav ── */}
        <nav className="rx-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `rx-nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}

          <div className="rx-nav-divider" />

          {user ? (
            <div className="rx-profile-wrap" ref={dropRef}>
              <button
                type="button"
                className="rx-profile-btn"
                onClick={() => setDropOpen((o) => !o)}
                aria-expanded={dropOpen}
                aria-haspopup="true"
              >
                <span className="rx-avatar">
                  {user.profile_image
                    ? <img src={user.profile_image} alt="avatar" />
                    : firstName.charAt(0).toUpperCase()}
                </span>
                {firstName}
              </button>

              {dropOpen && (
                <div className="rx-dropdown" role="menu">
                  <div className="rx-drop-badge student">
                    {roleLabel}
                  </div>

                  <NavLink
                    to="/profile"
                    className="rx-drop-item"
                    onClick={() => setDropOpen(false)}
                  >
                    👤 Profile Settings
                  </NavLink>

                  <button
                    type="button"
                    className="rx-drop-item danger"
                    onClick={logout}
                  >
                    🚪 Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <NavLink to="/login" className="rx-btn-login">Log in</NavLink>
              <NavLink
                to="/signup"
                className={({ isActive }) => `rx-btn-signup${isActive ? ' active' : ''}`}
              >
                Sign up
              </NavLink>
            </>
          )}
        </nav>

        {/* ── Hamburger (mobile) ── */}
        <button
          type="button"
          className={`rx-hamburger${mobileOpen ? ' open' : ''}`}
          onClick={() => setMobileOpen((o) => !o)}
          aria-expanded={mobileOpen}
          aria-label="Toggle menu"
        >
          <span /><span /><span />
        </button>
      </header>

      <div style={{ height: '64px' }} aria-hidden="true" />

      {/* ═══════════════════════ MOBILE DRAWER ═══════════════════════ */}
      <div
        className={`rx-mobile-drawer${mobileOpen ? ' open' : ''}`}
        onClick={(e) => { if (e.target === e.currentTarget) setMobileOpen(false); }}
        ref={mobileRef}
        aria-hidden={!mobileOpen}
      >
        <div className="rx-mobile-panel">

          {/* User card (if logged in) */}
          {user && (
            <>
              <div className="rx-mobile-user-card">
                <span className="rx-avatar" style={{ width: 40, height: 40, fontSize: '1rem' }}>
                  {user.profile_image
                    ? <img src={user.profile_image} alt="avatar" />
                    : firstName.charAt(0).toUpperCase()}
                </span>
                <div className="rx-mobile-user-info">
                  <span className="rx-mobile-user-name">
                    {user.full_name || user.name || 'User'}
                  </span>
                  <span className="rx-mobile-user-role">{roleLabel}</span>
                </div>
              </div>
              <div className="rx-mobile-divider" />
            </>
          )}

          {/* Navigation links */}
          <div className="rx-mobile-section-title">Navigation</div>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `rx-mobile-link${isActive ? ' active' : ''}`}
              onClick={closeMobile}
            >
              {item.label}
            </NavLink>
          ))}

          {/* Account section (logged in) */}
          {user && (
            <>
              <div className="rx-mobile-divider" />
              <div className="rx-mobile-section-title">Account</div>

              <NavLink to="/profile" className="rx-mobile-link" onClick={closeMobile}>
                👤 Profile Settings
              </NavLink>

              <div className="rx-mobile-divider" />
              <button
                type="button"
                className="rx-mobile-btn danger"
                onClick={logout}
              >
                🚪 Log out
              </button>
            </>
          )}

          {/* Auth buttons (guest) */}
          {!user && (
            <>
              <div className="rx-mobile-divider" />
              <div className="rx-mobile-auth">
                <NavLink to="/signup" className="rx-mobile-auth-signup" onClick={closeMobile}>
                  Sign up — it's free
                </NavLink>
                <NavLink to="/login" className="rx-mobile-auth-login" onClick={closeMobile}>
                  Log in
                </NavLink>
              </div>
            </>
          )}

        </div>
      </div>
    </>
  );
}

export default Header;

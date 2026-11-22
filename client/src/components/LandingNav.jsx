import { Link } from 'react-router-dom';

/**
 * Top bar for the public landing page only. Login and register keep GuestHeader,
 * so the landing page's sign-in buttons never show up on the forms they point to.
 */
export default function LandingNav() {
  return (
    <header className="lp-nav">
      <div className="lp-nav__inner">
        <Link to="/" className="wordmark lp-nav__brand" aria-label="Gapcheck, beranda">
          <span className="wordmark__mark" />gapcheck
        </Link>
        <nav className="lp-nav__actions" aria-label="Akun">
          <Link className="btn btn--ghost" to="/login">Masuk</Link>
          <Link className="btn" to="/register">Daftar</Link>
        </nav>
      </div>
    </header>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from '../api/authApi';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { saveAuth } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const data = await loginUser({ email, password });
      saveAuth(data.token, data.user);
      navigate('/dashboard');
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-layout glass-panel">
        <aside className="auth-brand-panel">
          <BrandLogo variant="light" showTagline />

          <div className="auth-panel-copy">
            <h1>Track each day with calm clarity.</h1>
            <p>
              Record your four daily readings in seconds and stay on top of daily,
              month-to-date, and monthly summaries.
            </p>
          </div>

          <ul className="auth-benefits">
            <li>
              <span className="benefit-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
              </span>
              <span>4 daily readings</span>
            </li>
            <li>
              <span className="benefit-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="18" x="3" y="4" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </span>
              <span>Clear daily reports</span>
            </li>
            <li>
              <span className="benefit-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v18h18" />
                  <path d="m7 14 4-4 4 3 5-6" />
                </svg>
              </span>
              <span>Monthly trends</span>
            </li>
          </ul>
        </aside>

        <section className="auth-card-panel" aria-labelledby="login-title">
          <div className="auth-card-inner">
            <h2 id="login-title">Welcome back</h2>
            <p className="subtitle">Sign in to view your dashboard and daily readings.</p>

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="form-group">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>

              {errorMessage && (
                <p className="feedback feedback-error" role="alert">
                  {errorMessage}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <span className="spinner spinner-sm spinner-light" aria-hidden="true" />
                    <span>Logging in...</span>
                  </>
                ) : (
                  'Log in'
                )}
              </button>
            </form>

            <p className="auth-footer">
              Don&apos;t have an account? <Link to="/register">Create one</Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

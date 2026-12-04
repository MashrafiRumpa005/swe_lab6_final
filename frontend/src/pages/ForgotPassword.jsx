import { Link } from 'react-router-dom';

function ForgotPassword() {
  return (
    <section className="page-panel overview-page">
      <div className="section-header">
        <h1>Reset your password</h1>
        <p>Enter the email associated with your account and we'll send reset instructions.</p>
      </div>
      <form className="auth-card" style={{ maxWidth: 540, marginTop: 20 }}>
        <label>
          <span>Email address</span>
          <input type="email" name="email" placeholder="you@ruet.ac.bd" required style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)', width: '100%' }} />
        </label>
        <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
          <button type="submit" className="button">Send reset email</button>
          <Link to="/login" className="button button-secondary">Back to sign in</Link>
        </div>
      </form>
    </section>
  );
}

export default ForgotPassword;

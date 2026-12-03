import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { campusApi } from '../lib/campusFacade';

function Login() {
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setCredentials((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: '', message: '' });
    setIsSubmitting(true);

    try {
      const result = await campusApi.auth.login(credentials);

      const userData = result.user;
      localStorage.setItem('resolveXUser', JSON.stringify(userData));
      window.dispatchEvent(new Event('userChanged'));
      setStatus({ type: 'success', message: `Welcome back, ${userData.full_name ? userData.full_name.split(' ')[0] : 'User'}!` });
      navigate('/issues');
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page min-h-screen flex">
      <div className="login-left-section">
        <div className="login-card">
          <div className="login-text">
            <div className="heading">Sign in to ResolveX</div>
            <div className="sub-heading">
              Access your account and track campus issue progress.
            </div>
          </div>
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-info">
              <div className="email-text">Email</div>
              <input
                className="email-textbox"
                type="email"
                name="email"
                value={credentials.email}
                onChange={handleChange}
                placeholder="you@ruet.ac.bd"
                required
              />
              <div className="password-text">Password</div>
              <input
                className="password-textbox"
                type="password"
                name="password"
                value={credentials.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
              />
            </div>
            <button className="login-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Log in'}
            </button>
          </form>

          {status.message && (
            <div className={`form-status ${status.type}`}>{status.message}</div>
          )}

          <div>
            <Link className="forgot-password" to="/forgot-password">Forgot password?</Link>
          </div>
          <div className="donot-have-account">
            Don&apos;t have an account? <span><Link className="signup-link" to="/signup">Sign up</Link></span>
          </div>
        </div>
      </div>

      <div className="login-right-section">
        <img src="/assets/images/LoginPicture.jpeg" alt="login imagery" />
      </div>
    </div>
  );
}

export default Login;

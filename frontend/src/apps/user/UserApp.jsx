import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ProtectedRoute from '../../components/ProtectedRoute';
import { getStoredUser } from '../../lib/roles';
import Home from '../../pages/Home';
import About from '../../pages/About';
import ComplaintPage from '../../pages/ComplaintPage';
import IssueFeed from '../../pages/IssueFeed';
import Noticeboard from '../../pages/Noticeboard';
import LostFound from '../../pages/LostFound';
import Profile from '../../pages/Profile';
import ForgotPassword from '../../pages/ForgotPassword';
import Login from '../../pages/Login';
import LoginProxy from '../../pages/LoginProxy';
import Signup from '../../pages/Signup';

function UserApp() {
  useEffect(() => {
    const storedUser = getStoredUser();
  }, []);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Header panel="user" />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/issues" element={<IssueFeed />} />
            <Route path="/noticeboard" element={<Noticeboard />} />
            <Route path="/lost-found" element={<LostFound />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/login" element={<Login />} />
            <Route path="/login-proxy" element={<LoginProxy />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/complaint" element={<ProtectedRoute element={<ComplaintPage />} />} />
            <Route path="/profile" element={<ProtectedRoute element={<Profile />} />} />
            <Route path="*" element={<div className="page-panel" style={{ paddingTop: '6rem', textAlign: 'center' }}><h2>404</h2><p>Page not found.</p></div>} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default UserApp;

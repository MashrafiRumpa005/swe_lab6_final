import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { campusApi } from '../lib/campusFacade';

function Signup() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm: '',
    roll: '',
    session: '',
    department: 'CSE',
    hall_name: 'Suhrawardy Hall',
    gender: 'Male',
    phone: '',
    profile_image: '',
  });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setStatus({ type: 'error', message: 'Image size should be less than 2MB.' });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setForm((current) => ({ ...current, profile_image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: '', message: '' });

    if (form.password !== form.confirm) {
      setStatus({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await campusApi.auth.signup({
          full_name: form.full_name,
          email: form.email,
          password: form.password,
          roll: form.roll || null,
          session: form.session || null,
          department: form.department,
          hall_name: form.hall_name,
          gender: form.gender,
          phone: form.phone || null,
          profile_image: form.profile_image || null,
      });

      const userData = result.user;
      localStorage.setItem('resolveXUser', JSON.stringify(userData));
      window.dispatchEvent(new Event('userChanged'));
      setStatus({ type: 'success', message: `Account created – welcome, ${userData.full_name.split(' ')[0]}!` });
      setForm({
        full_name: '',
        email: '',
        password: '',
        confirm: '',
        roll: '',
        session: '',
        department: 'CSE',
        hall_name: 'Suhrawardy Hall',
        gender: 'Male',
        phone: '',
        profile_image: '',
      });
      navigate('/issues');
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page min-h-screen flex">
      <div className="login-left-section !flex-[1.8] !justify-center !py-12">
        <div className="login-card !max-w-[750px] px-4">
          <div className="login-text">
            <div className="heading">Create your ResolveX account</div>
            <div className="sub-heading">Register to submit reports and track campus issues.</div>
          </div>
          <form className="login-form mt-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              
              {/* Full Name */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Full Name *</label>
                <input
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required
                />
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Email *</label>
                <input
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@ruet.ac.bd"
                  required
                />
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Password *</label>
                <input
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  required
                />
              </div>

              {/* Confirm Password */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Confirm Password *</label>
                <input
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  type="password"
                  name="confirm"
                  value={form.confirm}
                  onChange={handleChange}
                  placeholder="Repeat your password"
                  required
                />
              </div>

              {/* Roll */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Student Roll</label>
                <input
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  type="text"
                  name="roll"
                  value={form.roll}
                  onChange={handleChange}
                  placeholder="e.g. 2203109"
                />
              </div>

              {/* Session */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Session</label>
                <input
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  type="text"
                  name="session"
                  value={form.session}
                  onChange={handleChange}
                  placeholder="e.g. 2021-22"
                />
              </div>

              {/* Department */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Department</label>
                <select
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                >
                  <option value="CSE">CSE</option>
                  <option value="EEE">EEE</option>
                  <option value="ME">ME</option>
                  <option value="CE">CE</option>
                  <option value="ETE">ETE</option>
                  <option value="ECE">ECE</option>
                  <option value="MTE">MTE</option>
                  <option value="URP">URP</option>
                  <option value="ARCH">ARCH</option>
                </select>
              </div>

              {/* Hall Name */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Residential Hall</label>
                <select
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  name="hall_name"
                  value={form.hall_name}
                  onChange={handleChange}
                >
                  <option value="Suhrawardy Hall">Suhrawardy Hall</option>
                  <option value="Sher-e-Bangla Hall">Sher-e-Bangla Hall</option>
                  <option value="Bangabandhu Hall">Bangabandhu Hall</option>
                  <option value="Lalon Shah Hall">Lalon Shah Hall</option>
                  <option value="Zia Hall">Zia Hall</option>
                  <option value="Tin Shed Hall">Tin Shed Hall</option>
                  <option value="Rokeya Hall">Rokeya Hall</option>
                  <option value="Deshratna Sheikh Hasina Hall">Deshratna Sheikh Hasina Hall</option>
                </select>
              </div>

              {/* Gender */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Gender</label>
                <select
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Phone */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700">Phone</label>
                <input
                  className="rounded-xl px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  type="text"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="e.g. 01712345678"
                />
              </div>

              {/* Profile Image (File selector) */}
              <div className="flex flex-col gap-1 md:col-span-2">
                <label className="text-sm font-bold text-gray-700">Profile Image</label>
                <div className="flex items-center gap-4">
                  {form.profile_image ? (
                    <img
                      src={form.profile_image}
                      alt="Profile preview"
                      className="w-14 h-14 rounded-full object-cover border-2 border-blue-500 shadow-md"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-xs">
                      No Image
                    </div>
                  )}
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                </div>
              </div>

            </div>

            <button className="login-button mt-6 w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          {status.message && (
            <div className={`form-status ${status.type} mt-4 p-3 rounded-xl text-center text-sm font-semibold border ${
              status.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}>
              {status.message}
            </div>
          )}

          <p className="login-link mt-4 text-center">
            Already have an account? <Link to="/login" className="text-blue-600 font-bold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>

      <div className="login-right-section !hidden lg:!block">
        <img src="/assets/images/LoginPicture.jpeg" alt="signup visual" className="h-full object-cover" />
      </div>
    </div>
  );
}

export default Signup;

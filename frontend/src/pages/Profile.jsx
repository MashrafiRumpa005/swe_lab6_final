import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { campusApi } from '../lib/campusFacade';

const EMPTY_FORM = {
  full_name: '',
  session: '',
  department: '',
  hall_name: '',
  gender: '',
  phone: '',
  profile_image: '',
};

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');
const normalizeOptional = (value) => normalizeText(value);
const normalizeImage = (value) => (typeof value === 'string' ? value : '');
const getStoredUser = () => {
  try {
    const stored = window.localStorage.getItem('resolveXUser');
    return stored ? JSON.parse(stored) : null;
  } catch {
    window.localStorage.removeItem('resolveXUser');
    return null;
  }
};

const formFromUser = (userData = {}) => ({
  full_name: normalizeText(userData.full_name || userData.name),
  session: normalizeOptional(userData.session),
  department: normalizeOptional(userData.department),
  hall_name: normalizeOptional(userData.hall_name),
  gender: normalizeOptional(userData.gender),
  phone: normalizeOptional(userData.phone),
  profile_image: normalizeImage(userData.profile_image),
});

function Profile() {
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const navigate = useNavigate();

  useEffect(() => {
    const syncUser = () => {
      const parsedUser = getStoredUser();
      setUser(parsedUser);
      if (parsedUser) {
        setForm(formFromUser(parsedUser));
      }
    };

    syncUser();
    window.addEventListener('storage', syncUser);
    window.addEventListener('userChanged', syncUser);
    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('userChanged', syncUser);
    };
  }, []);

  const resetFormFromUser = (userData) => {
    setForm(formFromUser(userData));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatus({ type: 'error', message: 'Please choose a valid image file.' });
      event.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setStatus({ type: 'error', message: 'Profile image must be 2MB or smaller.' });
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, profile_image: reader.result }));
      setStatus({ type: '', message: '' });
    };
    reader.onerror = () => {
      setStatus({ type: 'error', message: 'Failed to read selected image.' });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setForm((current) => ({ ...current, profile_image: '' }));
    setStatus({ type: '', message: '' });
  };

  const handleCancel = () => {
    if (!user) return;
    resetFormFromUser(user);
    setIsEditing(false);
    setStatus({ type: '', message: '' });
  };

  const handleStartEdit = () => {
    if (!user) return;
    resetFormFromUser(user);
    setStatus({ type: '', message: '' });
    setIsEditing(true);
  };

  const buildPayload = () => {
    const normalized = {
      full_name: normalizeText(form.full_name),
      session: normalizeOptional(form.session),
      department: normalizeOptional(form.department),
      hall_name: normalizeOptional(form.hall_name),
      gender: normalizeOptional(form.gender),
      phone: normalizeOptional(form.phone),
      profile_image: normalizeImage(form.profile_image),
    };

    return Object.fromEntries(
      Object.entries(normalized).map(([key, value]) => [key, value === '' ? null : value])
    );
  };

  const hasProfileChanges = () => {
    if (!user) return false;
    const userForm = formFromUser(user);

    return (
      normalizeText(form.full_name) !== userForm.full_name ||
      normalizeOptional(form.session) !== userForm.session ||
      normalizeOptional(form.department) !== userForm.department ||
      normalizeOptional(form.hall_name) !== userForm.hall_name ||
      normalizeOptional(form.gender) !== userForm.gender ||
      normalizeOptional(form.phone) !== userForm.phone ||
      normalizeImage(form.profile_image) !== userForm.profile_image
    );
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!user) return;

    if (!hasProfileChanges()) {
      setStatus({ type: 'info', message: 'No changes detected.' });
      return;
    }

    if (!normalizeText(form.full_name)) {
      setStatus({ type: 'error', message: 'Full name cannot be empty.' });
      return;
    }

    setIsSaving(true);
    setStatus({ type: '', message: '' });

    try {
      const result = await campusApi.auth.updateProfile(user, buildPayload());

      setUser(result.user);
      resetFormFromUser(result.user);
      localStorage.setItem('resolveXUser', JSON.stringify(result.user));
      window.dispatchEvent(new Event('userChanged'));
      setIsEditing(false);
      setStatus({ type: 'success', message: 'Profile updated successfully.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Failed to update profile.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('resolveXUser');
    window.dispatchEvent(new Event('userChanged'));
    navigate('/');
  };

  if (!user) {
    return (
      <section className="page-panel overview-page pt-24 pb-12">
        <div className="section-header">
          <h1>Profile settings</h1>
          <p>Sign in to view and manage your profile details.</p>
        </div>
        <div className="profile-empty">
          <p>You are not signed in.</p>
          <Link className="button button-secondary" to="/login">
            Sign in now
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-panel overview-page pt-24 pb-12">
      <div className="section-header">
        <h1>Profile settings</h1>
        <p>Edit your profile information. Email and roll are fixed and cannot be changed.</p>
      </div>
      <div className="profile-panel">
        <div className="profile-card">
          <div className="profile-card-header">
            {form.profile_image ? (
              <img
                src={form.profile_image}
                className="profile-avatar-image"
                alt="Profile"
              />
            ) : (
              <div className="profile-avatar-large">👤</div>
            )}
            <div className="profile-headings">
              <h2 className="profile-name">{form.full_name || user.full_name || user.name}</h2>
              <p className="profile-email">{user.email}</p>
            </div>
          </div>

          {status.message && (
            <div className={`profile-status ${status.type || 'info'}`}>
              {status.message}
            </div>
          )}

          <form onSubmit={handleSave} className="profile-form">
            <div className="profile-detail-row">
              <span className="profile-label">Full name</span>
              {isEditing ? (
                <input
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                  className="profile-input"
                />
              ) : (
                <strong className="profile-value">{user.full_name || user.name}</strong>
              )}
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Email <em className="profile-fixed-note">(fixed)</em></span>
              <strong className="profile-value">{user.email}</strong>
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Student Roll <em className="profile-fixed-note">(fixed)</em></span>
              <strong className="profile-value">{user.roll || 'Not set'}</strong>
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Session</span>
              {isEditing ? (
                <input
                  type="text"
                  name="session"
                  value={form.session}
                  onChange={handleChange}
                  placeholder="e.g. 2021-22"
                  className="profile-input"
                />
              ) : (
                <strong className="profile-value">{user.session || 'Not set'}</strong>
              )}
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Department</span>
              {isEditing ? (
                <input
                  type="text"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="e.g. Computer Science"
                  className="profile-input"
                />
              ) : (
                <strong className="profile-value">{user.department || 'Not set'}</strong>
              )}
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Residential Hall</span>
              {isEditing ? (
                <input
                  type="text"
                  name="hall_name"
                  value={form.hall_name}
                  onChange={handleChange}
                  placeholder="e.g. Shahid Hall"
                  className="profile-input"
                />
              ) : (
                <strong className="profile-value">{user.hall_name || 'Not set'}</strong>
              )}
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Gender</span>
              {isEditing ? (
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="profile-input profile-select"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              ) : (
                <strong className="profile-value">{user.gender || 'Not set'}</strong>
              )}
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Phone Number</span>
              {isEditing ? (
                <input
                  type="text"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  className="profile-input"
                />
              ) : (
                <strong className="profile-value">{user.phone || 'Not set'}</strong>
              )}
            </div>

            <div className="profile-detail-row">
              <span className="profile-label">Account type</span>
              <strong className="profile-value">Student</strong>
            </div>

            {isEditing && (
              <div className="profile-detail-row">
                <span className="profile-label">Profile image</span>
                <div className="profile-image-controls">
                  <input type="file" accept="image/*" onChange={handleImageChange} className="profile-file" />
                  {form.profile_image && (
                    <button type="button" className="profile-link-action" onClick={handleRemoveImage}>
                      Remove image
                    </button>
                  )}
                </div>
              </div>
            )}


            <div className="profile-actions">
              {isEditing ? (
                <>
                  <button type="submit" className="profile-action profile-action-primary" disabled={isSaving}>
                    {isSaving ? 'Saving…' : 'Save changes'}
                  </button>
                  <button type="button" className="profile-action profile-action-secondary" onClick={handleCancel} disabled={isSaving}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" className="profile-action profile-action-primary" onClick={handleStartEdit}>
                  Edit profile
                </button>
              )}
            </div>
          </form>

          <button type="button" className="profile-action profile-action-danger profile-action-full" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </section>
  );
}

export default Profile;

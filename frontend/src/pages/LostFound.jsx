import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { campusApi } from '../lib/campusFacade';
import { apiFetchJson } from '../lib/api';
import '../styles/lost_found.css';

const EMPTY_FORM = {
  type: 'Lost',
  title: '',
  description: '',
  category: 'General',
  location: '',
  contactOption: 'In-app claim',
  contactDetail: '',
};

function LostFound() {
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', message: '' });
  const [filters, setFilters] = useState({ type: 'all', status: 'all', mine: false, q: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [claimingItem, setClaimingItem] = useState(null);
  const [claimMessage, setClaimMessage] = useState('');
  const [ready, setReady] = useState(false);
  const [imageLightbox, setImageLightbox] = useState(null);
  const fileRef = useRef(null);

  const isAdminPanel = false;
  const isAdmin = false;
  const canModerate = false;
  const canPostOrClaim = !!user;

  useEffect(() => {
    const stored = window.localStorage.getItem('resolveXUser');
    const currentUser = stored ? JSON.parse(stored) : null;
    setUser(currentUser);
    setReady(true);
  }, []);

  const headersFor = (currentUser = user, json = false) => {
    const headers = json ? { 'Content-Type': 'application/json' } : {};
    if (currentUser) {
      headers['x-user-id'] = currentUser.id.toString();
      headers['x-user-role'] = currentUser.role;
    }
    return headers;
  };

  const fetchItems = async (currentUser = user) => {
    setLoading(true);
    setNotice({ type: '', message: '' });
    try {
      const params = new URLSearchParams({
        type: filters.type,
        status: filters.status,
        mine: filters.mine ? 'true' : 'false',
        q: filters.q,
      });
      const data = await campusApi.lostFound.list(currentUser, params);
      setItems(data.items || []);
    } catch (err) {
      setNotice({ type: 'error', message: err.message || 'Unable to load lost and found posts.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!ready) return;
    fetchItems(user);
  }, [ready, user, filters.type, filters.status, filters.mine]);

  useEffect(() => {
    if (!imageLightbox) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setImageLightbox(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [imageLightbox]);

  const stats = useMemo(() => ({
    approved: items.filter((item) => item.status === 'Approved').length,
    pending: items.filter((item) => item.status === 'Pending').length,
    lost: items.filter((item) => item.type === 'Lost').length,
    found: items.filter((item) => item.type === 'Found').length,
  }), [items]);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setNotice({ type: 'error', message: 'Please attach a valid image file.' });
      event.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setNotice({ type: 'error', message: 'Image size must be under 10 MB.' });
      event.target.value = '';
      return;
    }

    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview({ file, url: URL.createObjectURL(file), name: file.name });
  };

  const fileToDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Unable to read selected image.'));
    reader.readAsDataURL(file);
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canPostOrClaim) {
      setNotice({ type: 'error', message: 'Please sign in to post a lost or found item.' });
      return;
    }

    setSubmitting(true);
    setNotice({ type: '', message: '' });

    try {
      const images = preview?.file ? [await fileToDataUrl(preview.file)] : [];
      const data = await campusApi.lostFound.create(user, { ...form, images });

      setItems((prev) => [data.item, ...prev]);
      setForm(EMPTY_FORM);
      if (preview?.url) URL.revokeObjectURL(preview.url);
      setPreview(null);
      if (fileRef.current) fileRef.current.value = '';
      setNotice({ type: 'success', message: 'Post published successfully.' });
    } catch (err) {
      setNotice({ type: 'error', message: err.message || 'Unable to submit post.' });
    } finally {
      setSubmitting(false);
    }
  };

  const updateItem = (updated) => {
    setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleModeration = async (item, status) => {
    try {
      const data = await apiFetchJson(`/api/lost-found/${item.id}/moderation`, {
        method: 'PATCH',
        headers: headersFor(user, true),
        body: JSON.stringify({ status }),
      });
      updateItem(data.item);
      setNotice({ type: 'success', message: data.message });
    } catch (err) {
      setNotice({ type: 'error', message: err.message });
    }
  };

  const handleResolution = async (item, resolution) => {
    try {
      const data = await campusApi.lostFound.resolve(user, item.id, resolution);
      updateItem(data.item);
      setNotice({ type: 'success', message: data.message });
    } catch (err) {
      setNotice({ type: 'error', message: err.message });
    }
  };

  const submitClaim = async (event) => {
    event.preventDefault();
    if (!claimingItem) return;

    try {
      await campusApi.lostFound.claim(user, claimingItem.id, claimMessage);
      setClaimingItem(null);
      setClaimMessage('');
      setNotice({ type: 'success', message: 'Claim request submitted successfully.' });
      fetchItems(user);
    } catch (err) {
      setNotice({ type: 'error', message: err.message });
    }
  };

  const updateClaim = async (claimId, status) => {
    try {
      const data = await apiFetchJson(`/api/lost-found/claims/${claimId}/status`, {
        method: 'PATCH',
        headers: headersFor(user, true),
        body: JSON.stringify({ status }),
      });
      setNotice({ type: 'success', message: data.message });
      fetchItems(user);
    } catch (err) {
      setNotice({ type: 'error', message: err.message });
    }
  };

  const getRelativeTime = (dateStr) => {
    const date = new Date(dateStr);
    const hours = Math.floor((Date.now() - date.getTime()) / 3600000);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return days === 1 ? 'Yesterday' : `${days}d ago`;
  };

  const canClose = (item) => user && ((canModerate && item.status !== 'Pending') || (!isAdminPanel && item.authorId === user.id));

  return (
    <div className="lf-page">
      <section className="lf-shell">
        <div className="lf-header">
          <div>
            <span className="lf-kicker">Campus life support</span>
            <h1>{isAdminPanel ? 'Lost & Found Review' : 'Lost & Found'}</h1>
            <p>
              {isAdminPanel
                ? 'Review lost and found posts and close returned-item records.'
                : 'Post missing belongings and report found items to the campus community.'}
            </p>
          </div>
          <div className="lf-stat-strip">
            <div><strong>{stats.lost}</strong><span>Lost</span></div>
            <div><strong>{stats.found}</strong><span>Found</span></div>
            <div><strong>{stats.pending}</strong><span>Pending</span></div>
            <div><strong>{stats.approved}</strong><span>Public</span></div>
          </div>
        </div>

        {notice.message && (
          <div className={`lf-alert ${notice.type}`}>{notice.message}</div>
        )}

        <div className="lf-layout">
          <aside className="lf-form-panel">
            <div className="lf-panel-title">{isAdminPanel ? 'Admin Review' : 'Create Post'}</div>
            {isAdminPanel ? (
              <div className="lf-auth-box">
                <p>Review pending posts, approve verified items, and manage claim requests from the board.</p>
              </div>
            ) : !user ? (
              <div className="lf-auth-box">
                <p>Students must sign in before posting or claiming items.</p>
                <Link to="/login">Sign in</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="lf-form">
                <div className="lf-segment">
                  {['Lost', 'Found'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={form.type === type ? 'active' : ''}
                      onClick={() => setForm((prev) => ({ ...prev, type }))}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                <label>
                  Item title
                  <input
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Lost wallet near cafeteria"
                    required
                  />
                </label>

                <div className="lf-two">
                  <label>
                    Category
                    <select value={form.category} onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}>
                      <option>General</option>
                      <option>Electronics</option>
                      <option>Documents</option>
                      <option>Wallet / Money</option>
                      <option>Books</option>
                      <option>ID Card</option>
                      <option>Keys</option>
                    </select>
                  </label>
                  <label>
                    Location
                    <input
                      value={form.location}
                      onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                      placeholder="CSE lab"
                      required
                    />
                  </label>
                </div>

                <label>
                  Details
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe color, brand, time, identifying marks, or where it was found."
                    rows={4}
                    required
                  />
                </label>

                <div className="lf-two">
                  <label>
                    Contact option
                    <select value={form.contactOption} onChange={(e) => setForm((prev) => ({ ...prev, contactOption: e.target.value }))}>
                      <option>In-app claim</option>
                      <option>Phone</option>
                      <option>Email</option>
                      <option>Department office</option>
                    </select>
                  </label>
                  <label>
                    Contact detail
                    <input
                      value={form.contactDetail}
                      onChange={(e) => setForm((prev) => ({ ...prev, contactDetail: e.target.value }))}
                      placeholder="Optional"
                    />
                  </label>
                </div>

                <label>
                  Item image
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleImageChange} />
                </label>
                {preview && (
                  <div className="lf-preview">
                    <img src={preview.url} alt={preview.name} />
                    <button type="button" onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }}>Remove</button>
                  </div>
                )}

                <button className="lf-submit" type="submit" disabled={submitting}>
                  {submitting ? 'Publishing...' : 'Publish Post'}
                </button>
              </form>
            )}
          </aside>

          <main className="lf-board">
            <div className="lf-toolbar">
              <div className="lf-search">
                <input
                  value={filters.q}
                  onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === 'Enter') fetchItems(user); }}
                  placeholder="Search item, location, or category"
                />
                <button type="button" onClick={() => fetchItems(user)}>Search</button>
              </div>
              <select value={filters.type} onChange={(e) => setFilters((prev) => ({ ...prev, type: e.target.value }))}>
                <option value="all">All types</option>
                <option value="Lost">Lost</option>
                <option value="Found">Found</option>
              </select>
              {canModerate && (
                <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}>
                  <option value="all">All status</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              )}
              {!isAdminPanel && user && (
                <label className="lf-mine">
                  <input
                    type="checkbox"
                    checked={filters.mine}
                    onChange={(e) => setFilters((prev) => ({ ...prev, mine: e.target.checked }))}
                  />
                  My posts
                </label>
              )}
            </div>

            {loading ? (
              <div className="lf-state">Loading lost and found posts...</div>
            ) : items.length === 0 ? (
              <div className="lf-state">No posts match this view.</div>
            ) : (
              <div className="lf-grid">
                {items.map((item) => {
                  const image = item.images?.[0];
                  const viewerClaim = item.viewerClaim;
                  return (
                    <article className="lf-card" key={item.id}>
                      <div className="lf-card-body">
                        <div className="lf-meta">{item.category} · {item.location} · {getRelativeTime(item.createdAt)}</div>
                        <h2>{item.title}</h2>
                        <p>{item.description}</p>

                        <div className="lf-info">
                          <span>Posted by <strong>{item.author?.full_name || 'Student'}</strong></span>
                          <span>Contact <strong>{item.contactOption}</strong></span>
                          {item.contactDetail && <span>Detail <strong>{item.contactDetail}</strong></span>}
                          <span>Claims <strong>{item.claimCount || 0}</strong></span>
                        </div>

                        {image && (
                          <button
                            type="button"
                            className="lf-card-media"
                            onClick={() => setImageLightbox({ src: image, title: item.title })}
                            title="View full image"
                          >
                            <img src={image} alt={item.title} />
                            <span>Click to view full image</span>
                          </button>
                        )}

                        <div className="lf-post-labels lf-post-labels-bottom">
                          <span className={`lf-type ${item.type.toLowerCase()}`}>{item.type}</span>
                          <span className={`lf-status ${item.status.toLowerCase()}`}>{item.status}</span>
                          {item.resolution !== 'Open' && <span className="lf-chip done">{item.resolution}</span>}
                        </div>

                        {item.status === 'Rejected' && item.adminNote && (
                          <div className="lf-note">Admin note: {item.adminNote}</div>
                        )}

                        {item.claims?.length > 0 && (canModerate || item.authorId === user?.id) && (
                          <div className="lf-claims">
                            <strong>Claim requests</strong>
                            {item.claims.map((claim) => (
                              <div className="lf-claim" key={claim.id}>
                                <div>
                                  <span>{claim.requester?.full_name || 'Student'} · {claim.status}</span>
                                  <p>{claim.message}</p>
                                </div>
                                {canModerate && claim.status === 'Pending' && (
                                  <div className="lf-claim-actions">
                                    <button type="button" onClick={() => updateClaim(claim.id, 'Accepted')}>Accept</button>
                                    <button type="button" onClick={() => updateClaim(claim.id, 'Rejected')}>Reject</button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="lf-actions">
                          {canModerate && item.status === 'Pending' && (
                            <>
                              <button type="button" onClick={() => handleModeration(item, 'Approved')}>Approve</button>
                              <button type="button" className="danger" onClick={() => handleModeration(item, 'Rejected')}>Reject</button>
                            </>
                          )}
                          {canPostOrClaim && item.status === 'Approved' && item.authorId !== user.id && !viewerClaim && item.resolution === 'Open' && (
                            <button type="button" onClick={() => setClaimingItem(item)}>Claim Item</button>
                          )}
                          {viewerClaim && <span className="lf-chip">Claim {viewerClaim.status}</span>}
                          {canClose(item) && item.resolution === 'Open' && (
                            <button type="button" className="quiet" onClick={() => handleResolution(item, item.type === 'Lost' ? 'Closed' : 'Returned')}>
                              Mark {item.type === 'Lost' ? 'Closed' : 'Returned'}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </section>

      {claimingItem && (
        <div className="lf-modal-backdrop" onClick={() => setClaimingItem(null)}>
          <form className="lf-modal" onSubmit={submitClaim} onClick={(e) => e.stopPropagation()}>
            <h2>Claim request</h2>
            <p>Share details only the owner would know when submitting a claim.</p>
            <textarea
              value={claimMessage}
              onChange={(e) => setClaimMessage(e.target.value)}
              placeholder="Example: This calculator has my roll written inside the cover..."
              rows={5}
              required
            />
            <div className="lf-modal-actions">
              <button type="button" onClick={() => setClaimingItem(null)}>Cancel</button>
              <button type="submit">Send Claim</button>
            </div>
          </form>
        </div>
      )}

      {imageLightbox && (
        <div className="lf-image-lightbox" onClick={() => setImageLightbox(null)}>
          <div className="lf-image-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lf-image-close" onClick={() => setImageLightbox(null)}>Close</button>
            <img src={imageLightbox.src} alt={imageLightbox.title} />
            <div className="lf-image-caption">{imageLightbox.title}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LostFound;

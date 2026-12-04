import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/issue_feed.css';
import { campusApi } from '../lib/campusFacade';
import { apiFetchJson } from '../lib/api';

function IssueFeed() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [issues, setIssues] = useState([]);
  const [filteredIssues, setFilteredIssues] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedNotice, setFeedNotice] = useState({ type: '', message: '' });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [sortBy, setSortBy] = useState('newest');

  // expandedComments: issueId -> bool
  const [expandedComments, setExpandedComments] = useState({});
  // commentInputs: issueId -> string
  const [commentInputs, setCommentInputs] = useState({});
  // submittingComment: issueId -> bool
  const [submittingComment, setSubmittingComment] = useState({});
  const [deletingIssue, setDeletingIssue] = useState({});
  const [updatingStatus, setUpdatingStatus] = useState({});
  const [openMenuId, setOpenMenuId] = useState(null);
  const [editingIssueId, setEditingIssueId] = useState(null);
  const [savingIssue, setSavingIssue] = useState({});
  const [editForm, setEditForm] = useState({
    title: '',
    category: '',
    location: '',
    description: '',
    privacy: 'Private',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [messageTarget, setMessageTarget] = useState(null);
  const [adminMessage, setAdminMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState({});
  // lightbox state
  const [lightbox, setLightbox] = useState(null); // { images: [], index: 0 }
  const menuRef = useRef(null);

  const categories = ['Electrical', 'Water', 'Internet', 'Classroom', 'Hostel', 'Technical', 'IT'];
  const isAdminPanel = false;
  const isAdmin = false;
  const canManageIssues = false;
  const canEngageWithIssues = !!user;
  const statusOptions = ['Pending', 'In Progress', 'Resolved'];

  const headersForUser = (currentUser, json = false) => {
    const headers = {};
    if (currentUser) {
      headers['x-user-id'] = currentUser.id.toString();
      headers['x-user-role'] = currentUser.role;
    }
    if (json) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  };

  const showFeedNotice = (type, message) => {
    setFeedNotice({ type, message });
    window.clearTimeout(showFeedNotice.timeoutId);
    showFeedNotice.timeoutId = window.setTimeout(() => {
      setFeedNotice({ type: '', message: '' });
    }, 4500);
  };

  useEffect(() => {
    const stored = window.localStorage.getItem('resolveXUser');
    let currentUser = null;
    if (stored) {
      try {
        currentUser = JSON.parse(stored);
        setUser(currentUser);
      } catch {
        // ignore bad stored data
      }
    }
    fetchIssuesAndAnnouncements(currentUser);
  }, []);

  useEffect(() => {
    const closeMenus = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener('mousedown', closeMenus);
    return () => document.removeEventListener('mousedown', closeMenus);
  }, []);

  const fetchIssuesAndAnnouncements = async (currentUser) => {
    setLoading(true);
    setError('');
    try {
      const [issuesData, noticesData] = await Promise.all([
        campusApi.issues.list(currentUser),
        campusApi.notices.list().catch(() => ({ notices: [] })),
      ]);

      const parsedIssues = (issuesData.issues || []).map((issue) => ({
        ...issue,
        images: parseIssueImages(issue.images),
        comments: Array.isArray(issue.comments) ? issue.comments : [],
      }));

      setIssues(parsedIssues);
      setFilteredIssues(parsedIssues);
      setNotices(noticesData.notices || []);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Something went wrong loading issues.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let result = [...issues];

    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (issue) =>
          (issue.title || '').toLowerCase().includes(query) ||
          (issue.category || '').toLowerCase().includes(query) ||
          (issue.location || '').toLowerCase().includes(query) ||
          (issue.description || '').toLowerCase().includes(query)
      );
    }

    if (statusFilter !== 'All') {
      result = result.filter((issue) => issue.status === statusFilter);
    }

    if (selectedCategories.length > 0) {
      result = result.filter((issue) =>
        selectedCategories.some((cat) => (issue.category || '').toLowerCase() === cat.toLowerCase())
      );
    }

    if (sortBy === 'newest') {
      result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'liked') {
      result.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    }

    setFilteredIssues(result);
  }, [issues, searchQuery, statusFilter, selectedCategories, sortBy]);

  const handleCategoryToggle = (category) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  const handleLike = async (id) => {
    if (!canEngageWithIssues) {
      alert('You must be logged in to like an issue.');
      return;
    }
    try {
      const data = await campusApi.issues.like(user, id);
      setIssues((prev) =>
        prev.map((issue) =>
          issue.id === id
            ? { ...issue, likes: data.likes, dislikes: data.dislikes, userReaction: data.userReaction }
            : issue
        )
      );
    } catch (err) {
      console.error('Failed to register upvote', err);
    }
  };

  const handleDislike = async (id) => {
    if (!canEngageWithIssues) {
      alert('You must be logged in to dislike an issue.');
      return;
    }
    try {
      const data = await campusApi.issues.dislike(user, id);
      setIssues((prev) =>
        prev.map((issue) =>
          issue.id === id
            ? { ...issue, likes: data.likes, dislikes: data.dislikes, userReaction: data.userReaction }
            : issue
        )
      );
    } catch (err) {
      console.error('Failed to register downvote', err);
    }
  };

  const toggleComments = (id) => {
    setExpandedComments((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCommentSubmit = async (e, issueId) => {
    e.preventDefault();
    const content = (commentInputs[issueId] || '').trim();
    if (!content) return;

    if (!canEngageWithIssues) {
      alert('You must be logged in to comment.');
      return;
    }

    setSubmittingComment((prev) => ({ ...prev, [issueId]: true }));

    try {
      const data = await campusApi.issues.comment(user, issueId, content);

      setCommentInputs((prev) => ({ ...prev, [issueId]: '' }));

      setIssues((prev) =>
        prev.map((issue) => {
          if (issue.id === issueId) {
            return {
              ...issue,
              comments: [...(issue.comments || []), data.comment],
            };
          }
          return issue;
        })
      );
    } catch (err) {
      console.error('Failed to submit comment', err);
      alert(err.message || 'Failed to submit comment.');
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [issueId]: false }));
    }
  };

  const handleCommentChange = (issueId, val) => {
    setCommentInputs((prev) => ({ ...prev, [issueId]: val }));
  };

  const handleCommentKeyDown = (e, issueId) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCommentSubmit(e, issueId);
    }
  };

  const adminCanManageIssue = (issue) => {
    if (!canManageIssues || !issue) return false;
    const role = user.role.toLowerCase();
    if (role === 'head_admin') return true;

    const author = issue.author || {};
    const authorHall = (author.hall_name || '').toLowerCase();
    const issueLocation = (issue.location || '').toLowerCase();
    const category = (issue.category || '').toLowerCase();
    const maleHalls = ['suhrawardy', 'sher-e-bangla', 'bangabandhu', 'lalon shah', 'zia', 'tin shed'];
    const femaleHalls = ['rokeya', 'deshratna sheikh hasina', 'hasina'];

    if (role === 'department_admin') {
      return !!user.assigned_department && author.department === user.assigned_department;
    }

    if (role === 'hall_admin') {
      const assignedHall = (user.assigned_hall || '').toLowerCase();
      return !!assignedHall && (authorHall.includes(assignedHall) || issueLocation.includes(assignedHall));
    }

    if (role === 'it_admin') {
      return category === 'it' || category === 'internet';
    }

    if (role === 'electrical_admin') {
      return category === 'electrical';
    }

    if (role === 'male_hall_admin') {
      return (
        maleHalls.some((hall) => authorHall.includes(hall) || issueLocation.includes(hall)) ||
        (author.gender === 'Male' && !!author.hall_name)
      );
    }

    if (role === 'female_hall_admin') {
      return (
        femaleHalls.some((hall) => authorHall.includes(hall) || issueLocation.includes(hall)) ||
        (author.gender === 'Female' && !!author.hall_name)
      );
    }

    return false;
  };

  const canDeleteIssue = (issue) => {
    if (!user) return false;
    return !isAdminPanel && !isAdmin && issue.authorId === user.id;
  };

  const canEditIssue = (issue) => {
    if (!user) return false;
    return !isAdminPanel && !isAdmin && issue.authorId === user.id;
  };

  const startEditIssue = (issue) => {
    setEditForm({
      title: issue.title || '',
      category: issue.category || '',
      location: issue.location || '',
      description: issue.description || '',
      privacy: issue.privacy || 'Private',
    });
    setEditingIssueId(issue.id);
    setOpenMenuId(null);
  };

  const cancelEditIssue = () => {
    setEditingIssueId(null);
    setEditForm({
      title: '',
      category: '',
      location: '',
      description: '',
      privacy: 'Private',
    });
  };

  const handleEditFormChange = (event) => {
    const { name, value } = event.target;
    setEditForm((current) => ({ ...current, [name]: value }));
  };

  const handleIssueUpdate = async (event, issue) => {
    event.preventDefault();
    if (!canEditIssue(issue)) {
      showFeedNotice('error', 'You do not have permission to edit this issue.');
      return;
    }

    const payload = {
      title: editForm.title.trim(),
      category: editForm.category.trim(),
      location: editForm.location.trim(),
      description: editForm.description.trim(),
      privacy: editForm.privacy,
    };

    if (!payload.title || !payload.category || !payload.location || !payload.description) {
      showFeedNotice('error', 'Title, category, location, and description are required.');
      return;
    }

    setSavingIssue((prev) => ({ ...prev, [issue.id]: true }));
    try {
      const data = await campusApi.issues.update(user, issue.id, payload);

      setIssues((prev) =>
        prev.map((item) =>
          item.id === issue.id
            ? {
                ...item,
                ...data.issue,
                images: parseIssueImages(data.issue?.images ?? item.images),
                comments: item.comments || [],
                userReaction: item.userReaction,
              }
            : item
        )
      );
      cancelEditIssue();
      showFeedNotice('success', 'Issue updated successfully.');
    } catch (err) {
      showFeedNotice('error', err.message || 'Unable to update issue.');
    } finally {
      setSavingIssue((prev) => ({ ...prev, [issue.id]: false }));
    }
  };

  const handleStatusChange = async (issueId, nextStatus) => {
    if (!canManageIssues) {
      showFeedNotice('error', 'Only admins can update issue status.');
      return;
    }

    setUpdatingStatus((prev) => ({ ...prev, [issueId]: nextStatus }));
    try {
      await apiFetchJson(`/api/issues/${issueId}/status`, {
        method: 'PATCH',
        headers: headersForUser(user, true),
        body: JSON.stringify({ status: nextStatus }),
      });

      setIssues((prev) =>
        prev.map((issue) => (issue.id === issueId ? { ...issue, status: nextStatus } : issue))
      );
      showFeedNotice('success', `Issue moved to "${nextStatus}".`);
    } catch (err) {
      showFeedNotice('error', err.message || 'Unable to update status.');
    } finally {
      setUpdatingStatus((prev) => ({ ...prev, [issueId]: false }));
    }
  };

  const openMessageComposer = (issue) => {
    if (!adminCanManageIssue(issue)) {
      showFeedNotice('error', 'You do not have permission to message this issue author.');
      return;
    }

    if (!issue.authorId) {
      showFeedNotice('error', 'This issue does not have a student recipient.');
      return;
    }

    setMessageTarget(issue);
    setAdminMessage('');
    setOpenMenuId(null);
  };

  const closeMessageComposer = () => {
    if (messageTarget && sendingMessage[messageTarget.id]) return;
    setMessageTarget(null);
    setAdminMessage('');
  };

  const sendAdminMessage = async (event) => {
    event.preventDefault();
    if (!messageTarget) return;

    const content = adminMessage.trim();
    if (!content) {
      showFeedNotice('error', 'Please write a message before sending.');
      return;
    }

    if (content.length > 300) {
      showFeedNotice('error', 'Message must be 300 characters or fewer.');
      return;
    }

    setSendingMessage((prev) => ({ ...prev, [messageTarget.id]: true }));
    try {
      await apiFetchJson(`/api/issues/${messageTarget.id}/admin-message`, {
        method: 'POST',
        headers: headersForUser(user, true),
        body: JSON.stringify({ content }),
      });

      showFeedNotice('success', 'Message sent to the student activity page.');
      setMessageTarget(null);
      setAdminMessage('');
    } catch (err) {
      showFeedNotice('error', err.message || 'Unable to send message.');
    } finally {
      setSendingMessage((prev) => ({ ...prev, [messageTarget.id]: false }));
    }
  };

  const handleDeleteIssue = async (issue) => {
    if (!canDeleteIssue(issue)) {
      showFeedNotice('error', 'You do not have permission to delete this issue.');
      return;
    }

    setDeleteTarget(issue);
    setOpenMenuId(null);
  };

  const cancelDeleteIssue = () => {
    if (deleteTarget && deletingIssue[deleteTarget.id]) return;
    setDeleteTarget(null);
  };

  const confirmDeleteIssue = async () => {
    if (!deleteTarget) return;
    const issue = deleteTarget;

    setOpenMenuId(null);
    setDeletingIssue((prev) => ({ ...prev, [issue.id]: true }));
    try {
      await campusApi.issues.delete(user, issue.id);

      setIssues((prev) => prev.filter((item) => item.id !== issue.id));
      setExpandedComments((prev) => {
        const next = { ...prev };
        delete next[issue.id];
        return next;
      });
      setCommentInputs((prev) => {
        const next = { ...prev };
        delete next[issue.id];
        return next;
      });
      showFeedNotice('success', 'Issue deleted successfully.');
      setDeleteTarget(null);
    } catch (err) {
      showFeedNotice('error', err.message || 'Unable to delete issue.');
    } finally {
      setDeletingIssue((prev) => ({ ...prev, [issue.id]: false }));
    }
  };

  const totalCount = issues.length;
  const pendingCount = issues.filter((i) => i.status === 'Pending').length;
  const progressCount = issues.filter((i) => i.status === 'In Progress').length;
  const resolvedCount = issues.filter((i) => i.status === 'Resolved').length;

  const getRelativeTime = (dateStr) => {
    if (!dateStr) return '';
    const created = new Date(dateStr);
    const now = new Date();
    const diffMs = now - created;
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHrs < 1) {
      const mins = Math.floor(diffMs / (1000 * 60));
      return mins <= 1 ? 'Just now' : `${mins}m ago`;
    }
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const days = Math.floor(diffHrs / 24);
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    return months === 1 ? '1 month ago' : `${months} months ago`;
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const parseIssueImages = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value.filter((v) => typeof v === 'string' && v.length > 0);
    if (typeof value === 'string') {
      // Handle double-encoded JSON
      let str = value.trim();
      // Try parsing up to 2 levels deep (double-encoded JSON)
      for (let i = 0; i < 2; i++) {
        try {
          const parsed = JSON.parse(str);
          if (Array.isArray(parsed)) return parsed.filter((v) => typeof v === 'string' && v.length > 0);
          if (typeof parsed === 'string') { str = parsed; continue; }
          break;
        } catch {
          break;
        }
      }
      // Single raw data URL
      if (str.startsWith('data:image/')) return [str];
    }
    return [];
  };

  const openLightbox = (images, index) => {
    setLightbox({ images, index });
  };

  const closeLightbox = () => setLightbox(null);

  const lightboxNav = (dir) => {
    if (!lightbox) return;
    const next = (lightbox.index + dir + lightbox.images.length) % lightbox.images.length;
    setLightbox((prev) => ({ ...prev, index: next }));
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    const onKey = (e) => {
      if (!lightbox) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') lightboxNav(1);
      if (e.key === 'ArrowLeft') lightboxNav(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  return (
    <div className="if-page">
      <div className="if-layout">

        {/* ── LEFT SIDEBAR ── */}
        <aside className="if-left">
          <div className="if-sidebar-head">
            <div className="if-brand">
              <div className="if-brand-icon">
                <svg viewBox="0 0 18 18" fill="none">
                  <rect x="2" y="2" width="6" height="6" rx="1.5" fill="white" opacity="0.9" />
                  <rect x="10" y="2" width="6" height="6" rx="1.5" fill="white" opacity="0.6" />
                  <rect x="2" y="10" width="6" height="6" rx="1.5" fill="white" opacity="0.6" />
                  <rect x="10" y="10" width="6" height="6" rx="1.5" fill="white" opacity="0.3" />
                </svg>
              </div>
              <div>
                <div className="if-brand-name">{isAdminPanel ? 'Admin Queue' : 'CampusDesk'}</div>
                <div className="if-brand-sub">{isAdminPanel ? 'Manage reports' : 'Issue feed'}</div>
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="if-filter-group">
            <div className="if-filter-title">Status</div>
            {[
              { val: 'All', label: 'All Issues', dot: null },
              { val: 'Pending', label: 'Pending', dot: 'var(--warning)', pulse: true },
              { val: 'In Progress', label: 'In Progress', dot: 'var(--info)' },
              { val: 'Resolved', label: 'Resolved', dot: 'var(--success)' },
            ].map(({ val, label, dot, pulse }) => (
              <label
                key={val}
                className={`if-filter-item${statusFilter === val ? ' active' : ''}`}
              >
                <input
                  type="radio"
                  name="status"
                  checked={statusFilter === val}
                  onChange={() => setStatusFilter(val)}
                />
                <span className="if-filter-label">{label}</span>
                {dot && (
                  <span
                    className={`if-status-dot${pulse ? ' pulse' : ''}`}
                    style={{ background: dot }}
                  />
                )}
              </label>
            ))}
          </div>

          {/* Category */}
          <div className="if-filter-group">
            <div className="if-filter-title">Category</div>
            {categories.map((cat) => {
              const emojis = { Electrical: '⚡', Water: '💧', Internet: '📡', Classroom: '🏫', Hostel: '🏠', Technical: '🔧', IT: '💻' };
              return (
                <label
                  key={cat}
                  className={`if-filter-item${selectedCategories.includes(cat) ? ' active' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat)}
                    onChange={() => handleCategoryToggle(cat)}
                  />
                  <span className="if-filter-label">{emojis[cat] || '📌'} {cat}</span>
                </label>
              );
            })}
          </div>

          {/* Sort */}
          <div className="if-filter-group" style={{ borderBottom: 'none' }}>
            <div className="if-filter-title">Sort By</div>
            {[
              { val: 'newest', label: 'Newest First' },
              { val: 'oldest', label: 'Oldest First' },
              { val: 'liked', label: 'Most Liked' },
            ].map(({ val, label }) => (
              <label
                key={val}
                className={`if-filter-item${sortBy === val ? ' active' : ''}`}
              >
                <input
                  type="radio"
                  name="sort"
                  checked={sortBy === val}
                  onChange={() => setSortBy(val)}
                />
                <span className="if-filter-label">{label}</span>
              </label>
            ))}
          </div>
        </aside>

        {/* ── MIDDLE (scrollable) ── */}
        <div className="if-middle">
          {/* Search bar */}
          <div className="if-topbar">
            <div className="if-search-wrap">
              <span className="if-search-icon">🔍</span>
              <input
                className="if-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAdminPanel ? 'Search reports by title, category, location, or student...' : 'Search issues by title, category, or location...'}
              />
            </div>
            {!isAdminPanel && !isAdmin && (
              <button className="if-new-btn" type="button" onClick={() => navigate('/complaint')}>
                <span>+</span> New Issue
              </button>
            )}
          </div>

          {feedNotice.message && (
            <div className={`if-feed-notice ${feedNotice.type}`}>
              {feedNotice.message}
            </div>
          )}

          {/* Feed list */}
          <div className="if-feed">
            {loading ? (
              <div className="if-state-card loading">
                <div className="if-loading-spinner" />
                <p>Loading issues…</p>
              </div>
            ) : error ? (
              <div className="if-state-card error">
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>⚠️</div>
                <p>{error}</p>
                <button
                  className="if-retry-btn"
                  onClick={() => fetchIssuesAndAnnouncements(user)}
                >
                  Retry
                </button>
              </div>
            ) : filteredIssues.length === 0 ? (
              <div className="if-state-card empty">
                <div className="if-empty-icon">📋</div>
                <h3>No issues found</h3>
                <p>Try resetting your filters or search terms.</p>
              </div>
            ) : (
              filteredIssues.map((issue) => {
                const authorName = issue.author
                  ? issue.author.full_name || issue.author.name || 'Anonymous Student'
                  : 'Anonymous Student';
                const images = Array.isArray(issue.images) ? issue.images : [];
                const commentCount = (issue.comments || []).length;
                const issueCanBeManaged = adminCanManageIssue(issue);
                const issueCanBeDeleted = canDeleteIssue(issue);
                const issueCanBeEdited = canEditIssue(issue);
                const isDeleting = !!deletingIssue[issue.id];
                const isEditing = editingIssueId === issue.id;
                const isSaving = !!savingIssue[issue.id];

                return (
                  <article key={issue.id} className="if-post-card">
                    {/* Card header */}
                    <div className="if-post-header">
                      <div className="if-post-user">
                        <div className="if-avatar">
                          {issue.author?.profile_image ? (
                            <img
                              src={issue.author.profile_image}
                              alt={authorName}
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          ) : (
                            getInitials(authorName)
                          )}
                        </div>
                        <div>
                          <div className="if-author-name">
                            {authorName}
                            {issue.privacy === 'Private' && (
                              <span className="if-private-badge">🔒 Private</span>
                            )}
                          </div>
                          <div className="if-post-meta">
                            <span>{issue.category}</span> · {getRelativeTime(issue.createdAt)} · {issue.location}
                          </div>
                        </div>
                      </div>
                      <div className="if-post-corner">
                        <span className={`if-status-badge ${
                          issue.status === 'Pending'
                            ? 'pending'
                            : issue.status === 'In Progress'
                            ? 'progress'
                            : 'resolved'
                        }`}>
                          {issue.status}
                        </span>

                        {(issueCanBeManaged || issueCanBeEdited || issueCanBeDeleted) && (
                          <div className="if-more-menu-wrap" ref={openMenuId === issue.id ? menuRef : null}>
                            <button
                              type="button"
                              className="if-more-btn"
                              onClick={() => setOpenMenuId((current) => (current === issue.id ? null : issue.id))}
                              aria-haspopup="menu"
                              aria-expanded={openMenuId === issue.id}
                              aria-label="Post options"
                            >
                              ...
                            </button>

                            {openMenuId === issue.id && (
                              <div className="if-more-menu" role="menu">
                                {issueCanBeManaged && (
                                  <button type="button" role="menuitem" className="message" onClick={() => openMessageComposer(issue)}>
                                    Send message
                                  </button>
                                )}
                                {issueCanBeEdited && (
                                  <button type="button" role="menuitem" onClick={() => startEditIssue(issue)}>
                                    Edit post
                                  </button>
                                )}
                                {issueCanBeDeleted && (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    className="danger"
                                    onClick={() => handleDeleteIssue(issue)}
                                    disabled={isDeleting}
                                  >
                                    {isDeleting ? 'Deleting...' : 'Delete post'}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <form className="if-edit-form" onSubmit={(event) => handleIssueUpdate(event, issue)}>
                        <div className="if-edit-grid">
                          <label>
                            <span>Title</span>
                            <input
                              type="text"
                              name="title"
                              value={editForm.title}
                              onChange={handleEditFormChange}
                              required
                            />
                          </label>
                          <label>
                            <span>Category</span>
                            <select name="category" value={editForm.category} onChange={handleEditFormChange} required>
                              <option value="">Select category</option>
                              {categories.map((category) => (
                                <option key={category} value={category}>{category}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            <span>Location</span>
                            <input
                              type="text"
                              name="location"
                              value={editForm.location}
                              onChange={handleEditFormChange}
                              required
                            />
                          </label>
                          <label>
                            <span>Privacy</span>
                            <select name="privacy" value={editForm.privacy} onChange={handleEditFormChange}>
                              <option value="Private">Private</option>
                              <option value="Public">Public</option>
                            </select>
                          </label>
                        </div>
                        <label className="if-edit-description">
                          <span>Description</span>
                          <textarea
                            name="description"
                            value={editForm.description}
                            onChange={handleEditFormChange}
                            rows={4}
                            required
                          />
                        </label>
                        <div className="if-edit-actions">
                          <button type="submit" className="if-edit-save" disabled={isSaving}>
                            {isSaving ? 'Saving...' : 'Save changes'}
                          </button>
                          <button type="button" className="if-edit-cancel" onClick={cancelEditIssue} disabled={isSaving}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        {/* Issue title */}
                        {issue.title && (
                          <div className="if-post-title">{issue.title}</div>
                        )}

                        {/* Issue description */}
                        <div className="if-post-body">{issue.description}</div>
                      </>
                    )}

                    {/* Images */}
                    {!isEditing && images.length > 0 && (
                      <div className="if-post-media">
                        <div className={`if-post-media-grid if-media-count-${Math.min(images.length, 4)}`}>
                          {images.slice(0, 4).map((image, index) => (
                            <div
                              key={`${issue.id}-${index}`}
                              className="if-media-thumb"
                              onClick={() => openLightbox(images, index)}
                            >
                              <img
                                src={image}
                                alt={`Issue attachment ${index + 1}`}
                                loading="lazy"
                                onError={(e) => { e.target.closest('.if-media-thumb').style.display = 'none'; }}
                              />
                              {index === 3 && images.length > 4 && (
                                <div className="if-media-more">+{images.length - 4}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Actions row */}
                    <div className="if-post-actions">
                      <div className="if-action-group">
                        {!isAdminPanel && (
                          <>
                            <button
                              type="button"
                              className={`if-action-btn${issue.userReaction === 'LIKE' ? ' active-like' : ''}`}
                              onClick={() => handleLike(issue.id)}
                              title={user ? 'Like this issue' : 'Login to like'}
                            >
                              <span>👍</span>
                              <span>Like</span>
                              {issue.likes > 0 && <span className="if-count">{issue.likes}</span>}
                            </button>
                            <button
                              type="button"
                              className={`if-action-btn${issue.userReaction === 'DISLIKE' ? ' active-dislike' : ''}`}
                              onClick={() => handleDislike(issue.id)}
                              title={user ? 'Dislike this issue' : 'Login to dislike'}
                            >
                              <span>👎</span>
                              <span>Dislike</span>
                              {issue.dislikes > 0 && <span className="if-count">{issue.dislikes}</span>}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className={`if-action-btn${expandedComments[issue.id] ? ' active-comments' : ''}`}
                          onClick={() => toggleComments(issue.id)}
                        >
                          <span>💬</span>
                          <span>{isAdminPanel ? 'View notes' : 'Comment'}</span>
                          {commentCount > 0 && <span className="if-count">{commentCount}</span>}
                        </button>
                        {issueCanBeManaged && (
                          <button type="button" className="if-action-btn resolve" onClick={() => navigate('/resolve')}>
                            ⚙️ Resolve
                          </button>
                        )}
                      </div>
                      <span
                        className="if-comment-count"
                        onClick={() => toggleComments(issue.id)}
                        style={{ cursor: 'pointer', userSelect: 'none' }}
                      >
                        {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                      </span>
                    </div>

                    {issueCanBeManaged && (
                      <div className="if-post-admin-tools">
                        <div className="if-status-actions" aria-label="Admin status controls">
                          <span className="if-tools-label">Admin</span>
                          {statusOptions.map((status) => (
                            <button
                              key={status}
                              type="button"
                              className={`if-status-action ${issue.status === status ? 'current' : ''}`}
                              disabled={issue.status === status || !!updatingStatus[issue.id]}
                              onClick={() => handleStatusChange(issue.id, status)}
                            >
                              {updatingStatus[issue.id] === status ? 'Saving' : status}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Comments section */}
                    {expandedComments[issue.id] && (
                      <div className="if-comments-section">
                        <div className="if-comments-list">
                          {(issue.comments || []).length === 0 ? (
                            <div className="if-no-comments">No comments yet. Be the first to comment!</div>
                          ) : (
                            (issue.comments || []).map((comment) => {
                              const commentAuthor = comment.author
                                ? comment.author.full_name || 'Anonymous User'
                                : 'Anonymous User';
                              return (
                                <div key={comment.id} className="if-comment-item">
                                  <div className="if-comment-avatar">
                                    {comment.author?.profile_image ? (
                                      <img
                                        src={comment.author.profile_image}
                                        alt={commentAuthor}
                                        onError={(e) => { e.target.style.display = 'none'; }}
                                      />
                                    ) : (
                                      getInitials(commentAuthor)
                                    )}
                                  </div>
                                  <div className="if-comment-bubble-wrap">
                                    <div className="if-comment-bubble">
                                      <div className="if-comment-author">{commentAuthor}</div>
                                      <div className="if-comment-text">{comment.content}</div>
                                    </div>
                                    <div className="if-comment-time">
                                      {getRelativeTime(comment.createdAt)}
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {canEngageWithIssues ? (
                          <form onSubmit={(e) => handleCommentSubmit(e, issue.id)} className="if-comment-form">
                            <div className="if-comment-avatar input-avatar">
                              {user.profile_image ? (
                                <img src={user.profile_image} alt={user.full_name} onError={(e) => { e.target.style.display = 'none'; }} />
                              ) : (
                                getInitials(user.full_name)
                              )}
                            </div>
                            <div className="if-comment-input-wrap">
                              <textarea
                                className="if-comment-input"
                                value={commentInputs[issue.id] || ''}
                                onChange={(e) => handleCommentChange(issue.id, e.target.value)}
                                onKeyDown={(e) => handleCommentKeyDown(e, issue.id)}
                                placeholder="Write a comment… (Enter to post, Shift+Enter for newline)"
                                rows={1}
                              />
                              <button
                                type="submit"
                                className="if-comment-submit-btn"
                                disabled={!!(submittingComment[issue.id]) || !(commentInputs[issue.id] || '').trim()}
                              >
                                {submittingComment[issue.id] ? '…' : 'Post'}
                              </button>
                            </div>
                          </form>
                        ) : !isAdminPanel ? (
                          <div className="if-comment-login-msg">
                            <a href="/login" style={{ color: 'var(--teal)', fontWeight: 600 }}>Sign in</a> to write a comment.
                          </div>
                        ) : null}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* ── RIGHT SIDEBAR ── */}
        <aside className="if-right">
          {/* Overview stats */}
          <div className="if-rs-section">
            <div className="if-rs-title">Overview</div>
            <div className="if-stats-grid">
              <div className="if-stat-card">
                <div className="if-stat-num" style={{ color: 'var(--warning)' }}>{pendingCount}</div>
                <div className="if-stat-lbl">Pending</div>
              </div>
              <div className="if-stat-card">
                <div className="if-stat-num" style={{ color: 'var(--info)' }}>{progressCount}</div>
                <div className="if-stat-lbl">In Progress</div>
              </div>
              <div className="if-stat-card">
                <div className="if-stat-num" style={{ color: 'var(--success)' }}>{resolvedCount}</div>
                <div className="if-stat-lbl">Resolved</div>
              </div>
              <div className="if-stat-card">
                <div className="if-stat-num">{totalCount}</div>
                <div className="if-stat-lbl">Total</div>
              </div>
            </div>
          </div>

          {/* Announcements */}
          <div className="if-rs-section">
            <div className="if-rs-title">Announcements</div>
            {notices.length === 0 ? (
              <div className="if-no-notices">No active announcements today.</div>
            ) : (
              notices.slice(0, 2).map((notice) => (
                <div
                  key={notice.id}
                  className="if-announce-card"
                  onClick={() => navigate('/noticeboard')}
                >
                  <div className="if-announce-tag">📢 {notice.type}</div>
                  <div className="if-announce-title">{notice.title}</div>
                  <div className="if-announce-body">{notice.content}</div>
                </div>
              ))
            )}
          </div>

          {/* Trending */}
          <div className="if-rs-section" style={{ borderBottom: 'none' }}>
            <div className="if-rs-title">Trending Categories</div>
            {[
              { rank: 1, emoji: '⚡', name: 'Electrical', bg: 'var(--warning-bg)', cat: 'Electrical' },
              { rank: 2, emoji: '📡', name: 'Internet', bg: 'var(--info-bg)', cat: 'Internet' },
              { rank: 3, emoji: '💧', name: 'Water', bg: 'var(--success-bg)', cat: 'Water' },
            ].map(({ rank, emoji, name, bg, cat }) => (
              <div key={cat} className="if-trend-item">
                <div className="if-trend-rank">{rank}</div>
                <div className="if-trend-icon" style={{ background: bg }}>{emoji}</div>
                <div className="if-trend-info">
                  <div className="if-trend-name">{name}</div>
                  <div className="if-trend-count">
                    {issues.filter((i) => i.category === cat).length} active issues
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>

      </div>

      {messageTarget && (
        <div className="if-modal-backdrop" role="presentation" onMouseDown={closeMessageComposer}>
          <form
            className="if-message-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-message-title"
            onSubmit={sendAdminMessage}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="if-message-icon">✉</div>
            <div className="if-delete-copy">
              <h2 id="admin-message-title">Send message to student</h2>
              <p>
                Send an update for <strong>{messageTarget.title || 'this issue'}</strong>.
              </p>
            </div>
            <div className="if-message-context">
              <span>Recipient</span>
              <strong>{messageTarget.author?.full_name || 'Issue author'}</strong>
              <small>{messageTarget.category} · {messageTarget.location}</small>
            </div>
            <label className="if-message-field">
              <span>Message</span>
              <textarea
                value={adminMessage}
                onChange={(event) => setAdminMessage(event.target.value)}
                rows={4}
                maxLength={300}
                placeholder="Write a short update, request for details, or resolution note..."
                autoFocus
              />
            </label>
            <div className="if-message-meta">{adminMessage.trim().length}/300</div>
            <div className="if-delete-modal-actions">
              <button
                type="button"
                className="if-modal-cancel"
                onClick={closeMessageComposer}
                disabled={!!sendingMessage[messageTarget.id]}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="if-modal-send"
                disabled={!!sendingMessage[messageTarget.id] || !adminMessage.trim()}
              >
                {sendingMessage[messageTarget.id] ? 'Sending...' : 'Send message'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="if-modal-backdrop" role="presentation" onMouseDown={cancelDeleteIssue}>
          <div
            className="if-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-issue-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="if-delete-icon">!</div>
            <div className="if-delete-copy">
              <h2 id="delete-issue-title">Delete this post?</h2>
              <p>
                This will permanently remove <strong>{deleteTarget.title || 'this issue'}</strong> from the issue feed.
                This action cannot be undone.
              </p>
            </div>
            <div className="if-delete-modal-actions">
              <button
                type="button"
                className="if-modal-cancel"
                onClick={cancelDeleteIssue}
                disabled={!!deletingIssue[deleteTarget.id]}
              >
                Cancel
              </button>
              <button
                type="button"
                className="if-modal-delete"
                onClick={confirmDeleteIssue}
                disabled={!!deletingIssue[deleteTarget.id]}
              >
                {deletingIssue[deleteTarget.id] ? 'Deleting...' : 'Delete post'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div className="if-lightbox" onClick={closeLightbox}>
          <div className="if-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button className="if-lightbox-close" onClick={closeLightbox}>✕</button>
            <img
              src={lightbox.images[lightbox.index]}
              alt={`Image ${lightbox.index + 1}`}
              className="if-lightbox-img"
            />
            {lightbox.images.length > 1 && (
              <>
                <button className="if-lightbox-nav prev" onClick={() => lightboxNav(-1)}>‹</button>
                <button className="if-lightbox-nav next" onClick={() => lightboxNav(1)}>›</button>
                <div className="if-lightbox-counter">
                  {lightbox.index + 1} / {lightbox.images.length}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default IssueFeed;

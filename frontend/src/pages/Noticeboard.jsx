import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { campusApi } from '../lib/campusFacade';
import { apiFetchJson } from '../lib/api';

// ─── Notice Detail Page ───────────────────────────────────────────────────────
function NoticeDetailPage({ notice, onBack, formatDate, isAdmin, onDelete }) {
  const typeStyle =
    notice.type === 'Update'
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
      : notice.type === 'Announcement'
      ? 'bg-blue-50 text-blue-600 border border-blue-100'
      : 'bg-emerald-50 text-emerald-600 border border-emerald-100';

  const categoryStyle =
    notice.category === 'Private'
      ? 'bg-amber-100 text-amber-800'
      : 'bg-indigo-100 text-indigo-800';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* Detail Header — sits right below app navbar via top-16 */}
      <header className="sticky top-16 z-30 bg-white border-b border-gray-100 shadow-sm px-4 py-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-bold text-sm transition-colors shrink-0"
        >
          ← Back
        </button>
        <div className="h-4 w-px bg-gray-200 shrink-0" />
        <span className="text-gray-400 text-sm truncate min-w-0">{notice.title}</span>
        {isAdmin && (
          <button
            onClick={() => onDelete(notice.id)}
            className="ml-auto shrink-0 flex items-center gap-1.5 text-xs font-bold bg-rose-50 text-rose-600 border border-rose-100 px-3 py-1.5 rounded-full hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all"
          >
            🗑 Delete
          </button>
        )}
      </header>

      {/* Detail Body */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-10">

        <div className="flex flex-wrap items-center gap-2 mb-5">
          <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${typeStyle}`}>
            {notice.type}
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${categoryStyle}`}>
            {notice.category}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-serif leading-snug mb-4">
          {notice.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-500 mb-8 pb-6 border-b border-gray-100">
          <span className="flex items-center gap-1.5">
            👤 <span className="font-semibold text-gray-700">{notice.author}</span>
          </span>
          <span className="flex items-center gap-1.5">
            📅 <span className="font-semibold text-gray-700">{formatDate(notice.published)}</span>
          </span>
        </div>

        <div className="text-gray-700 text-[15px] leading-relaxed whitespace-pre-wrap">
          {notice.content}
        </div>
      </main>

      {/* Detail Footer */}
      <footer className="border-t border-gray-100 bg-white px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-400">
        <span>📢 Official Noticeboard</span>
        <button
          onClick={onBack}
          className="text-indigo-600 hover:text-indigo-800 font-bold transition-colors"
        >
          ← Back to all notices
        </button>
      </footer>

    </div>
  );
}

// ─── Main Noticeboard ─────────────────────────────────────────────────────────
function Noticeboard() {
  const [user, setUser] = useState(null);
  const [notices, setNotices] = useState([]);
  const [totalNotices, setTotalNotices] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Publish form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState('Announcement');
  const [category, setCategory] = useState('Public');
  const [isPublishing, setIsPublishing] = useState(false);
  const [formStatus, setFormStatus] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Detail view
  const [detailNotice, setDetailNotice] = useState(null);

  // Delete confirm
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAdmin = false;

  useEffect(() => {
    const stored = window.localStorage.getItem('resolveXUser');
    let currentUser = null;
    if (stored) {
      currentUser = JSON.parse(stored);
      setUser(currentUser);
    }
    fetchNotices(currentUser, { page: 1 });
  }, []);

  const fetchNotices = async (currentUser, params = {}) => {
    setLoading(true);
    setError('');
    try {
      const headers = {};
      if (currentUser) {
        headers['x-user-id'] = currentUser.id.toString();
        headers['x-user-role'] = currentUser.role;
      }
      const qs = new URLSearchParams();
      if (params.type) qs.set('type', params.type);
      if (params.category) qs.set('category', params.category);
      if (params.q) qs.set('q', params.q);
      if (params.sort) qs.set('sort', params.sort);
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      const data = await campusApi.notices.list(qs);
      setNotices(data.notices || []);
      setTotalNotices(typeof data.total === 'number' ? data.total : (data.notices || []).length);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Unable to retrieve announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const currentUser = user;
    if (!isAdmin && selectedCategory === 'Private') {
      setSelectedCategory('all');
      return;
    }
    const payload = {
      type: selectedType !== 'all' ? selectedType : undefined,
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      sort: sortBy,
      q: searchTerm ? searchTerm.trim() : undefined,
      page: 1,
      limit: 50,
    };
    const handle = setTimeout(() => fetchNotices(currentUser, payload), 350);
    return () => clearTimeout(handle);
  }, [user, isAdmin, selectedType, selectedCategory, sortBy, searchTerm]);

  const filteredNotices = notices
    .filter((n) => {
      if (selectedType !== 'all' && n.type !== selectedType) return false;
      if (selectedCategory !== 'all' && n.category !== selectedCategory) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.trim().toLowerCase();
      return (
        (n.title || '')?.toLowerCase().includes(q) ||
        (n.content || '')?.toLowerCase().includes(q) ||
        (n.author || '')?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const ta = new Date(a.published || a.created_at || 0).getTime();
      const tb = new Date(b.published || b.created_at || 0).getTime();
      return sortBy === 'newest' ? tb - ta : ta - tb;
    });

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormStatus('Please enter a title and content.');
      return;
    }
    setIsPublishing(true);
    setFormStatus('');
    try {
      const result = await apiFetchJson('/api/noticeboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user ? user.id.toString() : '',
          'x-user-role': user ? user.role : '',
        },
        body: JSON.stringify({
          title, content, type, category,
          author: user ? (user.full_name || user.name || 'Administrator') : 'Administrator',
        }),
      });
      setNotices((prev) => [result.notice, ...prev]);
      setTotalNotices((prev) => prev + 1);
      setTitle(''); setContent(''); setType('Announcement'); setCategory('Public');
      setFormStatus('');
      setIsModalOpen(false);
    } catch (err) {
      setFormStatus(err.message || 'Failed to publish notice.');
    } finally {
      setIsPublishing(false);
    }
  };

  // Opens the confirm dialog — works from both card and detail page
  const requestDelete = (id) => setDeleteTargetId(id);

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await apiFetchJson(`/api/noticeboard/${deleteTargetId}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': user ? user.id.toString() : '',
          'x-user-role': user ? user.role : '',
        },
      });
      // Remove from local state immediately
      setNotices((prev) => prev.filter((n) => n.id !== deleteTargetId));
      setTotalNotices((prev) => Math.max(0, prev - 1));
      // If we're on the detail page of the deleted notice, go back
      if (detailNotice && detailNotice.id === deleteTargetId) setDetailNotice(null);
    } catch (err) {
      alert(err.message || 'Could not delete notice.');
    } finally {
      setIsDeleting(false);
      setDeleteTargetId(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return ''; }
  };

  // ── Detail page ──────────────────────────────────────────────────────────────
  if (detailNotice) {
    return (
      <>
        <NoticeDetailPage
          notice={detailNotice}
          onBack={() => setDetailNotice(null)}
          formatDate={formatDate}
          isAdmin={isAdmin}
          onDelete={requestDelete}
        />
        {/* Delete confirm overlay — rendered on top of detail page too */}
        {deleteTargetId && (
          <DeleteConfirmDialog
            isDeleting={isDeleting}
            onConfirm={confirmDelete}
            onCancel={() => setDeleteTargetId(null)}
          />
        )}
      </>
    );
  }

  // ── List page ────────────────────────────────────────────────────────────────
  return (
    <>
      {/*
        KEY LAYOUT FIX:
        The page wrapper is NOT scrollable itself — the window scrolls.
        We remove the sticky topbar from inside the flex column and instead
        render it as a regular (non-sticky) element. The app's own navbar
        lives at top-0 with h-16. Our topbar sits immediately below it.

        Structure:
          <fixed app navbar h-16>
          <this page, pt-16 so content starts below navbar>
            <topbar — NOT sticky, scrolls away with page>
            <summary cards>
            <notices grid>
      */}
      <div className="noticeboard-page bg-gray-50 flex flex-col gap-4 min-h-screen px-4 pt-4 pb-12">

        {/* Topbar — scrolls with page, not sticky */}
        <div className="mx-0">
          <div className="bg-white border border-gray-100 shadow-md rounded-2xl p-4">
            <div className="flex flex-col xl:flex-row gap-4 justify-between">

              <div className="flex items-center gap-3 shrink-0">
                <div className="bg-indigo-50 p-3 rounded-xl">📢</div>
                <div>
                  <h2 className="font-bold text-lg text-gray-900">{isAdmin ? 'Notice Management' : 'Official Noticeboard'}</h2>
                  <p className="text-sm text-gray-500">
                    {isAdmin ? 'Publish and review campus updates' : 'Read current campus updates'} · {filteredNotices.length} shown
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="relative w-full sm:w-72">
                  <input
                    type="text"
                    placeholder="Search notices..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:border-indigo-500"
                  />
                  <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
                </div>

                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl border border-gray-200 px-3 py-2.5 bg-gray-50 text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="Announcement">📢 Announcement</option>
                  <option value="Update">🔧 Update</option>
                  <option value="Feature">📌 Feature</option>
                </select>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl border border-gray-200 px-3 py-2.5 bg-gray-50 text-sm"
                >
                  <option value="all">All Categories</option>
                  <option value="Public">🌍 Public</option>
                  {isAdmin && <option value="Private">🔒 Private</option>}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl border border-gray-200 px-3 py-2.5 bg-gray-50 text-sm"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>

                {isAdmin && (
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-md transition"
                  >
                    📢 Publish
                  </button>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 shadow border border-gray-100">
            <div className="text-3xl font-bold text-indigo-600">{totalNotices}</div>
            <div className="text-sm text-gray-500 mt-1">Total Notices</div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow border border-gray-100">
            <div className="text-3xl font-bold text-blue-600">{notices.filter(n => n.type === 'Announcement').length}</div>
            <div className="text-sm text-gray-500 mt-1">Announcements</div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow border border-gray-100">
            <div className="text-3xl font-bold text-rose-600">{notices.filter(n => n.type === 'Update').length}</div>
            <div className="text-sm text-gray-500 mt-1">Updates</div>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500 font-semibold">Loading announcements...</div>
        ) : error ? (
          <div className="p-12 text-center text-red-500 font-semibold bg-red-50 rounded-2xl">{error}</div>
        ) : notices.length === 0 ? (
          <div className="p-16 text-center text-gray-500 bg-white rounded-3xl shadow">
            <div className="text-5xl mb-4">📢</div>
            <h3 className="text-xl font-bold text-gray-800">Noticeboard is empty</h3>
            <p className="text-sm mt-1">There are no administrative updates posted at the moment.</p>
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-3xl shadow">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-gray-800">No matching notices found</h3>
            <p className="text-gray-500 mt-2">Try changing your filters or search keyword.</p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 sm:grid-cols-2 gap-6 items-stretch auto-rows-fr">
            {filteredNotices.map((notice) => {
              const isLong = notice.content.length > 150;
              return (
                <div
                  key={notice.id}
                  className="flex h-full min-h-72 flex-col bg-white p-5 rounded-2xl shadow-md hover:shadow-lg border border-gray-100 hover:border-gray-200/80 transition-all duration-200"
                >
                  {/* Title row */}
                  <div className="shrink-0 flex justify-between items-start gap-2 mb-2">
                    <div className="text-lg font-bold text-gray-900 leading-tight font-serif">{notice.title}</div>
                    <span className={`shrink-0 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                      notice.category === 'Private' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800'
                    }`}>
                      {notice.category}
                    </span>
                  </div>

                  {/* Content preview — fills the middle of the card */}
                  <div className="flex-1 mt-2 text-sm text-gray-700 leading-relaxed text-justify">
                    <p className="line-clamp-3">{notice.content}</p>
                    <button
                      type="button"
                      onClick={() => setDetailNotice(notice)}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-bold mt-1.5 focus:outline-none block transition-colors"
                    >
                      {isLong ? 'Read full notice' : 'Open notice'} ➔
                    </button>
                  </div>

                  {/* Footer */}
                  <div className="mt-auto shrink-0">
                    <div className="flex flex-row justify-between text-gray-400 text-xs items-center mt-5 pt-3 border-t border-gray-50">
                      <div className="flex items-center gap-1.5 font-semibold">
                        👤 <span className="text-gray-600">{notice.author}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-semibold">
                        📅 <span className="text-gray-600">{formatDate(notice.published)}</span>
                      </div>
                    </div>

                    {/* Type badge + admin delete button */}
                    <div className="flex flex-row items-center justify-between gap-2 mt-4">
                      <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${
                        notice.type === 'Update'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : notice.type === 'Announcement'
                          ? 'bg-blue-50 text-blue-600 border border-blue-100'
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                      }`}>
                        {notice.type}
                      </span>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => requestDelete(notice.id)}
                          className="flex items-center gap-1 text-xs font-bold bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-600 hover:text-white px-3 py-1.5 rounded-full transition-all"
                        >
                           <span className="leading-none">Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Delete confirmation dialog */}
      {deleteTargetId && (
        <DeleteConfirmDialog
          isDeleting={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTargetId(null)}
        />
      )}

      {/* Publish modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 font-serif">Publish Official Notice</h2>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 text-2xl font-semibold">×</button>
            </div>

            {formStatus && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm font-semibold">{formStatus}</div>
            )}

            <form onSubmit={handlePublish} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-xs text-gray-700 uppercase tracking-wider ml-1">Title</label>
                <input
                  type="text" placeholder="e.g. Wi-Fi Grid Maintenance"
                  value={title} onChange={(e) => setTitle(e.target.value)}
                  className="rounded-xl px-3.5 py-2.5 border border-gray-200 focus:outline-none focus:border-indigo-500 bg-gray-50 transition-colors"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-xs text-gray-700 uppercase tracking-wider ml-1">Type</label>
                  <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-xl px-3 py-2.5 border border-gray-200 focus:outline-none focus:border-indigo-500 bg-gray-50 transition-colors">
                    <option value="Announcement">📢 Announcement</option>
                    <option value="Update">🔧 Technical Update</option>
                    <option value="Feature">📌 Campus Feature</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-xs text-gray-700 uppercase tracking-wider ml-1">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl px-3 py-2.5 border border-gray-200 focus:outline-none focus:border-indigo-500 bg-gray-50 transition-colors">
                    <option value="Public">🌍 Public notice</option>
                    <option value="Private">🔒 Private (Admin only)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-xs text-gray-700 uppercase tracking-wider ml-1">Content</label>
                <textarea
                  placeholder="Write the details of the campus announcement..."
                  value={content} onChange={(e) => setContent(e.target.value)}
                  className="rounded-xl px-3.5 py-2.5 h-36 border border-gray-200 focus:outline-none focus:border-indigo-500 bg-gray-50 resize-none transition-all"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 mt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-sm transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={isPublishing} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm shadow-md disabled:bg-gray-400 transition-all">
                  {isPublishing ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Delete Confirm Dialog ────────────────────────────────────────────────────
function DeleteConfirmDialog({ isDeleting, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center text-2xl">🗑</div>
          <h3 className="text-lg font-bold text-gray-900">Delete this notice?</h3>
          <p className="text-sm text-gray-500">This action cannot be undone. The notice will be permanently removed.</p>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-sm transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-sm shadow-md disabled:bg-gray-400 transition-all"
          >
            {isDeleting ? 'Deleting...' : 'Yes, Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Noticeboard;

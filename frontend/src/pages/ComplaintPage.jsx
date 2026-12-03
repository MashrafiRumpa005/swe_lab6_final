import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { campusApi } from '../lib/campusFacade';

function ComplaintPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [privacy, setPrivacy] = useState('Private');
  const [issueType, setIssueType] = useState('Electrical');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [previews, setPreviews] = useState([]);   // { url, name, file }
  const fileRef = useRef(null);
  const maxImages = 5;
  const maxImageSize = 10 * 1024 * 1024;
  const imageFileExtensions = /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i;

  useEffect(() => {
    const stored = window.localStorage.getItem('resolveXUser');
    if (stored) setUser(JSON.parse(stored));
  }, []);

  const reporterName       = user?.full_name || user?.name || '';
  const reporterDepartment = user?.department || 'CSE';
  const reporterRoll       = user?.roll || user?.studentId || '';
  const reporterSession    = user?.session || '';
  const reporterHall       = user?.hall_name || '';
  const reporterGender     = user?.gender || '';
  const reporterPhone      = user?.phone || '';

  const handleFileChange = (e) => {
    const chosen = Array.from(e.target.files);
    const next = [...previews];
    const rejected = [];

    chosen.forEach(f => {
      const isImageFile = f.type.startsWith('image/') || imageFileExtensions.test(f.name);
      if (!isImageFile) {
        rejected.push(`${f.name} is not a supported image type.`);
        return;
      }

      if (f.size > maxImageSize) {
        rejected.push(`${f.name} is larger than 10 MB.`);
        return;
      }

      if (next.length >= maxImages) {
        rejected.push(`Only ${maxImages} images can be attached.`);
        return;
      }

      if (!next.find(p => p.name === f.name && p.size === f.size)) {
        next.push({ url: URL.createObjectURL(f), name: f.name, size: f.size, file: f });
      }
    });

    setPreviews(next);
    if (rejected.length > 0) {
      setStatus({ type: 'error', message: rejected[0] });
    } else {
      setStatus({ type: '', message: '' });
    }
    e.target.value = '';
  };

  const removePreview = (idx) => {
    setPreviews(prev => {
      URL.revokeObjectURL(prev[idx].url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const fileToDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
        return;
      }

      reject(new Error(`${file.name} could not be read as an image.`));
    };
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.readAsDataURL(file);
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!user) { setStatus({ type: 'error', message: 'You must be signed in to submit a report.' }); return; }
    if (!location.trim() || !description.trim()) { setStatus({ type: 'error', message: 'Please fill in all required fields.' }); return; }

    setIsSubmitting(true);
    setStatus({ type: '', message: '' });

    try {
      const images = await Promise.all(previews.map((preview) => fileToDataUrl(preview.file)));
      const result = await campusApi.issues.create(user, {
        title: `${issueType} Fault at ${location}`,
        category: issueType,
        location,
        description,
        privacy,
        images,
      });
      setStatus({ type: 'success', message: 'Issue reported successfully! Redirecting…' });
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
      setLocation(''); setDescription(''); setPreviews([]);
      setTimeout(() => navigate('/issues'), 2000);
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const lbl   = "block text-[11px] font-semibold uppercase tracking-widest text-gray-500 mb-1.5";
  const inp   = "w-full text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:border-red-400 focus:ring-2 focus:ring-red-50 focus:outline-none transition-all";
  const roInp = "w-full text-sm text-gray-800 bg-gray-100 border border-gray-200 rounded-xl px-3 py-2.5 cursor-default";

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4 pt-16 pb-12">
        <div className="flex flex-col p-8 w-full max-w-md text-center bg-white shadow-xl rounded-2xl border border-gray-100">
          <div className="w-14 h-14 mx-auto mb-4 flex items-center justify-center bg-red-50 rounded-full">
            <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m0-6v4m-7 4h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Authentication required</h2>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">Sign in to submit a campus issue report.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login" className="bg-red-600 text-white text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-red-700 transition-colors">Sign in</Link>
            <Link to="/signup" className="bg-gray-100 text-gray-700 text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-gray-200 transition-colors">Create account</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen px-4 pt-16 pb-12">
      <div className="w-full max-w-5xl bg-white shadow-xl rounded-3xl border border-gray-100 overflow-hidden">

        {/* Header */}
        <div className="flex items-center gap-3 px-8 py-5 border-b border-gray-100">
          <div className="w-9 h-9 flex items-center justify-center bg-red-50 rounded-lg">
            <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
            </svg>
          </div>
          <span className="text-base font-semibold text-red-600 uppercase tracking-wide">New campus report</span>
        </div>

        <div className="px-8 py-7">
          {status.message && (
            <div className={`mb-6 px-4 py-3 rounded-xl text-sm font-medium border ${
              status.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}>{status.message}</div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Report settings */}
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-3">Report settings</p>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className={lbl}>Privacy level</label>
                <select value={privacy} onChange={e => setPrivacy(e.target.value)} className={inp}>
                  <option value="Private">Private — you only</option>
                  <option value="Public">Public — visible to all students</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Date of incident</label>
                <input type="date" defaultValue={new Date().toISOString().split('T')[0]} className={inp} />
              </div>
              <div>
                <label className={lbl}>Issue category</label>
                <select value={issueType} onChange={e => setIssueType(e.target.value)} className={inp} required>
                  <option value="Electrical">Electrical</option>
                  <option value="Water">Water</option>
                  <option value="Internet">Internet &amp; IT</option>
                  <option value="Classroom">Classroom</option>
                  <option value="Hostel">Hostel</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Reporter name</label>
                <input type="text" value={reporterName} readOnly className={roInp} />
              </div>
            </div>

            <hr className="border-gray-100 mb-6" />

            {/* Reporter details — 3 columns */}
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-3">Reporter details</p>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div>
                <label className={lbl}>Department</label>
                <input type="text" value={reporterDepartment} readOnly className={roInp} />
              </div>
              <div>
                <label className={lbl}>Student roll</label>
                <input type="text" value={reporterRoll} readOnly className={roInp} />
              </div>
              <div>
                <label className={lbl}>Session</label>
                <input type="text" value={reporterSession} readOnly className={roInp} />
              </div>
              <div>
                <label className={lbl}>Residential hall</label>
                <input type="text" value={reporterHall} readOnly className={roInp} />
              </div>
              <div>
                <label className={lbl}>Gender</label>
                <input type="text" value={reporterGender} readOnly className={roInp} />
              </div>
              <div>
                <label className={lbl}>Phone</label>
                <input type="text" value={reporterPhone} readOnly className={roInp} />
              </div>
            </div>

            <hr className="border-gray-100 mb-6" />

            {/* Issue details */}
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-3">Issue details</p>
            <div className="flex flex-col gap-4 mb-6">
              <div>
                <label className={lbl}>Exact location <span className="text-red-500 normal-case">*</span></label>
                <input type="text" placeholder="e.g. Lab 302, CSE Department / Hostel Block C, Room 412"
                  value={location} onChange={e => setLocation(e.target.value)} className={inp} required />
              </div>
              <div>
                <label className={lbl}>Detailed description <span className="text-red-500 normal-case">*</span></label>
                <textarea placeholder="Provide a clear, detailed description of the problem…"
                  value={description} onChange={e => setDescription(e.target.value)}
                  className={`${inp} h-32 resize-none`} required />
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pt-5 border-t border-gray-100">
              {/* Upload + preview */}
              <div className="flex-1">
                <label className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 cursor-pointer hover:bg-gray-100 transition-colors text-sm text-gray-600 font-medium">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                  </svg>
                  Attach images
                  {previews.length > 0 && (
                    <span className="ml-1 bg-red-100 text-red-700 text-xs font-semibold px-1.5 py-0.5 rounded-md">{previews.length}</span>
                  )}
                  <input ref={fileRef} type="file" className="hidden" accept="image/*" multiple onChange={handleFileChange} />
                </label>
                <p className="text-xs text-gray-400 mt-1.5 mb-2">Images up to 10 MB each, max 5 files</p>

                {previews.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {previews.map((p, i) => (
                      <div key={p.url} className="relative w-[72px] h-[72px] rounded-xl overflow-hidden border border-gray-200 group">
                        <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removePreview(i)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity leading-none"
                          title="Remove"
                        >✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" disabled={isSubmitting}
                className="bg-red-600 text-white h-11 px-10 rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 active:scale-[0.98] self-end whitespace-nowrap">
                {isSubmitting ? 'Submitting…' : 'Submit report'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ComplaintPage;

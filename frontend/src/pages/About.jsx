import { Link } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import '../styles/about.css';

function About() {
  const statsRef = useRef(null);
  const statsAnimated = useRef(false);

  useEffect(() => {
    // Animate stat counters when in view
    const targets = [
      { id: 'stat-roles', target: 3, suffix: '' },
      { id: 'stat-feeds', target: 2, suffix: '' },
      { id: 'stat-stages', target: 5, suffix: '' },
      { id: 'stat-issues', target: 99, suffix: '∞' },
    ];

    const animateCount = (el, target, suffix, duration = 900) => {
      let start = 0;
      const step = target / (duration / 16);
      const interval = setInterval(() => {
        start += step;
        if (start >= target) {
          el.textContent = suffix || target;
          clearInterval(interval);
          return;
        }
        el.textContent = Math.floor(start);
      }, 16);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !statsAnimated.current) {
            statsAnimated.current = true;
            targets.forEach(({ id, target, suffix }) => {
              const el = document.getElementById(id);
              if (el) animateCount(el, target, suffix);
            });
          }
        });
      },
      { threshold: 0.3 }
    );

    if (statsRef.current) observer.observe(statsRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // Fade-in on scroll for cards
    const cards = document.querySelectorAll('.ab-feat-card, .ab-feed-card, .ab-mission-card');
    cards.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(20px)';
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e, i) => {
          if (e.isIntersecting) {
            setTimeout(() => {
              e.target.style.opacity = '1';
              e.target.style.transform = 'translateY(0)';
            }, i * 80);
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    cards.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="ab-page">

      {/* ── Hero ── */}
      <section className="ab-hero">
        <div className="ab-tag-pill">
          <span className="ab-tag-dot" />
          Smart Campus Initiative
        </div>
        <h1 className="ab-hero-title">
          A smarter way to resolve<br />
          <em>campus issues</em>
        </h1>
        <p className="ab-hero-body">
          An intelligent reporting platform that connects students, teachers, and
          campus users — turning problems into resolutions, transparently.
        </p>
        <div className="ab-hero-actions">
          <Link to="/complaint" className="ab-btn-primary">Report an Issue</Link>
          <Link to="/issues" className="ab-btn-outline">View Public Feed</Link>
        </div>
      </section>

      {/* ── Stats bar ── */}
      <div className="ab-stats-bar" ref={statsRef}>
        <div className="ab-stats-inner">
          <div className="ab-stat-item">
            <span className="ab-stat-num" id="stat-roles">3</span>
            <span className="ab-stat-lbl">User Roles</span>
          </div>
          <div className="ab-stat-item">
            <span className="ab-stat-num" id="stat-feeds">2</span>
            <span className="ab-stat-lbl">Feed Types</span>
          </div>
          <div className="ab-stat-item">
            <span className="ab-stat-num" id="stat-stages">5</span>
            <span className="ab-stat-lbl">Status Stages</span>
          </div>
          <div className="ab-stat-item">
            <span className="ab-stat-num" id="stat-issues">∞</span>
            <span className="ab-stat-lbl">Issues Tracked</span>
          </div>
        </div>
      </div>

      <div className="ab-container">

        {/* ── Mission ── */}
        <section className="ab-section">
          <p className="ab-section-label">Our Mission</p>
          <div className="ab-mission-card">
            <div className="ab-mission-quote">
              <span className="ab-quote-mark">"</span>
              <blockquote>
                Every campus problem deserves to be heard, tracked, and resolved —
                not ignored and forgotten.
              </blockquote>
            </div>
            <div className="ab-flow">
              {[
                'Student submits an issue with details & photo',
                'Issue is logged with a unique tracking ID',
                'Campus team reviews and takes action',
                'Resolution is posted and issue is closed',
              ].map((text, i) => (
                <div key={i}>
                  <div className="ab-flow-step">
                    <div className="ab-step-num">{i + 1}</div>
                    <div className="ab-step-text">{text}</div>
                  </div>
                  {i < 3 && <div className="ab-flow-connector" />}
                </div>
              ))}
            </div>
          </div>
        </section>

        <hr className="ab-divider" />

        {/* ── Features ── */}
        <section className="ab-section">
          <p className="ab-section-label">Key Features</p>
          <h2 className="ab-section-title">Everything needed to manage campus issues</h2>
          <p className="ab-section-body" style={{ marginBottom: '32px' }}>
            Designed for real campus workflows — from submission to resolution,
            every step is clear, tracked, and accountable.
          </p>
          <div className="ab-features-grid">
            {[
              {
                icon: 'ti-edit',
                color: 'var(--sage)',
                iconColor: 'var(--navy)',
                title: 'Issue Submission',
                body: 'Students upload issues with descriptions, photos, and location. Each report gets a unique ID for tracking throughout its lifecycle.',
              },
              {
                icon: 'ti-checks',
                color: 'var(--success-bg)',
                iconColor: 'var(--success)',
                title: 'Real-time Resolution Tracking',
                body: 'Campus teams update issue status live — Under Review, In Progress, or Resolved — so reporters always know what\'s happening.',
              },
              {
                icon: 'ti-users',
                color: 'var(--sage)',
                iconColor: 'var(--teal)',
                title: 'Role-Based Access Control',
                body: 'Students and campus teams share a clear reporting flow — helping every report reach the right people quickly.',
              },
              {
                icon: 'ti-archive',
                color: 'var(--warning-bg)',
                iconColor: 'var(--warning)',
                title: 'Issue History & Archive',
                body: 'All closed issues are archived and searchable. Identify recurring patterns and make data-driven decisions to improve campus life.',
              },
            ].map(({ icon, color, iconColor, title, body }) => (
              <div className="ab-feat-card" key={title}>
                <div className="ab-feat-icon" style={{ background: color }}>
                  <i className={`ti ${icon}`} style={{ fontSize: '20px', color: iconColor }} aria-hidden="true" />
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </section>

        <hr className="ab-divider" />

        {/* ── Feed System ── */}
        <section className="ab-section">
          <p className="ab-section-label">Feed System</p>
          <h2 className="ab-section-title">Public visibility. Private security.</h2>
          <p className="ab-section-body" style={{ marginBottom: '32px' }}>
            Not every issue should be public. Our dual-feed system gives
            flexibility without sacrificing transparency.
          </p>
          <div className="ab-feed-cards">
            <div className="ab-feed-card">
              <div className="ab-feed-icon" style={{ background: 'var(--sage)' }}>
                <i className="ti ti-world" style={{ fontSize: '22px', color: 'var(--navy)' }} aria-hidden="true" />
              </div>
              <h3>Public Feed</h3>
              <p>
                Community-wide visibility. All campus members can view, follow
                progress, and stay informed about issues that affect everyone.
              </p>
              <ul>
                <li>Visible to all logged-in users</li>
                <li>Shows status updates in real time</li>
                <li>Builds campus accountability</li>
                <li>Encourages community reporting</li>
              </ul>
            </div>
            <div className="ab-feed-card">
              <div className="ab-feed-icon" style={{ background: 'var(--sage)' }}>
                <i className="ti ti-lock" style={{ fontSize: '22px', color: 'var(--teal)' }} aria-hidden="true" />
              </div>
              <h3>Private Feed</h3>
              <p>
                Sensitive issues are restricted to authorized staff only —
                protecting student privacy while ensuring the right people take action.
              </p>
              <ul>
                <li>Restricted to authorized campus users</li>
                <li>Protects sensitive personal reports</li>
                <li>Secure resolution workflow</li>
                <li>Confidential issue handling</li>
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* ── CTA ── */}
      <section className="ab-cta">
        <h2>Ready to make your campus safer?</h2>
        <p>
          Start reporting issues with the full context campus teams need to move
          from problem to resolution faster.
        </p>
        <div className="ab-cta-actions">
          <Link to="/signup" className="ab-cta-btn-outline">Create account</Link>
          <Link to="/login" className="ab-cta-btn-solid">Sign in</Link>
        </div>
      </section>
    </div>
  );
}

export default About;
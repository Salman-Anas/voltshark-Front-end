import { useEffect, useId, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion.js';
import { admin } from '../lib/api.js';
import Logo from '../components/Logo.jsx';
import './AdminLogin.css';

// Full-page login, or an overlay (`notice` set) when a session ends while the admin is open.
export default function AdminLogin({ onLogin, notice }) {
  const id = useId();
  const root = useRef(null);
  const userInput = useRef(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    userInput.current?.focus();
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .from('.alogin__strip', { opacity: 0, duration: 0.8, stagger: 0.12, ease: 'rough({ strength: 3, points: 12, taper: "out", randomize: true })' })
        .from('.alogin__card', { y: 40, autoAlpha: 0, duration: 0.8, ease: 'expo.out' }, 0.15)
        .from('.alogin__card > *', { y: 16, autoAlpha: 0, stagger: 0.06, duration: 0.5, ease: 'power3.out' }, 0.3);
    }, root);
    return () => ctx.revert();
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setSending(true);
    setError('');
    try {
      const res = await admin.login(username.trim(), password);
      onLogin(res);
    } catch (err) {
      setError(err.error);
      setPassword('');
      if (!prefersReducedMotion()) gsap.fromTo('.alogin__card', { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={`alogin${notice ? ' alogin--overlay' : ''}`} ref={root} role={notice ? 'dialog' : undefined} aria-modal={notice ? 'true' : undefined} aria-labelledby={`${id}-title`}>
      <div className="alogin__strips" aria-hidden="true">
        <span className="alogin__strip" />
        <span className="alogin__strip" />
      </div>

      <form className="alogin__card" onSubmit={submit} noValidate>
        <div className="alogin__brand">
          <Logo />
          <span className="admin__tag">Admin</span>
        </div>
        <div>
          <h1 id={`${id}-title`}>{notice ? 'Log in again' : 'Welcome back'}</h1>
          <p className="alogin__sub">{notice || 'Log in to manage models, prices and order forms.'}</p>
        </div>

        <div className="field">
          <label htmlFor={`${id}-user`}>Username</label>
          <input
            ref={userInput}
            id={`${id}-user`}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-invalid={error ? 'true' : undefined}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-pass`}>Password</label>
          <div className="alogin__pass">
            <input
              id={`${id}-pass`}
              name="password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? `${id}-err` : undefined}
            />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {show && <path d="M4 4l16 16" />}
              </svg>
            </button>
          </div>
        </div>

        <p className="alogin__error" id={`${id}-err`} role="alert">{error}</p>

        <button className={`btn btn--gold alogin__submit${sending ? ' is-sending' : ''}`} type="submit" disabled={sending}>
          <span className="alogin__charge" aria-hidden="true" />
          {sending ? 'Checking…' : 'Log in'}
        </button>
        {!notice && <a className="alogin__back" href="/">← Back to the site</a>}
      </form>
    </div>
  );
}

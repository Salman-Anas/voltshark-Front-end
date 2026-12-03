import { useEffect, useState } from 'react';
import { admin, getToken, setToken } from '../lib/api.js';
import Admin from './Admin.jsx';
import AdminLogin from './AdminLogin.jsx';
import { setPageMeta } from '../lib/seo.js';

// Shows the login screen until the admin is logged in. If the session ends later (expiry or logout elsewhere),
// the admin stays on screen behind a login overlay so unsaved edits aren't lost.
export default function AdminGate() {
  const [state, setState] = useState(() => (getToken() ? 'checking' : 'out')); // checking | in | out
  const [username, setUsername] = useState('');
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'Voltshark admin', description: 'Voltshark admin panel.', path: '/admin', noindex: true });
    document.body.classList.remove('is-loading');
    if (state !== 'checking') return;
    admin
      .me()
      .then((me) => {
        setUsername(me.username);
        setState('in');
      })
      .catch(() => {
        setToken(null);
        setState('out');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onLoggedOut = () => setExpired(true);
    window.addEventListener('voltshark:admin-logged-out', onLoggedOut);
    return () => window.removeEventListener('voltshark:admin-logged-out', onLoggedOut);
  }, []);

  const loggedIn = (res) => {
    setUsername(res.username);
    setExpired(false);
    setState('in');
    window.dispatchEvent(new Event('voltshark:admin-logged-in'));
  };

  const logout = async () => {
    await admin.logout().catch(() => {});
    setExpired(false);
    setState('out');
  };

  if (state === 'checking') return <div className="alogin alogin--checking" aria-busy="true" aria-label="Checking your login" />;
  if (state === 'out') return <AdminLogin onLogin={loggedIn} />;
  return (
    <>
      <Admin username={username} onLogout={logout} />
      {expired && <AdminLogin onLogin={loggedIn} notice="Your session has ended. Log in again to carry on; anything you haven't saved is still here." />}
    </>
  );
}

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from './ProtectedRoute';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={token ? getHomeRouteForRole(role) : '/'}
          className="brand"
        >
          <span className="brand-mark">+</span>
          <span>
            Medi<span className="brand-accent">Slot</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Login
            </Link>
          )}
          {token && role === 'patient' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}
          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              Doctor Panel
            </Link>
          )}
          {token && role === 'admin' && (
            <Link to="/admin" className={isActive('/admin')}>
              Admin Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="user-badge">
              <span>{user?.name || 'User'}</span>
              <span className="role-chip">{role}</span>
            </span>
            <button type="button" className="btn btn-ghost-dark btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

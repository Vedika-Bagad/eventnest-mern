import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/events" className="brand">EventNest</Link>
      <div className="nav-links">
        {user ? (
          <>
            <Link to="/events">Events</Link>
            {user.role === 'student' && <Link to="/my-tickets">My Tickets</Link>}
            {user.role === 'admin' && <Link to="/admin">Admin</Link>}
            {user.role === 'admin' && <Link to="/checkin">Check-in</Link>}
            <span className="user-name">{user.name}</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/signup">Signup</Link>
          </>
        )}
      </div>
    </nav>
  );
}
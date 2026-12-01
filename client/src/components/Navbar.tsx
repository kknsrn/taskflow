import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/store';
import { logout } from '../features/auth/authSlice';
import { api } from '../app/api';
import Avatar from './Avatar';

export default function Navbar() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <div className="inner">
        <Link to="/" className="brand">✅ TaskFlow</Link>
        <div className="spacer" />
        {user ? (
          <>
            <Avatar id={user._id} name={user.name} size={30} />
            <span className="hide-sm">{user.name}</span>
            <button
              className="btn sm"
              onClick={() => {
                dispatch(logout());
                dispatch(api.util.resetApiState());
                navigate('/login');
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" className="btn sm primary">Login</Link>
        )}
      </div>
    </header>
  );
}

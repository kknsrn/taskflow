import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import BoardsPage from './pages/BoardsPage';
import BoardPage from './pages/BoardPage';

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<BoardsPage />} />
            <Route path="/boards/:id" element={<BoardPage />} />
          </Route>
          <Route path="*" element={<div className="container empty">Page not found</div>} />
        </Routes>
      </main>
    </>
  );
}

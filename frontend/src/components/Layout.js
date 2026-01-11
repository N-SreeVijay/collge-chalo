import Header from './Header';
import './Layout.css';

export default function Layout({ children, user, onLogout }) {
  return (
    <div className="layout">
      <Header user={user} onLogout={onLogout} />
      <main className="layout-main">
        {children}
      </main>
    </div>
  );
}

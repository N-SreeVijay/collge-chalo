import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import './Header.css';

export default function Header({ user, onLogout }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-left">
          <h1 className="logo">📚 RAG Portal</h1>
        </div>

        <div className="header-right">
          <ThemeToggle />
          
          <div className="user-menu">
            {user ? (
              <>
                <button 
                  className="user-button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                  {user.username} <span className="dropdown-arrow">▼</span>
                </button>
                
                {dropdownOpen && (
                  <div className="dropdown-menu">
                    <div className="dropdown-item">{user.email}</div>
                    <button 
                      className="dropdown-item logout-btn"
                      onClick={() => {
                        setDropdownOpen(false);
                        onLogout();
                      }}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="auth-status">Not logged in</div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

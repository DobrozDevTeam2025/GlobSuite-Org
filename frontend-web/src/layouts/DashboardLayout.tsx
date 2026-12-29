import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, Menu, Moon, Search, Sun } from 'lucide-react';
import { NavigationDrawer } from '../components/NavigationDrawer';

export const DashboardLayout: React.FC = () => {
  const { theme, toggleTheme } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%', overflowX: 'hidden' }}>
      <NavigationDrawer
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Body Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Header Bar */}
        <header
          style={{
            height: '68px',
            backgroundColor: 'var(--gs-card-bg)',
            borderBottom: '1px solid var(--gs-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            gap: '12px',
            position: 'sticky',
            top: 0,
            zIndex: 30,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="gs-btn-secondary gs-mobile-menu-btn"
              style={{ padding: '8px' }}
              aria-label="Open navigation drawer"
            >
              <Menu size={20} />
            </button>

            {/* Search Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', maxWidth: '380px', position: 'relative' }}>
              <Search size={18} color="var(--gs-text-secondary)" style={{ position: 'absolute', left: '12px' }} />
              <input
                type="text"
                placeholder="Search BOEs, shipments, documents..."
                className="gs-input"
                style={{ paddingLeft: '38px', height: '40px' }}
              />
            </div>
          </div>

          {/* Right Header Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={toggleTheme}
              className="gs-btn-secondary"
              style={{ padding: '8px 12px' }}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
              <span style={{ fontSize: '13px' }}>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </button>

            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setNotificationOpen(!notificationOpen)}
                className="gs-btn-secondary"
                style={{ padding: '8px', position: 'relative' }}
                aria-label="Notifications"
              >
                <Bell size={18} />
                <span
                  style={{
                    position: 'absolute',
                    top: '4px',
                    right: '4px',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#EF4444',
                  }}
                />
              </button>

              {notificationOpen && (
                <div
                  className="gs-card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '48px',
                    width: '320px',
                    padding: '16px',
                    zIndex: 50,
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '12px' }}>System Notifications</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '13px', padding: '8px', borderRadius: '6px', backgroundColor: 'var(--gs-hover-bg)' }}>
                      <strong>BOE Alert:</strong> Query deadline approaching on BOE-IN-2026-0001.
                    </div>
                    <div style={{ fontSize: '13px', padding: '8px', borderRadius: '6px', backgroundColor: 'var(--gs-hover-bg)' }}>
                      <strong>Customs Release:</strong> BOE-US-2026-0002 marked RELEASED.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

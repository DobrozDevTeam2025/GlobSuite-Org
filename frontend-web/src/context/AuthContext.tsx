import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../api/client';

export interface User {
  id: number;
  uuid: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  company?: number;
  company_name?: string;
  company_type_code?: string;
  is_platform_admin: boolean;
  is_company_admin: boolean;
  platform_role?: string;
  company_role?: string;
  mfa_enabled?: boolean;
}

export interface Company {
  id: number;
  name: string;
  registration_number: string;
  country: string;
  industry: string;
  status: string;
  distribution_level: number;
}

interface AuthContextType {
  user: User | null;
  company: Company | null;
  portalType: 'super_admin' | 'distributor' | 'customer';
  licensedModules: string[];
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  login: (access: string, refresh: string, userData: User, portal: string) => void;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [portalType, setPortalType] = useState<'super_admin' | 'distributor' | 'customer'>('customer');
  const [licensedModules, setLicensedModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedTheme = (localStorage.getItem('globsuite_theme') as 'light' | 'dark') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const token = localStorage.getItem('globsuite_access_token');
    if (token) {
      refreshProfile().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const logout = () => {
    const refresh = localStorage.getItem('globsuite_refresh_token');
    const access = localStorage.getItem('globsuite_access_token');
    if (access && refresh) {
      apiClient.post('/auth/logout/', { refresh }).catch(() => {});
    }
    localStorage.removeItem('globsuite_access_token');
    localStorage.removeItem('globsuite_refresh_token');
    setUser(null);
    setCompany(null);
    setLicensedModules([]);
  };

  useEffect(() => {
    if (!user) return;
    let timer: number;
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        logout();
        window.location.href = '/login';
      }, IDLE_TIMEOUT_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [user]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('globsuite_theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  const refreshProfile = async () => {
    try {
      const res = await apiClient.get('/auth/me/');
      setUser(res.data.user);
      setCompany(res.data.company);
      setLicensedModules(res.data.licensed_modules || []);

      if (res.data.is_platform_admin) {
        setPortalType('super_admin');
      } else if (res.data.company && res.data.company.distribution_level > 0 && res.data.company.company_type?.can_distribute) {
        setPortalType('distributor');
      } else {
        setPortalType('customer');
      }
    } catch {
      logout();
    }
  };

  const login = (access: string, refresh: string, userData: User, portal: string) => {
    localStorage.setItem('globsuite_access_token', access);
    localStorage.setItem('globsuite_refresh_token', refresh);
    setUser(userData);
    setPortalType(portal as any);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        portalType,
        licensedModules,
        theme,
        toggleTheme,
        login,
        logout,
        refreshProfile,
        isAuthenticated: !!user,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

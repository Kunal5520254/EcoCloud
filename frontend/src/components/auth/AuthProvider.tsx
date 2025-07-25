'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface AuthContextType {
  isAuthenticated: boolean;
  login: (token: string) => void;
  logout: () => void;
  user: { email: string; role: string } | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ email: string; role: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check for existing auth token (client-side only)
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('smartgreen_auth');
      const userData = localStorage.getItem('smartgreen_user');

      console.log('Auth check:', { token, userData }); // Debug log

      if (token && userData) {
        try {
          const parsedUser = JSON.parse(userData);
          setIsAuthenticated(true);
          setUser(parsedUser);
          console.log('User authenticated:', parsedUser); // Debug log
        } catch (error) {
          console.error('Error parsing user data:', error);
          // Clear invalid data
          localStorage.removeItem('smartgreen_auth');
          localStorage.removeItem('smartgreen_user');
        }
      }
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    // Redirect logic
    if (!isLoading) {
      console.log('Redirect check:', { isAuthenticated, pathname }); // Debug log
      if (!isAuthenticated && pathname !== '/') {
        console.log('Redirecting to login'); // Debug log
        router.push('/');
      } else if (isAuthenticated && pathname === '/') {
        console.log('Redirecting to dashboard'); // Debug log
        router.push('/dashboard');
      }
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  const login = (token: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('smartgreen_auth', token);

      // Extract user info from email (demo purposes)
      const email = localStorage.getItem('demo_email') || 'admin@smartgreen.com';
      const role = email.includes('admin') ? 'Admin' :
                   email.includes('operator') ? 'Operator' : 'Viewer';

      const userData = { email, role };
      localStorage.setItem('smartgreen_user', JSON.stringify(userData));

      setIsAuthenticated(true);
      setUser(userData);
    }
    router.push('/dashboard');
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('smartgreen_auth');
      localStorage.removeItem('smartgreen_user');
      localStorage.removeItem('demo_email');
    }
    setIsAuthenticated(false);
    setUser(null);
    router.push('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-blue-500 rounded-2xl flex items-center justify-center shadow-2xl mx-auto mb-4">
            <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-gray-600 dark:text-gray-400">Loading SmartGreen Cloud...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout, user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


// /src/context/AuthContext.tsx
"use client";

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useModal } from './ModalContext';
import { LoginModal } from '@/components/auth/LoginModal';

interface AuthContextType {
  isLoggedIn: boolean;
  user: { name: string; email: string } | null;
  openLoginModal: (onLoginSuccess?: () => void) => void;
  logout: () => void;
  // A mock login function for the modal to use
  login: (email: string, pass: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const { openModal, closeModal } = useModal();

  const login = useCallback((email: string, pass: string) => {
    // In a real app, you would verify credentials here
    console.log(`Attempting login for ${email}`);
    setUser({ name: "Test User", email: email });
    setIsLoggedIn(true);
    closeModal();
  }, [closeModal]);

  const logout = useCallback(() => {
    setUser(null);
    setIsLoggedIn(false);
  }, []);

  const openLoginModal = useCallback((onLoginSuccess?: () => void) => {
    openModal(
        <LoginModal 
            onLogin={(email, pass) => {
                login(email, pass);
                if(onLoginSuccess) onLoginSuccess();
            }}
        />
    );
  }, [openModal, login]);

  return (
    <AuthContext.Provider value={{ isLoggedIn, user, openLoginModal, logout, login }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

'use client';

import React from 'react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { useAuth } from '@/context/AuthContext';

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBEFEB] text-[#202024] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-[#514D4D] font-medium">Loading AI Powered CV builder and Interview preparation platform...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBEFEB] text-[#202024] flex flex-col font-sans relative w-full overflow-x-hidden">
      <Navbar />
      <div className="flex flex-1 w-full min-w-0 pt-16 md:pl-60 lg:pl-64">
        <Sidebar />
        <main className="flex-1 min-w-0 p-3 sm:p-6 md:p-8 max-w-7xl mx-auto w-full pb-20 md:pb-8">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
};

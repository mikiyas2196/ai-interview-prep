'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard,
  UserCheck,
  Briefcase,
  PlayCircle,
  Video,
  Menu,
  X,
  Brain,
  Sliders,
  LogOut,
  Sparkles,
  FileText
} from 'lucide-react';

export const MobileNav: React.FC = () => {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const bottomItems = [
    { labelKey: 'nav.dashboard', defaultLabel: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { labelKey: 'nav.profile', defaultLabel: 'Profile', href: '/profile', icon: UserCheck },
    { labelKey: 'nav.cv_builder', defaultLabel: 'CV Builder', href: '/cv-builder', icon: FileText, badge: 'AI' },
    { labelKey: 'nav.practice', defaultLabel: 'Practice', href: '/practice', icon: PlayCircle },
    { labelKey: 'nav.mock', defaultLabel: 'Mock', href: '/mock-interview', icon: Video, badge: 'Live' },
  ];

  const drawerItems = [
    { labelKey: 'nav.dashboard', defaultLabel: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { labelKey: 'nav.profile', defaultLabel: 'Candidate Profile', href: '/profile', icon: UserCheck },
    { labelKey: 'nav.cv_builder', defaultLabel: 'AI CV Builder', href: '/cv-builder', icon: FileText, badge: 'AI 5 Templates' },
    { labelKey: 'nav.jobs', defaultLabel: 'Target Jobs', href: '/jobs', icon: Briefcase },
    { labelKey: 'nav.practice', defaultLabel: 'Practice Mode', href: '/practice', icon: PlayCircle },
    { labelKey: 'nav.mock', defaultLabel: 'Mock Interview', href: '/mock-interview', icon: Video },
    { labelKey: 'nav.memories', defaultLabel: 'AI Memory Settings', href: '/memories', icon: Brain },
    { labelKey: 'nav.settings', defaultLabel: 'Settings', href: '/settings', icon: Sliders },
  ];

  return (
    <>
      {/* Smartphone Slide-Over Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col bg-[#FFF9F5]/95 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="p-4 border-b border-[#EEE9E7] flex items-center justify-between bg-white">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-[#FFF0EA] text-[#F45B3D] rounded-lg border border-[#FFE8D5]">
                <Brain className="w-5 h-5" />
              </div>
              <span className="font-bold text-[#202024] text-sm truncate">{t('header.title', 'AI Powered CV builder and Interview preparation platform')}</span>
            </div>
            <button
              onClick={() => setDrawerOpen(false)}
              className="p-2 text-[#514D4D] hover:text-[#202024] rounded-xl bg-[#FFF9F5] border border-[#EEE9E7]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            <div className="px-3 py-2 text-[11px] font-semibold text-[#777477] uppercase tracking-wider">
              {t('nav.platform_navigation', 'Platform Navigation')}
            </div>
            {drawerItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#F45B3D] text-white shadow-sm'
                      : 'text-[#514D4D] hover:bg-white'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-[#777477]'}`} />
                  <span>{t(item.labelKey, item.defaultLabel)}</span>
                </Link>
              );
            })}
          </div>

          {user && (
            <div className="p-4 border-t border-[#EEE9E7] bg-white">
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center space-x-2 p-3 bg-[#FFF0EA] border border-[#FFE8D5] text-[#D9432A] rounded-full text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('header.logout', 'Logout')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Touch-friendly Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EEE9E7] px-2 py-1.5 flex items-center justify-around md:hidden">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium transition-all relative ${
                isActive ? 'text-[#F45B3D] font-bold scale-105' : 'text-[#777477] hover:text-[#202024]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-[#F45B3D]' : 'text-[#777477]'}`} />
                {item.badge && (
                  <span className="absolute -top-1 -right-2 bg-[#F45B3D] text-white font-extrabold text-[8px] px-1 rounded-full">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="truncate max-w-[56px] text-[10px]">{t(item.labelKey, item.defaultLabel)}</span>
            </Link>
          );
        })}

        {/* Expandable Menu Toggle Button */}
        <button
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] text-[#777477] hover:text-[#202024]"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>
    </>
  );
};

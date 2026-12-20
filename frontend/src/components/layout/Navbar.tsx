'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { User, LogOut, Brain, Sparkles, Settings, Globe } from 'lucide-react';
import Link from 'next/link';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const toggleLanguage = () => {
    const nextLang = language === 'en' ? 'am' : 'en';
    setLanguage(nextLang);
  };

  return (
    <header className="h-16 border-b border-[#EEE9E7] bg-white/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between fixed top-0 left-0 right-0 z-40 w-full min-w-0">
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
        <div className="bg-[#FFF0EA] p-1.5 sm:p-2 rounded-xl border border-[#FFE8D5] text-[#F45B3D] shrink-0">
          <Brain className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-bold text-[#202024] text-xs sm:text-sm md:text-base flex items-center gap-1.5 sm:gap-2 truncate">
            <span className="truncate">{t('header.title', 'AI Powered CV builder and Interview preparation platform')}</span>
            <span className="bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5] text-[10px] sm:text-xs px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold shrink-0">
              <Sparkles className="w-3 h-3 text-[#F45B3D]" />
              <span className="hidden sm:inline">{t('header.memory_active', 'Memory Active')}</span>
              <span className="sm:hidden">Active</span>
            </span>
          </h1>
          <p className="text-xs text-[#777477] hidden lg:block truncate">
            {user?.profile?.professional_headline || t('header.subtitle', 'Personalized Preparation Engine')}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        {/* Quick Language Toggle */}
        <button
          onClick={toggleLanguage}
          className="flex items-center space-x-1 sm:space-x-1.5 px-2.5 py-1.5 rounded-full border border-[#EEE9E7] bg-[#FFF9F5] text-[#202024] hover:bg-[#FFE8D5] text-xs transition-colors shrink-0 cursor-pointer"
          title="Switch Language / ቋንቋ ቀይር"
        >
          <Globe className="w-3.5 h-3.5 text-[#F45B3D] shrink-0" />
          <span className="font-semibold">{language === 'en' ? 'EN' : 'አማ'}</span>
        </button>

        {user ? (
          <div className="flex items-center space-x-1.5 sm:space-x-3">
            <Link
              href="/settings"
              className="p-1.5 sm:p-2 text-[#514D4D] hover:text-[#202024] hover:bg-[#FFF9F5] rounded-full transition-colors shrink-0"
              title={t('nav.settings', 'Settings')}
            >
              <Settings className="w-4 sm:w-5 h-4 sm:h-5" />
            </Link>
            <div className="h-4 w-px bg-[#EEE9E7] hidden sm:block" />
            <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
              <div className="w-7 sm:w-8 h-7 sm:h-8 rounded-full bg-[#161618] text-white flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="hidden xl:block text-left min-w-0">
                <div className="text-xs font-semibold text-[#202024] truncate max-w-[120px]">{user.name}</div>
                <div className="text-[10px] text-[#777477] truncate max-w-[120px]">{user.email}</div>
              </div>
            </div>
            <button
              onClick={logout}
              className="p-1.5 sm:p-2 text-[#514D4D] hover:text-[#D9432A] hover:bg-[#FFF0EA] rounded-full transition-colors cursor-pointer shrink-0"
              title={t('header.logout', 'Logout')}
            >
              <LogOut className="w-4 sm:w-5 h-4 sm:h-5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center space-x-2 sm:space-x-3 text-xs sm:text-sm">
            <Link href="/login" className="text-[#514D4D] hover:text-[#202024] font-medium transition-colors">
              {t('header.sign_in', 'Sign In')}
            </Link>
            <Link
              href="/register"
              className="bg-[#161618] hover:bg-[#2b2b30] text-white px-3.5 py-1.5 rounded-full font-semibold transition-colors"
            >
              {t('header.get_started', 'Get Started')}
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

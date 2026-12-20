'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import {
  LayoutDashboard,
  UserCheck,
  Briefcase,
  PlayCircle,
  Video,
  Brain,
  Sliders,
  ChevronRight,
  FileText
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { t } = useLanguage();

  const navItems = [
    { labelKey: 'nav.dashboard', defaultLabel: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { labelKey: 'nav.profile', defaultLabel: 'Candidate Profile', href: '/profile', icon: UserCheck },
    { labelKey: 'nav.cv_builder', defaultLabel: 'AI CV Builder', href: '/cv-builder', icon: FileText, badgeKey: 'nav.badge.ai', defaultBadge: 'AI 5 Templates' },
    { labelKey: 'nav.jobs', defaultLabel: 'Target Jobs', href: '/jobs', icon: Briefcase },
    { labelKey: 'nav.practice', defaultLabel: 'Practice Mode', href: '/practice', icon: PlayCircle },
    { labelKey: 'nav.mock', defaultLabel: 'Mock Interview', href: '/mock-interview', icon: Video, badgeKey: 'nav.badge.ai_live', defaultBadge: 'AI Live' },
    { labelKey: 'nav.memories', defaultLabel: 'AI Memory Settings', href: '/memories', icon: Brain },
    { labelKey: 'nav.settings', defaultLabel: 'Settings', href: '/settings', icon: Sliders },
  ];

  return (
    <aside className="w-60 lg:w-64 shrink-0 border-r border-[#EEE9E7] bg-white text-[#514D4D] flex flex-col justify-between hidden md:flex fixed top-16 left-0 bottom-0 z-30 overflow-y-auto scrollbar-thin">
      <div className="p-4 space-y-1">
        <div className="px-3 py-2 text-[11px] font-semibold text-[#777477] uppercase tracking-wider">
          {t('nav.platform_navigation', 'Platform Navigation')}
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href));
            const translatedLabel = t(item.labelKey, item.defaultLabel);
            const translatedBadge = item.badgeKey ? t(item.badgeKey, item.defaultBadge) : null;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#F45B3D] text-white shadow-sm'
                    : 'text-[#514D4D] hover:text-[#202024] hover:bg-[#FFF9F5]'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-white' : 'text-[#777477] group-hover:text-[#F45B3D]'}`} />
                  <span>{translatedLabel}</span>
                </div>
                {translatedBadge ? (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5]'
                  }`}>
                    {translatedBadge}
                  </span>
                ) : (
                  <ChevronRight className={`w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity ${isActive ? 'opacity-100 text-white' : 'text-[#777477]'}`} />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-[#EEE9E7]">
        <div className="bg-[#FFF9F5] rounded-xl p-3.5 border border-[#EEE9E7] text-xs">
          <div className="flex items-center justify-between text-[#202024] font-semibold mb-1">
            <span>Memory Engine</span>
            <span className="text-[#16A34A] bg-[#DDF3E5] px-2 py-0.5 rounded-full font-mono text-[10px]">{t('common.active', 'ACTIVE')}</span>
          </div>
          <p className="text-[#514D4D] text-[11px] leading-relaxed">
            {t('header.subtitle', 'Continuously personalizing practice based on your history.')}
          </p>
        </div>
      </div>
    </aside>
  );
};

'use client';

import React from 'react';
import { Brain, Sparkles, Volume2, Mic, Activity } from 'lucide-react';

export type AIAvatarState = 'idle' | 'speaking' | 'listening' | 'evaluating';

interface AIAvatarVisualizerProps {
  state?: AIAvatarState;
  interviewerName?: string;
  subtitle?: string;
}

export const AIAvatarVisualizer: React.FC<AIAvatarVisualizerProps> = ({
  state = 'idle',
  interviewerName = 'Senior AI Technical Interviewer',
  subtitle = 'Tailoring behavioral & technical questions to your candidate profile',
}) => {
  return (
    <div className="bg-white border border-[#EEE9E7] p-4 sm:p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
      <div className="flex items-center space-x-4">
        {/* Animated AI Avatar Container */}
        <div className="relative shrink-0">
          {/* Pulsing Aura Ring */}
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${
              state === 'speaking'
                ? 'bg-[#F45B3D] shadow-[0_4px_20px_rgba(244,91,61,0.3)] animate-pulse ring-4 ring-[#FFF0EA]'
                : state === 'listening'
                ? 'bg-[#16A34A] shadow-[0_4px_20px_rgba(22,163,74,0.25)] ring-4 ring-[#DDF3E5]'
                : state === 'evaluating'
                ? 'bg-[#F45B3D] shadow-[0_4px_20px_rgba(244,91,61,0.25)] animate-spin'
                : 'bg-[#FFF0EA] border border-[#F45B3D]/40'
            }`}
          >
            <Brain className="w-8 h-8 text-white" />
          </div>

          {/* Status Indicator Dot */}
          <span
            className={`w-4 h-4 rounded-full border-2 border-white absolute -bottom-1 -right-1 ${
              state === 'speaking'
                ? 'bg-[#F45B3D] animate-ping'
                : state === 'listening'
                ? 'bg-emerald-400 animate-bounce'
                : state === 'evaluating'
                ? 'bg-amber-400'
                : 'bg-[#16A34A]'
            }`}
          />
        </div>

        {/* Title & Subtitle */}
        <div>
          <div className="flex items-center space-x-2 flex-wrap">
            <h3 className="font-bold text-[#202024] text-base sm:text-lg">{interviewerName}</h3>
            <span
              className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                state === 'speaking'
                  ? 'bg-[#FFF0EA] text-[#F45B3D] border-[#FFE8D5]'
                  : state === 'listening'
                  ? 'bg-[#DDF3E5]/70 text-[#15803D] border-[#86EFAC]'
                  : state === 'evaluating'
                  ? 'bg-[#FFF0EA] text-[#C2410C] border-[#FED7AA]'
                  : 'bg-[#FFE8D5] text-[#514D4D] border-[#EEE9E7]'
              }`}
            >
              {state === 'speaking' && <Volume2 className="w-3 h-3 animate-pulse" />}
              {state === 'listening' && <Mic className="w-3 h-3 animate-pulse" />}
              {state === 'evaluating' && <Activity className="w-3 h-3 animate-spin" />}
              {state === 'idle' && <Sparkles className="w-3 h-3 text-[#F45B3D]" />}
              <span>
                {state === 'speaking'
                  ? 'AI Speaking...'
                  : state === 'listening'
                  ? 'Listening to Candidate...'
                  : state === 'evaluating'
                  ? 'Evaluating Answer...'
                  : 'AI Interviewer Active'}
              </span>
            </span>
          </div>
          <p className="text-xs text-[#514D4D] mt-1 max-w-md">{subtitle}</p>
        </div>
      </div>

      {/* Audio Spectrum Waveform Animation Bars */}
      <div className="flex items-center space-x-1 h-8 bg-[#FFF9F5] px-4 py-1.5 rounded-xl border border-[#EEE9E7]">
        {[40, 75, 30, 90, 50, 80, 45, 100, 60, 35, 70, 85].map((height, i) => (
          <span
            key={i}
            className={`w-1 rounded-full transition-all duration-300 ${
              state === 'speaking'
                ? 'bg-gradient-to-t from-indigo-500 to-purple-400 animate-pulse'
                : state === 'listening'
                ? 'bg-gradient-to-t from-emerald-500 to-teal-400'
                : 'bg-[#EEE9E7]'
            }`}
            style={{
              height: state === 'speaking' || state === 'listening' ? `${Math.max(20, (height * (i % 3 + 1)) % 100)}%` : '20%',
              animationDelay: `${i * 0.08}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

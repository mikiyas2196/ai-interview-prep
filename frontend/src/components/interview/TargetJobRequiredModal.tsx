'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  AlertCircle,
  ArrowRight,
  X,
  Sparkles,
  Layers,
  FileSpreadsheet
} from 'lucide-react';

interface TargetJobRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'practice' | 'mock';
}

export const TargetJobRequiredModal: React.FC<TargetJobRequiredModalProps> = ({
  isOpen,
  onClose,
  mode = 'practice',
}) => {
  const router = useRouter();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#FFF9F5]/90 backdrop-blur-sm animate-fade-in">
      <div className="bg-white border border-[#FED7AA] rounded-2xl max-w-lg w-full p-6 text-[#202024] shadow-2xl relative space-y-5">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#514D4D] hover:text-[#202024] p-1.5 rounded-lg hover:bg-[#FFE8D5] transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-4">
          <div className="p-3 bg-[#FFE8D5] border border-[#FED7AA] rounded-2xl text-[#C2410C] shrink-0">
            <Briefcase className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFE8D5] text-[#C2410C] border border-[#FED7AA]">
              <AlertCircle className="w-3.5 h-3.5" />
              Target Job Required
            </div>
            <h2 className="text-xl font-bold text-[#202024]">
              Please Insert a Target Job First
            </h2>
          </div>
        </div>

        <div className="bg-[#FFF9F5]/90 border border-[#EEE9E7] rounded-xl p-4 space-y-2 text-xs leading-relaxed text-[#514D4D]">
          <p>
            You cannot start <span className="font-semibold text-[#C2410C] capitalize">{mode} mode</span> without inserting a target job vacancy.
          </p>
          <p className="text-[#514D4D]">
            The AI generates questions based on <strong className="text-[#202024]">both your Candidate Profile and the Target Job</strong> requirements (job description, tech stack, and role responsibilities).
          </p>
        </div>

        <div className="space-y-2 text-xs text-[#514D4D]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#F45B3D] shrink-0" />
            <span>Tailors all 10 questions to the specific role and company</span>
          </div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#15803D] shrink-0" />
            <span>Identifies skill gaps against the job description in real-time</span>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[#EEE9E7] hover:bg-[#FFE8D5] text-[#514D4D] text-xs font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push('/jobs');
            }}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#F45B3D] hover:bg-[#D9432A] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(244,91,61,0.15)] transition-all"
          >
            <Briefcase className="w-4 h-4" />
            <span>Insert Target Job in Target Jobs Section</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Zap,
  X,
  Check,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Wand2,
  Loader2,
  HelpCircle,
  FileText
} from 'lucide-react';
import { STANDARD_CV_SECTIONS } from './cvQuestions';

interface QuickCvBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  answers: Record<string, string>;
  onAnswerChange: (key: string, value: string) => void;
  onQuickFillProfile: () => void;
  onAiPolish: (key: string, sectionType: string) => void;
  enhancingKey: string | null;
  onBuildCv: () => void;
  buildingCv: boolean;
  targetRole: string;
}

export const QuickCvBuilderModal: React.FC<QuickCvBuilderModalProps> = ({
  isOpen,
  onClose,
  answers,
  onAnswerChange,
  onQuickFillProfile,
  onAiPolish,
  enhancingKey,
  onBuildCv,
  buildingCv,
  targetRole,
}) => {
  const [activeStep, setActiveStep] = useState<number>(0);

  if (!isOpen) return null;

  const currentSection = STANDARD_CV_SECTIONS[activeStep];

  return (
    <div className="fixed inset-0 z-50 bg-[#FFF9F5]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:hidden">
      <div className="bg-white border border-[#EEE9E7]/80 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl shadow-indigo-950/60 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Top Header */}
        <div className="p-4 sm:p-5 border-b border-[#EEE9E7] bg-[#FFF9F5] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF0EA] border border-[#FFE8D5] flex items-center justify-center text-[#F45B3D] shrink-0">
              <Sparkles className="w-5 h-5 text-[#C2410C] animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#202024] tracking-tight">Quick CV Builder</h2>
                <span className="bg-[#FFE8D5] text-[#C2410C] border border-[#FED7AA] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  6 Sections • 15 Questions
                </span>
              </div>
              <p className="text-xs text-[#514D4D] mt-0.5 truncate">
                Answer the questionnaire to let Gemini AI synthesize your CV and automatically fill your Candidate Profile.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={onQuickFillProfile}
              className="bg-[#FFF0EA] hover:bg-[#FFF0EA] text-[#D9432A] border border-[#FFE8D5] text-xs font-semibold px-3 py-1.5 rounded-xl transition-all hidden sm:flex items-center space-x-1.5 cursor-pointer"
              title="Pre-populate questionnaire answers from your existing candidate profile"
            >
              <Zap className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
              <span>Autofill from Profile</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-[#FFE8D5] hover:bg-[#FBEFEB] text-[#514D4D] hover:text-[#202024] flex items-center justify-center transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 6 Section Stepper Tabs */}
        <div className="border-b border-[#EEE9E7] bg-[#FFF9F5] p-2 sm:p-2.5 overflow-x-auto scrollbar-thin shrink-0">
          <div className="flex items-center gap-1.5 min-w-max">
            {STANDARD_CV_SECTIONS.map((sec, idx) => {
              const isActive = activeStep === idx;
              const isFilled = sec.questions.some(q => !!answers[q.key]?.trim());
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#F45B3D] text-white shadow-md shadow-[0_4px_20px_rgba(244,91,61,0.18)]'
                      : isFilled
                      ? 'bg-[#FFE8D5] text-[#15803D] hover:bg-[#FFE8D5] border border-[#86EFAC]'
                      : 'text-[#514D4D] hover:text-[#202024] hover:bg-[#FFF9F5]'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                    isActive ? 'bg-white text-[#F45B3D]' : isFilled ? 'bg-[#DDF3E5] text-[#15803D]' : 'bg-[#FFE8D5] text-[#514D4D]'
                  }`}>
                    {idx + 1}
                  </span>
                  <span>{sec.shortTitle || sec.title}</span>
                  {isFilled && !isActive && <Check className="w-3 h-3 text-[#15803D] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {buildingCv ? (
            <div className="py-20 text-center space-y-4">
              <div className="relative w-16 h-16 mx-auto">
                <div className="w-16 h-16 rounded-full border-4 border-[#FFE8D5] border-t-indigo-500 animate-spin" />
                <Sparkles className="w-6 h-6 text-[#C2410C] absolute inset-0 m-auto animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#202024]">Gemini AI is Preparing Your CV...</h3>
                <p className="text-xs text-[#514D4D] max-w-md mx-auto">
                  Synthesizing answers across 6 sections, optimizing keywords for "{answers.target_role_field || targetRole}", and formatting achievements with STAR action verbs.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-[#EEE9E7] pb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#202024] flex items-center space-x-2">
                    <span>{currentSection?.title}</span>
                  </h3>
                  <p className="text-xs text-[#514D4D] mt-0.5">
                    {currentSection?.description}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#777477] bg-[#FFE8D5] px-2.5 py-1 rounded-lg">
                  Section {activeStep + 1} of {STANDARD_CV_SECTIONS.length}
                </span>
              </div>

              <div className="space-y-5">
                {currentSection?.questions.map((q) => {
                  const isTextarea = q.type === 'textarea';
                  const currentVal = answers[q.key] || '';
                  const isEnhancing = enhancingKey === q.key;

                  return (
                    <div key={q.key} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-[#202024] flex items-center space-x-1.5">
                          <span className="text-[#F45B3D] font-bold">Q{q.qNumber}.</span>
                          <span>{q.label.replace(/^\d+\.\s*/, '')}</span>
                          {q.required && <span className="text-[#BE123C] text-[10px]">*</span>}
                        </label>

                        {isTextarea && (
                          <button
                            type="button"
                            onClick={() => onAiPolish(q.key, currentSection.id)}
                            disabled={isEnhancing}
                            className="text-[11px] font-semibold text-[#F45B3D] hover:text-[#D9432A] bg-[#FFF0EA] hover:bg-[#D9432A]/20 border border-[#FFE8D5] px-2.5 py-1 rounded-lg transition-all flex items-center space-x-1 cursor-pointer shrink-0"
                          >
                            {isEnhancing ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Polishing...</span>
                              </>
                            ) : (
                              <>
                                <Wand2 className="w-3 h-3 text-[#C2410C]" />
                                <span>AI Polish (STAR Verbs)</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {isTextarea ? (
                        <textarea
                          rows={4}
                          value={currentVal}
                          onChange={(e) => onAnswerChange(q.key, e.target.value)}
                          className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl p-3 text-xs text-[#202024] placeholder-[#777477] focus:outline-hidden leading-relaxed font-sans"
                        />
                      ) : (
                        <input
                          type={q.type || 'text'}
                          value={currentVal}
                          onChange={(e) => onAnswerChange(q.key, e.target.value)}
                          className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2.5 text-xs text-[#202024] placeholder-[#777477] focus:outline-hidden"
                        />
                      )}

                      {q.tip && <p className="text-[11px] text-[#777477] leading-snug">{q.tip}</p>}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Modal Bottom Action Footer */}
        <div className="p-4 sm:p-5 border-t border-[#EEE9E7] bg-[#FFF9F5] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={activeStep === 0 || buildingCv}
            onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
            className="w-full sm:w-auto text-center px-4 py-2 text-xs font-medium text-[#514D4D] hover:text-[#202024] disabled:opacity-30 disabled:hover:text-[#514D4D] transition-colors cursor-pointer"
          >
            ← Previous Section
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {activeStep < STANDARD_CV_SECTIONS.length - 1 ? (
              <button
                type="button"
                disabled={buildingCv}
                onClick={() => setActiveStep((prev) => Math.min(STANDARD_CV_SECTIONS.length - 1, prev + 1))}
                className="flex-1 sm:flex-initial text-center bg-[#FFE8D5] hover:bg-[#FBEFEB] text-[#202024] text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                Next Section →
              </button>
            ) : null}

            <button
              type="button"
              onClick={onBuildCv}
              disabled={buildingCv}
              className="flex-1 sm:flex-initial justify-center bg-[#F45B3D] hover:bg-[#D9432A] text-white text-xs font-bold px-5 py-2.5 rounded-full transition-all shadow-[0_4px_20px_rgba(244,91,61,0.18)] flex items-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {buildingCv ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Preparing CV & Filling Profile...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#C2410C] shrink-0" />
                  <span>Generate CV & Fill Profile</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AIAvatarVisualizer, AIAvatarState } from '@/components/interview/AIAvatarVisualizer';
import { AIChatPanel } from '@/components/interview/AIChatPanel';
import { api } from '@/services/api';
import { InterviewSession, InterviewQuestion, JobPosting } from '@/types';
import { TargetJobRequiredModal } from '@/components/interview/TargetJobRequiredModal';
import { useVoiceInterview } from '@/hooks/useVoiceInterview';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Brain,
  Video,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Mic,
  MicOff,
  Briefcase,
  User as UserIcon,
  MessageSquare,
  Plus,
  Volume2,
  VolumeX,
  RotateCcw,
  Loader2,
  Radio
} from 'lucide-react';

export const dynamic = 'force-dynamic';

function MockInterviewContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionIdParam = searchParams?.get('session_id');

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [followUpAnswerText, setFollowUpAnswerText] = useState('');

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJob, setSelectedJob] = useState<string>('');
  const [showNoJobModal, setShowNoJobModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sessionStarting, setSessionStarting] = useState(false);
  const [isCompletingReview, setIsCompletingReview] = useState(false);
  const [activeVoiceTarget, setActiveVoiceTarget] = useState<'main' | 'followup'>('main');
  const [avatarState, setAvatarState] = useState<AIAvatarState>('idle');
  const [activeTab, setActiveTab] = useState<'interview' | 'chat'>('interview');
  const [eligibility, setEligibility] = useState<{
    can_start: boolean;
    has_profile: boolean;
    has_target_job: boolean;
    message: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const {
    isSpeaking,
    isListening,
    interimTranscript,
    voiceError,
    speechSupported,
    recognitionSupported,
    autoSpeakEnabled,
    setAutoSpeakEnabled,
    speakText,
    stopSpeaking,
    startListening,
    stopListening,
    setVoiceError,
  } = useVoiceInterview({
    onTranscript: (chunk) => {
      if (activeVoiceTarget === 'main') {
        setAnswerText((prev) => (prev ? prev + ' ' + chunk : chunk));
      } else {
        setFollowUpAnswerText((prev) => (prev ? prev + ' ' + chunk : chunk));
      }
    },
    onStateChange: (state) => {
      setAvatarState(state);
    },
  });

  useEffect(() => {
    if (sessionIdParam) {
      fetchSession(parseInt(sessionIdParam));
    } else {
      checkEligibility();
      fetchJobs();
    }
  }, [sessionIdParam]);

  const checkEligibility = async () => {
    setLoading(true);
    try {
      const res = await api.get('/interviews/eligibility');
      setEligibility(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await api.get('/jobs');
      const list = res.data.data || [];
      setJobs(list);
      if (list.length > 0) {
        setSelectedJob(list[0].id.toString());
      } else {
        setSelectedJob('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSession = async (id: number) => {
    setLoading(true);
    try {
      const res = await api.get(`/interviews/${id}`);
      setSession(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartNewMock = async () => {
    // Intercept immediately if user has no target jobs or none selected
    if (!jobs || jobs.length === 0 || (eligibility && !eligibility.has_target_job)) {
      setShowNoJobModal(true);
      setErrorMessage('Target Job Required: Please insert a target job vacancy in the Target Jobs section before starting mock interview.');
      return;
    }

    setSessionStarting(true);
    setErrorMessage('');
    try {
      const res = await api.post('/interviews/start', {
        job_posting_id: selectedJob ? parseInt(selectedJob) : undefined,
        category: 'Technical',
        mode: 'mock',
        difficulty: 'intermediate',
      });
      const newId = res.data.data.id;
      router.push(`/mock-interview?session_id=${newId}`);
      fetchSession(newId);
    } catch (err: any) {
      if (err.response?.data?.message) {
        setErrorMessage(err.response.data.message);
        if (err.response.data.error_code === 'TARGET_JOB_REQUIRED' || err.response.data.has_target_job === false) {
          setShowNoJobModal(true);
        }
        if (err.response.data.has_profile !== undefined) {
          setEligibility({
            can_start: false,
            has_profile: err.response.data.has_profile,
            has_target_job: err.response.data.has_target_job,
            message: err.response.data.message
          });
        }
      } else {
        setErrorMessage('Failed to start interview. Please ensure your Candidate Profile and Target Job are completed.');
      }
    } finally {
      setSessionStarting(false);
    }
  };

  const handleAnswerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !currentQuestion || !answerText) return;
    setSubmitting(true);
    setAvatarState('evaluating');
    try {
      await api.post(`/interviews/${session.id}/questions/${currentQuestion.id}/answer`, {
        answer_text: answerText,
      });
      await fetchSession(session.id);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
      setAvatarState('idle');
    }
  };

  const handleFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !currentQuestion || !followUpAnswerText) return;
    setSubmitting(true);
    setAvatarState('evaluating');
    try {
      await api.post(`/interviews/${session.id}/questions/${currentQuestion.id}/follow-up`, {
        follow_up_answer: followUpAnswerText,
      });
      setFollowUpAnswerText('');
      await fetchSession(session.id);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
      setAvatarState('idle');
    }
  };

  const questions = session?.questions || [];
  const currentQuestion: InterviewQuestion | undefined = questions[currentQuestionIndex];
  const existingAnswer = currentQuestion?.answer;

  // Sync voice state when moving between questions
  useEffect(() => {
    stopSpeaking();
    stopListening();
    setAnswerText('');
    setFollowUpAnswerText('');
    setVoiceError(null);

    if (autoSpeakEnabled && currentQuestion?.question_text) {
      speakText(currentQuestion.question_text);
    }
  }, [currentQuestionIndex]);

  const handleCompleteInterview = async () => {
    if (!session) return;
    stopSpeaking();
    stopListening();
    setIsCompletingReview(true);
    setErrorMessage('');
    try {
      await api.post(`/interviews/${session.id}/complete`);
      router.push(`/interviews/${session.id}/report`);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.response?.data?.message || 'Failed to complete session and generate comprehensive review.');
      setIsCompletingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-2xl mx-auto py-12 space-y-6 text-center px-4">
        <div className="inline-flex bg-[#FFF0EA] border border-[#FFE8D5] p-4 rounded-2xl text-[#F45B3D]">
          <Video className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-[#202024]">Realistic Live Mock Interview</h2>
        <p className="text-xs text-[#514D4D] leading-relaxed max-w-md mx-auto">
          Simulate a real 10-question technical & behavioral interview with an interactive AI Interviewer tailored specifically to your Candidate Profile and Target Job.
        </p>

        {eligibility && !eligibility.can_start && (
          <div className="bg-[#FFF0EA] border border-[#FED7AA] rounded-2xl p-6 text-[#202024] space-y-4 text-left shadow-xl max-w-xl mx-auto">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-[#FFE8D5] rounded-xl text-[#C2410C] shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-[#9A3412]">Candidate Profile & Target Job Required</h3>
                <p className="text-xs text-[#514D4D] leading-relaxed">
                  Before the AI Interviewer can generate 10 tailored interview questions, you must complete your Candidate Profile and insert at least one Target Job vacancy.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-[#F45B3D]" />
                  <span className="font-medium text-[#514D4D]">Candidate Profile</span>
                </div>
                {eligibility.has_profile ? (
                  <span className="text-[#15803D] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </span>
                ) : (
                  <Link
                    href="/profile"
                    className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-bold px-2.5 py-1 rounded-full text-[11px] transition-colors"
                  >
                    Fill Profile →
                  </Link>
                )}
              </div>

              <div className="p-3 bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#F45B3D]" />
                  <span className="font-medium text-[#514D4D]">Target Job</span>
                </div>
                {eligibility.has_target_job ? (
                  <span className="text-[#15803D] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Inserted
                  </span>
                ) : (
                  <Link
                    href="/jobs"
                    className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-bold px-2.5 py-1 rounded-full text-[11px] transition-colors"
                  >
                    Add Target Job →
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Target Job Selector or Notice */}
        {jobs.length > 0 ? (
          <div className="bg-white border border-[#EEE9E7] p-4 rounded-2xl text-left max-w-xl mx-auto space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#514D4D] flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-[#F45B3D]" />
                Target Job Vacancy:
              </label>
              <Link
                href="/jobs"
                className="text-[11px] text-[#F45B3D] hover:text-[#D9432A] font-medium flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Job Vacancy
              </Link>
            </div>
            <select
              value={selectedJob}
              onChange={(e) => setSelectedJob(e.target.value)}
              className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl px-3.5 py-2 text-xs text-[#202024] focus:outline-none focus:border-[#F45B3D] truncate"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.job_title} ({j.company || 'Enterprise'}) — {j.location || 'Remote'}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#514D4D]">
              Questions and STAR evaluation criteria will be tailored specifically for this role and your candidate profile.
            </p>
          </div>
        ) : (
          <div className="bg-[#FFF0EA] border border-[#FED7AA] p-4 rounded-2xl text-left max-w-xl mx-auto flex items-center justify-between gap-4 text-xs">
            <div className="space-y-0.5">
              <span className="font-bold text-[#C2410C] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> Target Job Vacancy Required
              </span>
              <span className="text-[#514D4D] text-[11px] block">
                You must insert a target job in the Target Jobs section before starting a live mock interview.
              </span>
            </div>
            <Link
              href="/jobs"
              className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-bold px-3 py-1.5 rounded-full text-xs shrink-0 transition-colors"
            >
              Insert Target Job →
            </Link>
          </div>
        )}

        {errorMessage && (
          <div className="bg-[#FFF1F2] border border-[#FECDD3] p-4 rounded-xl text-[#BE123C] text-xs text-left max-w-xl mx-auto flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          onClick={handleStartNewMock}
          disabled={sessionStarting || (eligibility !== null && !eligibility.can_start)}
          className="bg-[#F45B3D] hover:bg-[#D9432A] disabled:opacity-40 text-white font-medium px-6 py-3 rounded-xl transition-colors inline-flex items-center space-x-2 text-sm shadow-lg shadow-[0_4px_20px_rgba(244,91,61,0.15)]"
        >
          <Sparkles className="w-4 h-4" />
          <span>{sessionStarting ? 'Generating 10 Tailored Questions...' : 'Start Live Mock Interview (10 Questions)'}</span>
        </button>

        {/* Target Job Required Modal */}
        <TargetJobRequiredModal
          isOpen={showNoJobModal}
          onClose={() => setShowNoJobModal(false)}
          mode="mock"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Animated AI Avatar Banner Header */}
      <AIAvatarVisualizer
        state={submitting || isCompletingReview ? 'evaluating' : isSpeaking ? 'speaking' : isListening ? 'listening' : avatarState}
        interviewerName="Senior AI Technical Coach"
        subtitle={`Live Session: ${session.title} • Tailoring behavioral & technical evaluation`}
      />

      {/* Voice Mode Banner & Quick Toggle Bar */}
      <div className="bg-white/95 border border-[#EEE9E7] px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5]">
            <Radio className="w-4 h-4 animate-pulse" />
          </span>
          <span className="font-semibold text-[#202024]">Interactive Voice Mode:</span>
          <span className="text-[#514D4D] hidden sm:inline">
            Listen to questions spoken aloud and dictate your answers with voice.
          </span>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs text-[#514D4D] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSpeakEnabled}
              onChange={(e) => setAutoSpeakEnabled(e.target.checked)}
              className="rounded border-[#EEE9E7] bg-[#FFF9F5] text-[#F45B3D] focus:ring-0 w-3.5 h-3.5"
            />
            <span className="font-medium text-[#514D4D]">Auto-read questions aloud</span>
          </label>

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="text-[11px] font-bold text-[#BE123C] hover:text-[#BE123C] flex items-center gap-1 bg-[#FFF1F2] border border-[#FECDD3] px-2 py-0.5 rounded-lg transition-colors"
            >
              <VolumeX className="w-3 h-3" /> Stop Audio
            </button>
          )}
        </div>
      </div>

      {voiceError && (
        <div className="bg-[#FFF0EA] border border-[#FED7AA] p-3 rounded-xl text-[#C2410C] text-xs flex items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#C2410C]" />
            <span>{voiceError}</span>
          </div>
          <button
            onClick={() => setVoiceError(null)}
            className="text-[#C2410C] hover:text-[#9A3412] font-bold px-2 py-0.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Smartphone Tab Switcher (< lg breakpoint) */}
      <div className="flex border-b border-[#EEE9E7] lg:hidden">
        <button
          onClick={() => setActiveTab('interview')}
          className={`flex-1 py-2.5 text-xs font-semibold text-center border-b-2 transition-all ${
            activeTab === 'interview'
              ? 'border-[#F45B3D] text-[#F45B3D] bg-[#FFF0EA]'
              : 'border-transparent text-[#514D4D]'
          }`}
        >
          Interview Questions
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-2.5 text-xs font-semibold text-center border-b-2 transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'chat'
              ? 'border-[#F45B3D] text-[#F45B3D] bg-[#FFF0EA]'
              : 'border-transparent text-[#514D4D]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Live AI Chat</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* LEFT COLUMN: QUESTION STEPPER & SUMMARY */}
        <div className={`lg:col-span-1 bg-white border border-[#EEE9E7] p-5 rounded-2xl space-y-5 ${activeTab === 'chat' ? 'hidden lg:block' : ''}`}>
          <div>
            <span className="bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5] text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
              {session.mode === 'mock' ? 'Realistic Mock' : 'Practice Mode'}
            </span>
            <h3 className="font-bold text-[#202024] text-base mt-1.5">{session.title}</h3>
            <p className="text-xs text-[#514D4D] flex items-center gap-1 mt-1">
              <Briefcase className="w-3.5 h-3.5 text-[#F45B3D]" /> {session.job_posting?.job_title || 'Software Engineer'}
            </p>
          </div>

          {/* Question Stepper Progress */}
          <div className="space-y-2 border-t border-[#EEE9E7] pt-4">
            <div className="text-[11px] font-semibold text-[#514D4D] uppercase tracking-wider flex items-center justify-between">
              <span>Questions</span>
              <span>{currentQuestionIndex + 1} / {questions.length}</span>
            </div>

            <div className="space-y-1.5">
              {questions.map((q, i) => {
                const isCurrent = i === currentQuestionIndex;
                const isAnswered = !!q.answer;
                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      stopSpeaking();
                      stopListening();
                      setCurrentQuestionIndex(i);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all flex items-center justify-between ${
                      isCurrent
                        ? 'bg-[#F45B3D] text-white border-[#F45B3D] font-semibold shadow-md'
                        : isAnswered
                        ? 'bg-[#FFF9F5] border-[#EEE9E7] text-[#514D4D]'
                        : 'bg-[#FFF9F5]/20 border-transparent text-[#777477] hover:text-[#514D4D]'
                    }`}
                  >
                    <span className="truncate max-w-[140px]">Q{i + 1}: {q.category}</span>
                    {isAnswered && <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleCompleteInterview}
            disabled={isCompletingReview || submitting}
            className="w-full bg-[#FFE8D5] hover:bg-[#FBEFEB] disabled:opacity-40 text-[#202024] border border-[#EEE9E7] font-medium py-2.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
          >
            {isCompletingReview ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F45B3D]" />
                <span>Generating AI Feedback...</span>
              </>
            ) : (
              <span>Finish & Review All Answers</span>
            )}
          </button>
        </div>

        {/* MAIN QUESTION WORKSPACE & LIVE CHAT AREA */}
        <div className="lg:col-span-3 grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Question & Answer Box */}
          <div className={`xl:col-span-2 space-y-6 ${activeTab === 'chat' ? 'hidden lg:block' : ''}`}>
            {currentQuestion ? (
              <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
                <div className="bg-[#FFF9F5] border border-[#EEE9E7] p-5 rounded-xl space-y-3">
                  <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                    <span className="text-[#F45B3D] font-bold uppercase tracking-wider">
                      Question #{currentQuestion.question_number} • {currentQuestion.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#777477] capitalize">{currentQuestion.difficulty}</span>

                      {/* Listen to Question Button */}
                      <button
                        type="button"
                        onClick={() => {
                          if (isSpeaking) {
                            stopSpeaking();
                          } else {
                            speakText(currentQuestion.question_text);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                          isSpeaking
                            ? 'bg-[#FFE4E6] text-[#BE123C] border border-[#FECDD3] animate-pulse'
                            : 'bg-[#FFF0EA] text-[#D9432A] border border-[#FFE8D5] hover:bg-[#FFF0EA]'
                        }`}
                        title={isSpeaking ? 'Stop speaking' : 'Listen to question read aloud'}
                      >
                        {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{isSpeaking ? 'Stop Reading' : 'Listen to Question'}</span>
                      </button>
                    </div>
                  </div>

                  <h2 className="text-lg font-bold text-[#202024] leading-snug">
                    &quot;{currentQuestion.question_text}&quot;
                  </h2>

                  {currentQuestion.context_note && (
                    <div className="bg-[#FFF0EA] border border-[#FFE8D5] p-2.5 rounded-lg text-[#D9432A] text-xs flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>{currentQuestion.context_note}</span>
                    </div>
                  )}
                </div>

                {/* Candidate Answer Box */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#514D4D] flex-wrap gap-2">
                    <span>Your Response (Read or Type / Answer by Voice):</span>
                    <div className="flex items-center gap-2">
                      {!existingAnswer && (
                        isListening && activeVoiceTarget === 'main' ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => stopListening()}
                              className="flex items-center space-x-1.5 px-3 py-1 rounded-lg text-[11px] bg-rose-600 hover:bg-rose-500 text-white font-bold animate-pulse shadow-lg shadow-rose-600/30 transition-all"
                            >
                              <Mic className="w-3.5 h-3.5 animate-bounce" />
                              <span>Stop Recording (Done Speaking)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAnswerText('');
                                stopListening();
                              }}
                              className="p-1 text-[#514D4D] hover:text-[#202024]"
                              title="Clear text"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              stopSpeaking();
                              setActiveVoiceTarget('main');
                              startListening((chunk) => {
                                setAnswerText((prev) => (prev ? prev + ' ' + chunk : chunk));
                              });
                            }}
                            className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-[#FFF0EA] text-[#D9432A] border border-[#FFE8D5] hover:bg-[#FFF0EA] transition-colors"
                          >
                            <Mic className="w-3.5 h-3.5 text-[#F45B3D]" />
                            <span>Answer by Voice</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {voiceError && (
                    <div className="bg-[#FFF0EA] border border-[#FED7AA] text-[#C2410C] px-3 py-2 rounded-xl text-xs">
                      {voiceError}
                    </div>
                  )}

                  {isListening && activeVoiceTarget === 'main' && (
                    <div className="bg-[#FFF1F2] border border-[#FECDD3] p-3 rounded-xl text-xs space-y-1 animate-pulse">
                      <div className="flex items-center gap-2 text-[#BE123C] font-bold">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                        <span>Microphone active — Listening to your speech...</span>
                      </div>
                      <p className="text-[#514D4D] italic text-[11px]">
                        {interimTranscript ? `"${interimTranscript}"` : 'Speak naturally. Your words will appear live in the box below.'}
                      </p>
                    </div>
                  )}

                  {!existingAnswer ? (
                    <form onSubmit={handleAnswerSubmit} className="space-y-4">
                      <textarea
                        rows={5}
                        required
                        placeholder="Type or speak your answer using the STAR method (Situation, Task, Action, Result)..."
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                        className={`w-full bg-[#FFF9F5] border rounded-xl p-4 text-sm text-[#202024] focus:outline-none transition-colors ${
                          isListening && activeVoiceTarget === 'main'
                            ? 'border-rose-500/60 ring-2 ring-rose-500/20'
                            : 'border-[#EEE9E7] focus:border-[#F45B3D]'
                        }`}
                      />

                      <div className="flex justify-between items-center">
                        <span className="text-xs text-[#777477]">
                          {isListening ? 'Speech is being transcribed in real-time' : 'Submit when ready to proceed'}
                        </span>
                        <button
                          type="submit"
                          disabled={submitting || !answerText}
                          className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-medium px-5 py-2.5 rounded-xl text-xs transition-colors flex items-center space-x-2 shadow-lg shadow-[0_4px_20px_rgba(244,91,61,0.12)] disabled:opacity-40"
                        >
                          <span>{submitting ? 'Submitting...' : 'Submit Answer'}</span>
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-4 text-xs">
                      <div className="bg-[#FFF9F5] border border-[#EEE9E7] p-4 rounded-xl space-y-2">
                        <div className="font-semibold text-[#15803D] flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Submitted Answer
                        </div>
                        <p className="text-[#202024] leading-relaxed text-sm">{existingAnswer.answer_text}</p>
                      </div>

                      {/* Follow-Up Probing Question */}
                      {existingAnswer.follow_up_question && (
                        <div className="bg-[#F1DDF5]/60 border border-[#EEE9E7] p-5 rounded-xl space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2 text-[#F45B3D] font-bold text-sm">
                              <Sparkles className="w-4 h-4" />
                              <span>AI Follow-Up Question:</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (isSpeaking) {
                                  stopSpeaking();
                                } else if (existingAnswer.follow_up_question) {
                                  speakText(existingAnswer.follow_up_question);
                                }
                              }}
                              className="text-[11px] text-[#D9432A] hover:text-[#D9432A] flex items-center gap-1 bg-[#FFF0EA] px-2 py-0.5 rounded-lg border border-[#FFE8D5]"
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>Listen to Follow-Up</span>
                            </button>
                          </div>

                          <p className="text-[#202024] font-semibold text-sm">&quot;{existingAnswer.follow_up_question}&quot;</p>

                          {!existingAnswer.follow_up_answer ? (
                            <form onSubmit={handleFollowUpSubmit} className="space-y-3 pt-2">
                              <div className="flex items-center justify-between text-xs text-[#514D4D]">
                                <span>Answer Follow-up:</span>
                                {isListening && activeVoiceTarget === 'followup' ? (
                                  <button
                                    type="button"
                                    onClick={() => stopListening()}
                                    className="text-[11px] font-bold text-[#BE123C] flex items-center gap-1 bg-[#FFF1F2] px-2 py-0.5 rounded-lg border border-[#FECDD3] animate-pulse"
                                  >
                                    <Mic className="w-3 h-3" /> Stop Speaking
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      stopSpeaking();
                                      setActiveVoiceTarget('followup');
                                      startListening((chunk) => {
                                        setFollowUpAnswerText((prev) => (prev ? prev + ' ' + chunk : chunk));
                                      });
                                    }}
                                    className="text-[11px] text-[#D9432A] flex items-center gap-1 bg-[#FFF0EA] px-2 py-0.5 rounded-lg border border-[#FFE8D5]"
                                  >
                                    <Mic className="w-3 h-3" /> Speak Follow-up Answer
                                  </button>
                                )}
                              </div>

                              <textarea
                                rows={3}
                                required
                                placeholder="Answer the AI follow-up question (type or speak)..."
                                value={followUpAnswerText}
                                onChange={(e) => setFollowUpAnswerText(e.target.value)}
                                className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-3 text-xs text-[#202024] focus:outline-none focus:border-[#F45B3D]"
                              />
                              <div className="flex justify-end">
                                <button
                                  type="submit"
                                  disabled={submitting}
                                  className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-medium px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
                                >
                                  <span>Submit Follow-Up Answer</span>
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="bg-[#FFF9F5] p-3 rounded-lg border border-[#EEE9E7] text-[#514D4D]">
                              <span className="font-semibold text-[#D9432A] block mb-1">Your Follow-Up Answer:</span>
                              {existingAnswer.follow_up_answer}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex justify-between items-center pt-2">
                        <button
                          type="button"
                          disabled={currentQuestionIndex === 0}
                          onClick={() => {
                            stopSpeaking();
                            stopListening();
                            setCurrentQuestionIndex((prev) => Math.max(0, prev - 1));
                          }}
                          className="px-4 py-2 rounded-xl border border-[#EEE9E7] text-[#514D4D] hover:text-[#202024] disabled:opacity-40"
                        >
                          Previous
                        </button>

                        {currentQuestionIndex < questions.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              stopSpeaking();
                              stopListening();
                              setAnswerText('');
                              setCurrentQuestionIndex((prev) => prev + 1);
                            }}
                            className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-medium px-5 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <span>Next Question</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleCompleteInterview}
                            disabled={isCompletingReview}
                            className="bg-[#16A34A] hover:bg-[#16A34A] text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>Complete Interview & Review All Answers</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Right AI Live Chat Panel */}
          <div className={`xl:col-span-1 ${activeTab === 'interview' ? 'hidden lg:block' : ''}`}>
            <AIChatPanel category={currentQuestion?.category} />
          </div>
        </div>
      </div>

      {/* Comprehensive AI Evaluation & Review Loading Modal */}
      {isCompletingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#FFF9F5]/85 backdrop-blur-md animate-fade-in">
          <div className="bg-white border border-[#F45B3D]/40 rounded-2xl max-w-md w-full p-8 text-center text-[#202024] shadow-2xl space-y-4">
            <div className="inline-flex p-4 rounded-2xl bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5]">
              <Brain className="w-10 h-10 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-[#202024]">
                Reviewing All Your Answers...
              </h3>
              <p className="text-xs text-[#D9432A] font-medium">
                The AI Interviewer is conducting an honest, in-depth evaluation
              </p>
            </div>
            <p className="text-xs text-[#514D4D] leading-relaxed">
              Evaluating your STAR structure, technical accuracy, architectural trade-offs, and communication readiness against the target job requirements...
            </p>
            <div className="flex justify-center pt-2">
              <div className="w-8 h-8 border-3 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MockInterviewPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <MockInterviewContent />
      </Suspense>
    </DashboardLayout>
  );
}

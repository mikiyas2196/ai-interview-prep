'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AIAvatarVisualizer, AIAvatarState } from '@/components/interview/AIAvatarVisualizer';
import { AIChatPanel } from '@/components/interview/AIChatPanel';
import { api } from '@/services/api';
import { InterviewSession, InterviewQuestion } from '@/types';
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
  MessageSquare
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

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sessionStarting, setSessionStarting] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [avatarState, setAvatarState] = useState<AIAvatarState>('idle');
  const [activeTab, setActiveTab] = useState<'interview' | 'chat'>('interview');
  const [eligibility, setEligibility] = useState<{
    can_start: boolean;
    has_profile: boolean;
    has_target_job: boolean;
    message: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (sessionIdParam) {
      fetchSession(parseInt(sessionIdParam));
    } else {
      checkEligibility();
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
    setSessionStarting(true);
    setErrorMessage('');
    try {
      const res = await api.post('/interviews/start', {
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

  const handleCompleteInterview = async () => {
    if (!session) return;
    setSubmitting(true);
    try {
      await api.post(`/interviews/${session.id}/complete`);
      router.push('/dashboard');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const questions = session?.questions || [];
  const currentQuestion: InterviewQuestion | undefined = questions[currentQuestionIndex];
  const existingAnswer = currentQuestion?.answer;

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-2xl mx-auto py-12 space-y-6 text-center px-4">
        <div className="inline-flex bg-indigo-600/20 border border-indigo-500/30 p-4 rounded-2xl text-indigo-400">
          <Video className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-100">Realistic Live Mock Interview</h2>
        <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
          Simulate a real 10-question technical & behavioral interview with an interactive AI Interviewer tailored specifically to your Candidate Profile and Target Job.
        </p>

        {eligibility && !eligibility.can_start && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 text-slate-100 space-y-4 text-left shadow-xl max-w-xl mx-auto">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-amber-500/20 rounded-xl text-amber-400 shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-amber-200">Candidate Profile & Target Job Required</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Before the AI Interviewer can generate 10 tailored interview questions, you must complete your Candidate Profile and insert at least one Target Job vacancy.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-indigo-400" />
                  <span className="font-medium text-slate-300">Candidate Profile</span>
                </div>
                {eligibility.has_profile ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </span>
                ) : (
                  <Link
                    href="/profile"
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-2.5 py-1 rounded-lg text-[11px] transition-colors"
                  >
                    Fill Profile →
                  </Link>
                )}
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  <span className="font-medium text-slate-300">Target Job</span>
                </div>
                {eligibility.has_target_job ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Inserted
                  </span>
                ) : (
                  <Link
                    href="/jobs"
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-2.5 py-1 rounded-lg text-[11px] transition-colors"
                  >
                    Add Target Job →
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl text-rose-400 text-xs text-left max-w-xl mx-auto flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          onClick={handleStartNewMock}
          disabled={sessionStarting || (eligibility !== null && !eligibility.can_start)}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-medium px-6 py-3 rounded-xl transition-colors inline-flex items-center space-x-2 text-sm shadow-lg shadow-indigo-600/25"
        >
          <Sparkles className="w-4 h-4" />
          <span>{sessionStarting ? 'Generating 10 Tailored Questions...' : 'Start Live Mock Interview (10 Questions)'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Animated AI Avatar Banner Header */}
      <AIAvatarVisualizer
        state={submitting ? 'evaluating' : isVoiceRecording ? 'listening' : avatarState}
        interviewerName="Senior AI Technical Coach"
        subtitle={`Live Session: ${session.title} • Tailoring behavioral & technical evaluation`}
      />

      {/* Smartphone Tab Switcher (< lg breakpoint) */}
      <div className="flex border-b border-slate-800 lg:hidden">
        <button
          onClick={() => setActiveTab('interview')}
          className={`flex-1 py-2.5 text-xs font-semibold text-center border-b-2 transition-all ${
            activeTab === 'interview'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
              : 'border-transparent text-slate-400'
          }`}
        >
          Interview Questions
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-2.5 text-xs font-semibold text-center border-b-2 transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'chat'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
              : 'border-transparent text-slate-400'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Live AI Chat</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* LEFT COLUMN: QUESTION STEPPER & SUMMARY */}
        <div className={`lg:col-span-1 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-5 ${activeTab === 'chat' ? 'hidden lg:block' : ''}`}>
          <div>
            <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
              {session.mode === 'mock' ? 'Realistic Mock' : 'Practice Mode'}
            </span>
            <h3 className="font-bold text-slate-100 text-base mt-1.5">{session.title}</h3>
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
              <Briefcase className="w-3.5 h-3.5 text-indigo-400" /> {session.job_posting?.job_title || 'Software Engineer'}
            </p>
          </div>

          {/* Question Stepper Progress */}
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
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
                    onClick={() => setCurrentQuestionIndex(i)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all flex items-center justify-between ${
                      isCurrent
                        ? 'bg-indigo-600 text-white border-indigo-500 font-semibold shadow-md'
                        : isAnswered
                        ? 'bg-slate-950/60 border-slate-800 text-slate-300'
                        : 'bg-slate-950/20 border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <span className="truncate max-w-[140px]">Q{i + 1}: {q.category}</span>
                    {isAnswered && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleCompleteInterview}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium py-2 rounded-xl text-xs transition-colors"
          >
            Finish & Complete Interview
          </button>
        </div>

        {/* MAIN QUESTION WORKSPACE & LIVE CHAT AREA */}
        <div className="lg:col-span-3 grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Question & Answer Box */}
          <div className={`xl:col-span-2 space-y-6 ${activeTab === 'chat' ? 'hidden lg:block' : ''}`}>
            {currentQuestion ? (
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
                <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-indigo-400 font-bold uppercase tracking-wider">
                      Question #{currentQuestion.question_number} • {currentQuestion.category}
                    </span>
                    <span className="text-slate-500 capitalize">{currentQuestion.difficulty}</span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-100 leading-snug">
                    &quot;{currentQuestion.question_text}&quot;
                  </h2>

                  {currentQuestion.context_note && (
                    <div className="bg-indigo-500/10 border border-indigo-500/20 p-2.5 rounded-lg text-indigo-300 text-xs flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>{currentQuestion.context_note}</span>
                    </div>
                  )}
                </div>

                {/* Candidate Answer Box */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Your Response:</span>
                    <button
                      type="button"
                      onClick={() => setIsVoiceRecording(!isVoiceRecording)}
                      className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] transition-colors ${
                        isVoiceRecording ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isVoiceRecording ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                      <span>{isVoiceRecording ? 'Voice Listening...' : 'Voice Input Mode'}</span>
                    </button>
                  </div>

                  {!existingAnswer ? (
                    <form onSubmit={handleAnswerSubmit} className="space-y-4">
                      <textarea
                        rows={5}
                        required
                        placeholder="Type your answer here... (Use Situation, Task, Action, and Result structure)"
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                      />

                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">Submit to send to AI interviewer</span>
                        <button
                          type="submit"
                          disabled={submitting || !answerText}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-5 py-2.5 rounded-xl text-xs transition-colors flex items-center space-x-2 shadow-lg shadow-indigo-600/20"
                        >
                          <span>{submitting ? 'Submitting...' : 'Submit Answer'}</span>
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-4 text-xs">
                      <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Submitted Answer
                        </div>
                        <p className="text-slate-200 leading-relaxed text-sm">{existingAnswer.answer_text}</p>
                      </div>

                      {/* Follow-Up Probing Question */}
                      {existingAnswer.follow_up_question && (
                        <div className="bg-indigo-950/40 border border-indigo-500/30 p-5 rounded-xl space-y-3">
                          <div className="flex items-center space-x-2 text-indigo-400 font-bold text-sm">
                            <Sparkles className="w-4 h-4" />
                            <span>AI Follow-Up Question:</span>
                          </div>
                          <p className="text-slate-100 font-semibold text-sm">&quot;{existingAnswer.follow_up_question}&quot;</p>

                          {!existingAnswer.follow_up_answer ? (
                            <form onSubmit={handleFollowUpSubmit} className="space-y-3 pt-2">
                              <textarea
                                rows={3}
                                required
                                placeholder="Answer the AI follow-up question..."
                                value={followUpAnswerText}
                                onChange={(e) => setFollowUpAnswerText(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                              />
                              <div className="flex justify-end">
                                <button
                                  type="submit"
                                  disabled={submitting}
                                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
                                >
                                  <span>Submit Follow-Up Answer</span>
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-slate-300">
                              <span className="font-semibold text-indigo-300 block mb-1">Your Follow-Up Answer:</span>
                              {existingAnswer.follow_up_answer}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex justify-between items-center pt-2">
                        <button
                          type="button"
                          disabled={currentQuestionIndex === 0}
                          onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                          className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-40"
                        >
                          Previous
                        </button>

                        {currentQuestionIndex < questions.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAnswerText('');
                              setCurrentQuestionIndex((prev) => prev + 1);
                            }}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-5 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <span>Next Question</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleCompleteInterview}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <span>Complete Interview</span>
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
    </div>
  );
}

export default function MockInterviewPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <MockInterviewContent />
      </Suspense>
    </DashboardLayout>
  );
}

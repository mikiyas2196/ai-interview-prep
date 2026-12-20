'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PreparationPlanWidget } from '@/components/dashboard/PreparationPlanWidget';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { api } from '@/services/api';
import Link from 'next/link';
import {
  Brain,
  Video,
  PlayCircle,
  Briefcase,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  Award,
  BookOpen,
  ArrowUpRight
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await api.get('/progress/overview');
      setOverview(res.data?.data || res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  const totalQuestions = overview?.total_questions_answered ?? 0;
  const completedSessions = overview?.completed_sessions ?? 0;
  const hasTakenInterviews = totalQuestions > 0 || completedSessions > 0;

  const readiness = hasTakenInterviews ? (overview?.readiness_percentage ?? 0) : 0;
  const averageScore = hasTakenInterviews && overview?.average_score ? (overview.average_score / 10).toFixed(1) : '0.0';
  const categoryScores = overview?.category_scores || [];

  return (
    <DashboardLayout>
      <div className="space-y-6 min-w-0">
        {/* Welcome Header */}
        <div className="bg-[#FFE8D5] border border-[#F45B3D]/20 p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_4px_20px_rgba(22,22,24,0.04)]">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="bg-white text-[#F45B3D] border border-[#EEE9E7] text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                CANDIDATE COMMAND CENTER
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#161618]">
              {t('dashboard.welcome', 'Welcome Back')}, {user?.name || 'Candidate'}!
            </h1>
            <p className="text-xs text-[#514D4D] max-w-xl">
              Target Goal: <span className="text-[#D9432A] font-semibold">{user?.profile?.career_goal || 'Senior Software Engineer'}</span>
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <Link
              href="/mock-interview"
              className="bg-[#161618] hover:bg-[#2b2b30] text-white font-semibold px-5 py-3 rounded-full text-xs flex items-center space-x-2 shadow-[0_4px_20px_rgba(22,22,24,0.12)] transition-all transform hover:-translate-y-0.5"
            >
              <Video className="w-4 h-4 text-[#F45B3D]" />
              <span>{t('dashboard.start_mock', 'Start Mock Interview')}</span>
            </Link>
          </div>
        </div>

        {/* Top Key Metrics Row — Pastel Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Readiness Gauge Card - Pastel Mint */}
          <div className="bg-[#DDF3E5] border border-[#EEE9E7] p-5 rounded-2xl space-y-2 flex flex-col justify-between shadow-[0_4px_20px_rgba(22,22,24,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#202024]">
              <span className="font-semibold uppercase tracking-wider text-[10px]">{t('dashboard.readiness_score', 'Interview Readiness Score')}</span>
              <TrendingUp className="w-4 h-4 text-[#15803D]" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-[#161618]">{readiness}%</span>
              <span className={`text-[11px] font-semibold ${hasTakenInterviews ? 'text-[#15803D]' : 'text-[#514D4D]'}`}>
                {hasTakenInterviews ? (readiness >= 75 ? 'Ready for Mock' : 'Building Skills') : 'Not Started'}
              </span>
            </div>
            <div className="w-full bg-white/80 h-2 rounded-full overflow-hidden border border-[#EEE9E7]">
              <div
                className="bg-[#F45B3D] h-full transition-all duration-500 rounded-full"
                style={{ width: `${readiness}%` }}
              />
            </div>
          </div>

          {/* Average Score - Pastel Peach */}
          <div className="bg-[#FFE8D5] border border-[#EEE9E7] p-5 rounded-2xl space-y-2 flex flex-col justify-between shadow-[0_4px_20px_rgba(22,22,24,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#202024]">
              <span className="font-semibold uppercase tracking-wider text-[10px]">Average Evaluation Score</span>
              <Award className="w-4 h-4 text-[#F45B3D]" />
            </div>
            <div className="text-3xl font-extrabold text-[#161618]">
              {averageScore} <span className="text-xs text-[#514D4D] font-normal">/ 10.0</span>
            </div>
            <p className="text-[11px] text-[#514D4D]">
              {hasTakenInterviews ? `Across ${completedSessions} completed mock sessions` : 'No completed mock sessions yet'}
            </p>
          </div>

          {/* Total Questions Answered - Pastel Sky Blue */}
          <div className="bg-[#DFEBFA] border border-[#EEE9E7] p-5 rounded-2xl space-y-2 flex flex-col justify-between shadow-[0_4px_20px_rgba(22,22,24,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#202024]">
              <span className="font-semibold uppercase tracking-wider text-[10px]">Questions Answered</span>
              <PlayCircle className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="text-3xl font-extrabold text-[#161618]">
              {totalQuestions}
            </div>
            <p className="text-[11px] text-[#514D4D]">
              {hasTakenInterviews ? 'Technical & behavioral responses' : 'No responses submitted yet'}
            </p>
          </div>

          {/* Active Memories - Pastel Lavender */}
          <div className="bg-[#F1DDF5] border border-[#EEE9E7] p-5 rounded-2xl space-y-2 flex flex-col justify-between shadow-[0_4px_20px_rgba(22,22,24,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#202024]">
              <span className="font-semibold uppercase tracking-wider text-[10px]">AI Memories Stored</span>
              <Brain className="w-4 h-4 text-[#7E22CE]" />
            </div>
            <div className="text-3xl font-extrabold text-[#161618]">
              {overview?.memory_insights?.recent_memories?.length || 0}
            </div>
            <p className="text-[11px] text-[#514D4D]">Influencing future interview personalization</p>
          </div>
        </div>

        {/* Middle Section: Target Job & Performance Radar Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Target Job Status Card */}
          <div className="lg:col-span-1 bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5] text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  ACTIVE TARGET JOB
                </span>
                <Link href="/jobs" className="text-xs text-[#514D4D] hover:text-[#202024]">
                  Manage Jobs
                </Link>
              </div>

              {overview?.target_job ? (
                <div className="space-y-2">
                  <h3 className="font-bold text-[#202024] text-lg">{overview.target_job.job_title}</h3>
                  <p className="text-xs text-[#514D4D]">{overview.target_job.company || 'Target Company'} • {overview.target_job.location || 'Remote'}</p>

                  <div className="pt-2 space-y-1">
                    <span className="text-[11px] font-semibold text-[#514D4D] uppercase tracking-wider">Required Skills:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {overview.target_job.requirements?.required_skills?.slice(0, 4).map((s: string, i: number) => (
                        <span key={i} className="bg-[#FFE8D5] text-[#514D4D] text-xs px-2.5 py-0.5 rounded-lg border border-[#EEE9E7]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 space-y-2 text-[#777477] text-xs">
                  <Briefcase className="w-8 h-8 mx-auto opacity-40 text-[#514D4D]" />
                  <p>No target job vacancy set. Add a job description to calculate skill gaps.</p>
                  <Link href="/jobs" className="text-[#F45B3D] font-semibold inline-block pt-1">
                    + Add Target Job
                  </Link>
                </div>
              )}
            </div>

            {overview?.target_job && (
              <Link
                href={`/jobs/${overview.target_job.id}`}
                className="w-full bg-[#FFE8D5] hover:bg-[#FBEFEB] text-[#202024] border border-[#EEE9E7] py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <span>View Job Skill Gap</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {/* Performance Category Chart */}
          <div className="lg:col-span-2 bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-[#202024] text-base">Category Performance Breakdown</h3>
                <p className="text-xs text-[#514D4D]">Score distribution across key interview dimensions</p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                hasTakenInterviews
                  ? 'text-[#F45B3D] bg-[#FFF0EA] border-[#FFE8D5]'
                  : 'text-[#514D4D] bg-[#FFE8D5] border-[#EEE9E7]'
              }`}>
                {hasTakenInterviews ? 'AI Coaching Evaluation' : 'Awaiting First Interview'}
              </span>
            </div>

            {hasTakenInterviews && categoryScores.length > 0 ? (
              <div className="h-48 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryScores} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={11} />
                    <YAxis type="category" dataKey="category" stroke="#94a3b8" fontSize={11} width={110} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                      itemStyle={{ color: '#818cf8' }}
                    />
                    <Bar dataKey="score" radius={[0, 8, 8, 0]}>
                      {categoryScores.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : index === 1 ? '#10b981' : index === 2 ? '#f59e0b' : '#38bdf8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 w-full flex flex-col items-center justify-center text-center p-6 bg-[#FFF9F5] rounded-xl border border-[#EEE9E7] space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#FFF0EA] border border-[#FFE8D5] flex items-center justify-center text-[#F45B3D]">
                  <PlayCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#202024]">No interview questions answered yet</h4>
                  <p className="text-xs text-[#514D4D] max-w-md mt-1">
                    Take your first AI mock interview to generate real performance scores for Technical, Behavioral STAR, Communication, and Problem Solving.
                  </p>
                </div>
                <Link
                  href="/mock-interview"
                  className="bg-[#F45B3D] hover:bg-[#D9432A] text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-md shadow-[0_4px_20px_rgba(244,91,61,0.12)] flex items-center space-x-1.5 cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Start First Mock Interview</span>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* 7-Day Preparation Plan Widget */}
        <PreparationPlanWidget />

        {/* Bottom Section: AI Memory Insights & Recent Mock Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* AI Memory Insights */}
          <div className="lg:col-span-1 bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#202024] text-base flex items-center gap-2">
                <Brain className="w-5 h-5 text-[#F45B3D]" /> AI Memory Insights
              </h3>
              <Link href="/memories" className="text-xs text-[#514D4D] hover:text-[#202024]">
                {t('nav.settings', 'Settings')}
              </Link>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="font-semibold text-[#15803D] block mb-1 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Strengths
                </span>
                <div className="flex flex-wrap gap-1">
                  {overview?.memory_insights?.strengths?.map((s: string, i: number) => (
                    <span key={i} className="bg-[#DDF3E5]/70 text-[#15803D] border border-[#86EFAC] px-2 py-0.5 rounded text-[11px]">
                      {s}
                    </span>
                  )) || <span className="text-[#777477] italic">No strengths recorded.</span>}
                </div>
              </div>

              <div>
                <span className="font-semibold text-[#C2410C] block mb-1 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {t('dashboard.weaknesses', 'Target Focus Areas')}
                </span>
                <div className="flex flex-wrap gap-1">
                  {overview?.memory_insights?.weaknesses?.map((w: string, i: number) => (
                    <span key={i} className="bg-[#FFF0EA] text-[#C2410C] border border-[#FED7AA] px-2 py-0.5 rounded text-[11px]">
                      {w}
                    </span>
                  )) || <span className="text-[#777477] italic">No weaknesses recorded.</span>}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Mock Sessions */}
          <div className="lg:col-span-2 bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#202024] text-base">{t('dashboard.recent_sessions', 'Recent Sessions')}</h3>
              <Link href="/practice" className="text-xs text-[#F45B3D] font-semibold hover:text-[#D9432A]">
                {t('dashboard.practice_now', 'Practice Now')} →
              </Link>
            </div>

            {overview?.recent_sessions?.length === 0 ? (
              <p className="text-xs text-[#777477] italic py-4">No recent sessions found. Click Start Session to practice.</p>
            ) : (
              <div className="space-y-2">
                {overview?.recent_sessions?.map((session: any) => {
                  const isCompleted = session.status === 'completed' && session.overall_score != null;
                  const answeredCount = session.answered_questions ?? 0;
                  const totalQuestions = session.total_questions ?? 10;
                  const targetHref = isCompleted
                    ? `/interviews/${session.id}/report`
                    : `/mock-interview?session_id=${session.id}`;

                  return (
                    <Link
                      key={session.id}
                      href={targetHref}
                      className="p-3.5 bg-[#FFF9F5] border border-[#EEE9E7] hover:border-[#EEE9E7] rounded-xl flex items-center justify-between text-xs transition-colors block"
                    >
                      <div>
                        <div className="font-bold text-[#202024]">{session.title}</div>
                        <div className="text-[#514D4D] text-[11px] capitalize">
                          {session.mode} Mode • {session.category}
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        {isCompleted ? (
                          <span className="bg-[#DDF3E5]/70 text-[#15803D] border border-[#86EFAC] px-2.5 py-0.5 rounded-full font-bold text-[11px]">
                            Score: {(session.overall_score > 10 ? session.overall_score / 10 : session.overall_score).toFixed(1)}
                          </span>
                        ) : answeredCount > 0 ? (
                          <span className="bg-[#FFF0EA] text-[#C2410C] border border-[#FED7AA] px-2.5 py-0.5 rounded-full font-medium text-[11px]">
                            In Progress ({answeredCount}/{totalQuestions})
                          </span>
                        ) : (
                          <span className="bg-[#FFE8D5] text-[#514D4D] border border-[#EEE9E7] px-2.5 py-0.5 rounded-full font-medium text-[11px]">
                            Not Started (0/{totalQuestions})
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-[#777477]" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

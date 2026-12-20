'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { api } from '@/services/api';
import { InterviewSession, InterviewReport } from '@/types';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Award,
  Brain,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  BarChart3,
  FileText,
  PlayCircle,
  ArrowLeft
} from 'lucide-react';

export const dynamic = 'force-dynamic';

function InterviewReportContent() {
  const params = useParams();
  const sessionId = params?.id;

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionId) {
      fetchReport();
    }
  }, [sessionId]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/interviews/${sessionId}/report`);
      let sessionData = res.data.session;
      let reportData = res.data.report || res.data.data;

      if (!sessionData) {
        try {
          const sRes = await api.get(`/interviews/${sessionId}`);
          sessionData = sRes.data.data || sRes.data;
        } catch (e) {
          console.error('Failed to fallback fetch session:', e);
        }
      }

      setSession(sessionData || null);
      setReport(reportData || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session || !report) {
    return (
      <div className="text-center py-12">
        <p className="text-[#514D4D]">Interview report not found.</p>
        <Link href="/dashboard" className="text-[#F45B3D] font-semibold text-xs mt-2 inline-block">
          ← Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <Link href="/dashboard" className="text-xs text-[#514D4D] hover:text-[#202024] inline-flex items-center gap-1.5">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
      </Link>

      {/* Header Banner */}
      <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1 min-w-0">
          <span className="bg-[#DDF3E5]/70 text-[#15803D] border border-[#86EFAC] text-xs px-2.5 py-0.5 rounded-full font-bold uppercase">
            COMPLETED MOCK REPORT
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202024] mt-1">{session.title}</h1>
          <p className="text-xs text-[#514D4D]">
            Job Context: {session.job_posting?.job_title || 'Software Engineer'} • Category: {session.category}
          </p>
        </div>

        <div className="flex items-center space-x-6 bg-[#FFF9F5] p-4 rounded-xl border border-[#EEE9E7] shrink-0">
          <div className="text-center">
            <div className="text-3xl font-extrabold text-[#F45B3D]">
              {report.overall_score > 10 ? (report.overall_score / 10).toFixed(1) : report.overall_score} <span className="text-sm font-normal text-[#777477]">/ 10</span>
            </div>
            <div className="text-[10px] text-[#514D4D] uppercase font-bold">Overall Score</div>
          </div>
          <div className="h-8 w-px bg-[#FFE8D5]" />
          <div className="text-center">
            <div className="text-3xl font-extrabold text-[#15803D]">{report.readiness_percentage}%</div>
            <div className="text-[10px] text-[#514D4D] uppercase font-bold">Readiness Score</div>
          </div>
        </div>
      </div>

      {/* Summary Box */}
      <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-3">
        <h3 className="font-bold text-[#202024] text-base flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#F45B3D]" /> AI Executive Review & Evaluation
        </h3>
        <p className="text-xs text-[#514D4D] leading-relaxed whitespace-pre-line">{report.summary}</p>
      </div>

      {/* Strengths & Weaknesses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-3">
          <h3 className="font-bold text-[#15803D] text-sm uppercase tracking-wider flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Demonstrated Key Strengths
          </h3>
          <ul className="space-y-2 text-xs text-[#514D4D]">
            {report.strengths?.map((s, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#15803D] font-bold">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-3">
          <h3 className="font-bold text-[#C2410C] text-sm uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Targeted Improvement Areas
          </h3>
          <ul className="space-y-2 text-xs text-[#514D4D]">
            {report.weaknesses?.map((w, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#C2410C] font-bold">•</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recommended Next Steps */}
      {report.recommended_next_steps && report.recommended_next_steps.length > 0 && (
        <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-3">
          <h3 className="font-bold text-sky-400 text-sm uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Actionable Next Steps to Pass the Live Interview
          </h3>
          <ul className="space-y-2.5 text-xs text-[#514D4D]">
            {report.recommended_next_steps.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-sky-500/20 text-sky-400 font-bold text-[10px] shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Answer-by-Answer Evaluation Breakdown */}
      <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
        <h3 className="font-bold text-[#202024] text-base flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#F45B3D]" /> Detailed Question Evaluation Breakdown
        </h3>

        <div className="space-y-4">
          {session.questions?.map((q) => {
            const evalData = q.answer?.evaluation;
            return (
              <div key={q.id} className="bg-[#FFF9F5] border border-[#EEE9E7] p-5 rounded-xl space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#D9432A]">
                    Question #{q.question_number}: {q.question_text}
                  </span>
                  {evalData && (
                    <span className="bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5] font-bold px-2.5 py-0.5 rounded-full shrink-0">
                      Score: {evalData.overall_score > 10 ? (evalData.overall_score / 10).toFixed(1) : evalData.overall_score} / 10
                    </span>
                  )}
                </div>

                <div className="bg-white p-3 rounded-lg border border-[#EEE9E7] text-[#514D4D]">
                  <span className="font-semibold text-[#514D4D] block mb-1">Your Answer:</span>
                  {q.answer?.answer_text || 'No answer submitted'}
                </div>

                {evalData?.coaching_feedback && (
                  <div className="bg-[#FFF0EA] border border-[#FFE8D5] p-3 rounded-lg text-[#D9432A]">
                    <span className="font-semibold block mb-0.5">AI Coaching Feedback:</span>
                    {evalData.coaching_feedback}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Suggested Next Practice */}
      <div className="bg-[#FFF0EA] border border-[#FFE8D5] p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-bold text-[#202024] text-base flex items-center gap-2">
            <Brain className="w-5 h-5 text-[#F45B3D] shrink-0" /> AI Long-Term Memory Updated
          </h3>
          <p className="text-xs text-[#514D4D]">
            Identified weaknesses have been extracted into your AI candidate memory bank for future personalization.
          </p>
        </div>

        <Link
          href="/practice"
          className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-medium px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shrink-0 self-start lg:self-auto"
        >
          <PlayCircle className="w-4 h-4" />
          <span>Start Targeted Weakness Practice</span>
        </Link>
      </div>
    </div>
  );
}

export default function InterviewReportPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <InterviewReportContent />
      </Suspense>
    </DashboardLayout>
  );
}

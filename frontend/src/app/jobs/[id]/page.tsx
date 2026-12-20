'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { api } from '@/services/api';
import { JobPosting, SkillGap } from '@/types';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Briefcase,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Cpu,
  Layers,
  PlayCircle,
  RefreshCw
} from 'lucide-react';

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params?.id;

  const [job, setJob] = useState<JobPosting | null>(null);
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [loading, setLoading] = useState(true);
  const [reanalyzing, setReanalyzing] = useState(false);

  useEffect(() => {
    if (jobId) {
      fetchJobDetails();
    }
  }, [jobId]);

  const fetchJobDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/jobs/${jobId}`);
      setJob(res.data.data);
      setSkillGap(res.data.skill_gap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReanalyze = async () => {
    setReanalyzing(true);
    try {
      const res = await api.post(`/jobs/${jobId}/analyze`);
      setJob(res.data.data);
      setSkillGap(res.data.skill_gap);
    } catch (err) {
      console.error(err);
    } finally {
      setReanalyzing(false);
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

  if (!job) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-[#514D4D]">Job vacancy not found.</p>
          <Link href="/jobs" className="text-[#F45B3D] font-semibold text-xs mt-2 inline-block">
            ← Return to Jobs
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Back Link */}
        <Link href="/jobs" className="text-xs text-[#514D4D] hover:text-[#202024] inline-flex items-center gap-1.5 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Target Jobs
        </Link>

        {/* Job Header Banner */}
        <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <span className="bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5] text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
              {job.company || 'Target Job'}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202024] mt-1">
              {job.job_title}
            </h1>
            <p className="text-xs text-[#514D4D]">
              {job.location || 'Remote'} • Experience Level: {job.experience_level || 'Mid-Level'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              onClick={handleReanalyze}
              disabled={reanalyzing}
              className="bg-[#FFE8D5] hover:bg-[#FBEFEB] text-[#202024] border border-[#EEE9E7] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reanalyzing ? 'animate-spin' : ''}`} />
              <span>{reanalyzing ? 'Analyzing...' : 'Re-Analyze AI'}</span>
            </button>
            <Link
              href={`/practice?job_id=${job.id}`}
              className="bg-[#F45B3D] hover:bg-[#D9432A] text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-[0_4px_20px_rgba(244,91,61,0.12)]"
            >
              <PlayCircle className="w-4 h-4" /> Start Targeted Practice
            </Link>
          </div>
        </div>

        {/* Skill Gap Analysis Box */}
        {skillGap && (
          <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="p-2.5 bg-[#FFF0EA] text-[#F45B3D] rounded-xl shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-[#202024] text-base">Candidate Skill Gap Analysis</h3>
                  <p className="text-xs text-[#514D4D]">Cross-referencing your candidate profile skills against required vacancy skills</p>
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <div className="text-2xl font-extrabold text-[#F45B3D]">{skillGap.match_percentage}%</div>
                <div className="text-[10px] uppercase font-bold text-[#514D4D] tracking-wider">Requirements Match</div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-[#FFF9F5] h-2.5 rounded-full overflow-hidden border border-[#EEE9E7]">
              <div
                className="bg-[#F45B3D] h-full transition-all duration-500 rounded-full"
                style={{ width: `${skillGap.match_percentage}%` }}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {/* Matching Skills */}
              <div className="bg-[#FFF9F5] border border-[#EEE9E7] p-4 rounded-xl space-y-2">
                <div className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Matching Skills ({skillGap.matching_skills.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {skillGap.matching_skills.map((skill, i) => (
                    <span key={i} className="bg-[#DDF3E5]/70 text-[#15803D] border border-[#86EFAC] text-xs px-2.5 py-1 rounded-lg">
                      ✓ {skill}
                    </span>
                  ))}
                  {skillGap.matching_skills.length === 0 && (
                    <span className="text-xs text-[#777477] italic">No matching skills identified yet.</span>
                  )}
                </div>
              </div>

              {/* Missing / Gap Skills */}
              <div className="bg-[#FFF9F5] border border-[#EEE9E7] p-4 rounded-xl space-y-2">
                <div className="text-xs font-semibold text-[#C2410C] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Preparation Gaps ({skillGap.missing_skills.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {skillGap.missing_skills.map((skill, i) => (
                    <span key={i} className="bg-[#FFF0EA] text-[#C2410C] border border-[#FED7AA] text-xs px-2.5 py-1 rounded-lg">
                      ! {skill}
                    </span>
                  ))}
                  {skillGap.missing_skills.length === 0 && (
                    <span className="text-xs text-[#15803D] font-medium">100% of required vacancy skills matched!</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Extracted AI Requirements Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Required Skills & Technical Stack */}
          <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-[#202024] text-sm uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#F45B3D]" /> Technical Requirements
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#514D4D] block mb-1 font-semibold">Core Required Skills:</span>
                <div className="flex flex-wrap gap-1.5">
                  {job.requirements?.required_skills?.map((s, i) => (
                    <span key={i} className="bg-[#FFE8D5] text-[#202024] px-2.5 py-1 rounded-lg border border-[#EEE9E7]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {job.requirements?.preferred_skills && job.requirements.preferred_skills.length > 0 && (
                <div>
                  <span className="text-[#514D4D] block mb-1 font-semibold">Preferred Skills:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {job.requirements.preferred_skills.map((s, i) => (
                      <span key={i} className="bg-[#FFF9F5] text-[#514D4D] px-2.5 py-1 rounded-lg border border-[#EEE9E7]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Key Interview Topics & Soft Skills */}
          <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-[#202024] text-sm uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#F45B3D]" /> Interview Topics & Responsibilities
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#514D4D] block mb-1 font-semibold">Key Topics to Practice:</span>
                <div className="flex flex-wrap gap-1.5">
                  {job.requirements?.key_topics?.map((t, i) => (
                    <span key={i} className="bg-[#FFF0EA] text-[#D9432A] border border-[#FFE8D5] px-2.5 py-1 rounded-lg font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[#514D4D] block mb-1 font-semibold">Core Responsibilities:</span>
                <ul className="list-disc list-inside space-y-1 text-[#514D4D]">
                  {job.requirements?.responsibilities?.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

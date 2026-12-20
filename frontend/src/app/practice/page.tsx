'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PreparationPlanWidget } from '@/components/dashboard/PreparationPlanWidget';
import { api } from '@/services/api';
import { JobPosting } from '@/types';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { TargetJobRequiredModal } from '@/components/interview/TargetJobRequiredModal';
import {
  PlayCircle,
  Brain,
  Code,
  Users,
  Briefcase,
  HelpCircle,
  Sparkles,
  ArrowRight,
  Sliders,
  AlertCircle,
  CheckCircle2,
  User as UserIcon,
  Plus
} from 'lucide-react';

const categories = [
  { id: 'Technical', label: 'Technical Depth', description: 'Framework architecture, Eloquent ORM, DB queries & system design', icon: Code, color: 'text-[#F45B3D]' },
  { id: 'Behavioral', label: 'Behavioral STAR', description: 'Situation, Task, Action, and Result structured questions', icon: Users, color: 'text-[#15803D]' },
  { id: 'HR', label: 'HR & Cultural Fit', description: 'Career goals, salary expectations, motivation, teamwork', icon: HelpCircle, color: 'text-[#C2410C]' },
  { id: 'Project-Based', label: 'Project Deep Dive', description: 'System challenges, personal contributions & decisions', icon: Briefcase, color: 'text-sky-400' },
];

export default function PracticePage() {
  const router = useRouter();

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJob, setSelectedJob] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState('Technical');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [starting, setStarting] = useState(false);
  const [showNoJobModal, setShowNoJobModal] = useState(false);
  const [eligibility, setEligibility] = useState<{
    can_start: boolean;
    has_profile: boolean;
    has_target_job: boolean;
    message: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    fetchJobs();
    checkEligibility();
  }, []);

  const checkEligibility = async () => {
    try {
      const res = await api.get('/interviews/eligibility');
      setEligibility(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await api.get('/jobs');
      setJobs(res.data.data);
      if (res.data.data.length > 0) {
        setSelectedJob(res.data.data[0].id.toString());
      } else {
        setSelectedJob('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartPractice = async (category: string) => {
    // Intercept if no target job is available or selected
    if (!jobs || jobs.length === 0 || !selectedJob) {
      setShowNoJobModal(true);
      setErrorMessage('Target Job Required: Please insert a target job in the Target Jobs section before starting practice mode.');
      return;
    }

    setStarting(true);
    setErrorMessage('');
    try {
      const res = await api.post('/interviews/start', {
        job_posting_id: parseInt(selectedJob),
        category,
        mode: 'practice',
        difficulty,
      });

      const sessionId = res.data.data.id;
      router.push(`/mock-interview?session_id=${sessionId}`);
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
        setErrorMessage('Failed to start practice. Please ensure candidate profile and target job are completed.');
      }
    } finally {
      setStarting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202024] flex items-center gap-2">
            <PlayCircle className="w-6 h-6 text-[#F45B3D]" /> Practice Mode
          </h1>
          <p className="text-xs text-[#514D4D] mt-1">
            Focus on specific interview topics with instant AI coaching feedback after every response.
          </p>
        </div>

        {eligibility && !eligibility.can_start && (
          <div className="bg-[#FFF0EA] border border-[#FED7AA] rounded-2xl p-5 text-[#202024] space-y-3 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#FFE8D5] rounded-xl text-[#C2410C] shrink-0 mt-0.5">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h3 className="font-bold text-sm text-[#9A3412]">Action Required: Fill Profile & Add Target Job</h3>
                <p className="text-xs text-[#514D4D] leading-relaxed">
                  Before you can get 10 personalized AI interview questions, you must complete your Candidate Profile and insert a Target Job vacancy.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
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

        {errorMessage && (
          <div className="bg-[#FFF1F2] border border-[#FECDD3] p-3 rounded-xl text-[#BE123C] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Target Job Selector */}
        <div className="bg-white border border-[#EEE9E7] p-5 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="w-full lg:max-w-md min-w-0">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-[#514D4D]">
                Target Job Vacancy Context <span className="text-[#C2410C] font-bold">*Required</span>
              </label>
              <Link
                href="/jobs"
                className="text-[11px] text-[#F45B3D] hover:text-[#D9432A] font-medium flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Job Vacancy
              </Link>
            </div>
            {jobs.length > 0 ? (
              <select
                value={selectedJob}
                onChange={(e) => setSelectedJob(e.target.value)}
                className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl px-4 py-2 text-[#202024] text-xs focus:outline-none focus:border-[#F45B3D] min-w-0 truncate"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.job_title} ({j.company || 'Target Company'})
                  </option>
                ))}
              </select>
            ) : (
              <div className="bg-[#FFF0EA] border border-[#FED7AA] rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                <span className="text-[#9A3412]">No target job inserted yet. Questions require a target job.</span>
                <Link
                  href="/jobs"
                  className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-bold px-3 py-1 rounded-full text-[11px] shrink-0 transition-colors"
                >
                  Insert Target Job →
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <label className="text-xs font-semibold text-[#514D4D]">Difficulty:</label>
            <div className="flex bg-[#FFF9F5] p-1 rounded-xl border border-[#EEE9E7] text-xs shrink-0">
              {['beginner', 'intermediate', 'advanced'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setDifficulty(lvl)}
                  className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                    difficulty === lvl
                      ? 'bg-[#F45B3D] text-white font-semibold'
                      : 'text-[#514D4D] hover:text-[#202024]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Practice Topic Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="bg-white border border-[#EEE9E7] hover:border-[#F45B3D] p-6 rounded-2xl transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className={`p-3 bg-[#FFE8D5] rounded-xl ${cat.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="bg-[#FFF0EA] text-[#F45B3D] border border-[#FFE8D5] text-[10px] px-2.5 py-0.5 rounded-full font-bold">
                      PRACTICE MODE
                    </span>
                  </div>
                  <h3 className="font-bold text-[#202024] text-lg">{cat.label}</h3>
                  <p className="text-xs text-[#514D4D] leading-relaxed">{cat.description}</p>
                </div>

                <button
                  onClick={() => handleStartPractice(cat.id)}
                  disabled={starting || (eligibility !== null && !eligibility.can_start)}
                  className="w-full bg-[#F45B3D] hover:bg-[#D9432A] disabled:opacity-40 text-white font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center space-x-2 text-xs shadow-lg shadow-[0_4px_20px_rgba(244,91,61,0.12)]"
                >
                  <span>{starting ? 'Generating 10 Questions...' : `Start ${cat.label} Session`}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Preparation Plan Widget */}
        <PreparationPlanWidget />

        {/* Target Job Required Modal */}
        <TargetJobRequiredModal
          isOpen={showNoJobModal}
          onClose={() => setShowNoJobModal(false)}
          mode="practice"
        />
      </div>
    </DashboardLayout>
  );
}

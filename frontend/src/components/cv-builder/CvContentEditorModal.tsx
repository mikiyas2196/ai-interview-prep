'use client';

import React, { useState } from 'react';
import {
  X,
  Check,
  RotateCcw,
  Plus,
  Trash2,
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  Award,
  Globe,
  Sparkles,
  FileText
} from 'lucide-react';

interface CvContentEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  cvData: any;
  onUpdateCvData: (newData: any) => void;
  onResetOriginal?: () => void;
  onSaveToProfile?: () => void;
}

export const CvContentEditorModal: React.FC<CvContentEditorModalProps> = ({
  isOpen,
  onClose,
  cvData,
  onUpdateCvData,
  onResetOriginal,
  onSaveToProfile,
}) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'summary' | 'skills' | 'experience' | 'education' | 'projects' | 'certifications'>('personal');

  if (!isOpen || !cvData) return null;

  // Helper deep copy updater
  const updateData = (updater: (prev: any) => any) => {
    const copy = JSON.parse(JSON.stringify(cvData));
    const updated = updater(copy);
    onUpdateCvData(updated);
  };

  const personal = cvData.personal_info || {};
  const skills = cvData.skills || {};
  const technicalSkillsStr = Array.isArray(skills.technical) ? skills.technical.join(', ') : (typeof skills.technical === 'string' ? skills.technical : '');
  const toolsSkillsStr = Array.isArray(skills.tools) ? skills.tools.join(', ') : (typeof skills.tools === 'string' ? skills.tools : '');
  const softSkillsStr = Array.isArray(skills.soft) ? skills.soft.join(', ') : (typeof skills.soft === 'string' ? skills.soft : '');
  const experiences = Array.isArray(cvData.experiences) ? cvData.experiences : [];
  const educations = Array.isArray(cvData.educations) ? cvData.educations : [];
  const projects = Array.isArray(cvData.projects) ? cvData.projects : [];
  const certifications = Array.isArray(cvData.certifications) ? cvData.certifications : [];
  const languagesStr = Array.isArray(cvData.languages) ? cvData.languages.join(', ') : (typeof cvData.languages === 'string' ? cvData.languages : '');

  // Tab definitions
  const tabs = [
    { id: 'personal', label: 'Personal & Contact', icon: User },
    { id: 'summary', label: 'Summary', icon: FileText },
    { id: 'skills', label: 'Skills & Tools', icon: Wrench },
    { id: 'experience', label: `Experience (${experiences.length})`, icon: Briefcase },
    { id: 'education', label: `Education (${educations.length})`, icon: GraduationCap },
    { id: 'projects', label: `Projects (${projects.length})`, icon: FolderGit2 },
    { id: 'certifications', label: `Certifications & Lang`, icon: Award },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#FFF9F5]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:hidden">
      <div className="bg-white border border-[#EEE9E7]/80 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl shadow-indigo-950/60 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#EEE9E7] bg-[#FFF9F5] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF0EA] border border-[#F45B3D]/40 flex items-center justify-center text-[#D9432A] shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5 text-[#F45B3D]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#202024] tracking-tight">Edit CV Template Content</h2>
                <span className="bg-[#16A34A]/15 text-[#15803D] border border-[#86EFAC] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Live Preview Sync
                </span>
              </div>
              <p className="text-xs text-[#514D4D] mt-0.5 truncate">
                Modify your synthesized CV content online. All changes instantly reflect on your selected template preview.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {onResetOriginal && (
              <button
                type="button"
                onClick={onResetOriginal}
                className="bg-[#FFE8D5] hover:bg-[#FBEFEB] text-[#514D4D] text-xs font-semibold px-3 py-1.5 rounded-xl transition-all hidden sm:flex items-center space-x-1.5 cursor-pointer"
                title="Revert back to initial AI synthesized content"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                <span>Reset to AI Default</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-[#FFE8D5] hover:bg-[#FBEFEB] text-[#514D4D] hover:text-[#202024] flex items-center justify-center transition-colors cursor-pointer"
              title="Close editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="border-b border-[#EEE9E7] bg-[#FFF9F5] p-2 sm:p-2.5 overflow-x-auto scrollbar-thin shrink-0">
          <div className="flex items-center gap-1.5 min-w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#F45B3D] text-white shadow-md shadow-[0_4px_20px_rgba(244,91,61,0.18)]'
                      : 'text-[#514D4D] hover:text-[#202024] hover:bg-[#FFF9F5]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">

          {/* TAB 1: PERSONAL & CONTACT */}
          {activeTab === 'personal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">Full Name</label>
                  <input
                    type="text"
                    value={personal.full_name || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.full_name = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. Mikiyas Sebsibe Taye"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">Professional Headline</label>
                  <input
                    type="text"
                    value={personal.headline || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.headline = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. Senior Full Stack Software Developer"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">Email Address</label>
                  <input
                    type="email"
                    value={personal.email || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.email = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. candidate@example.com"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">Phone Number</label>
                  <input
                    type="text"
                    value={personal.phone || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.phone = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. +251 91 123 4567"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">Location (City, Country)</label>
                  <input
                    type="text"
                    value={personal.location || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.location = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. Addis Ababa, Ethiopia"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">Portfolio / Website</label>
                  <input
                    type="text"
                    value={personal.website || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.website = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. https://portfolio.dev"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">LinkedIn URL</label>
                  <input
                    type="text"
                    value={personal.linkedin || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.linkedin = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. linkedin.com/in/username"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#202024]">GitHub URL</label>
                  <input
                    type="text"
                    value={personal.github || ''}
                    onChange={(e) => updateData((d) => {
                      d.personal_info = d.personal_info || {};
                      d.personal_info.github = e.target.value;
                      return d;
                    })}
                    placeholder="e.g. github.com/username"
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EXECUTIVE SUMMARY */}
          {activeTab === 'summary' && (
            <div className="space-y-3">
              <label className="text-xs font-semibold text-[#202024] flex items-center justify-between">
                <span>Executive Professional Summary</span>
                <span className="text-[10px] text-[#514D4D]">STAR impact & ATS keyword optimized</span>
              </label>
              <textarea
                rows={6}
                value={cvData.summary || ''}
                onChange={(e) => updateData((d) => {
                  d.summary = e.target.value;
                  return d;
                })}
                placeholder="Write a 3-4 sentence professional summary highlighting your career achievements, core superpowers, and value proposition..."
                className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl p-3 text-xs text-[#202024] placeholder-[#777477] focus:outline-hidden leading-relaxed font-sans"
              />
              <p className="text-[11px] text-[#777477] leading-snug">
                Tip: Keep it concise and impactful. State your professional title, years of experience, primary technical stack, and a notable accomplishment.
              </p>
            </div>
          )}

          {/* TAB 3: SKILLS & TOOLS */}
          {activeTab === 'skills' && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#202024]">Technical Skills (comma-separated)</label>
                <textarea
                  rows={3}
                  value={technicalSkillsStr}
                  onChange={(e) => {
                    const list = e.target.value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
                    updateData((d) => {
                      d.skills = d.skills || {};
                      d.skills.technical = list;
                      return d;
                    });
                  }}
                  placeholder="e.g. React, Next.js, TypeScript, Node.js, Express, PostgreSQL, Docker, REST APIs"
                  className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl p-3 text-xs text-[#202024] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#202024]">Tools & Platforms (comma-separated)</label>
                <textarea
                  rows={2}
                  value={toolsSkillsStr}
                  onChange={(e) => {
                    const list = e.target.value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
                    updateData((d) => {
                      d.skills = d.skills || {};
                      d.skills.tools = list;
                      return d;
                    });
                  }}
                  placeholder="e.g. Git, GitHub, VS Code, Linux, Docker, AWS, Postman, Jira, Figma"
                  className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl p-3 text-xs text-[#202024] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#202024]">Soft Skills & Competencies (comma-separated)</label>
                <textarea
                  rows={2}
                  value={softSkillsStr}
                  onChange={(e) => {
                    const list = e.target.value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
                    updateData((d) => {
                      d.skills = d.skills || {};
                      d.skills.soft = list;
                      return d;
                    });
                  }}
                  placeholder="e.g. Problem Solving, Team Leadership, Agile/Scrum, Communication, Adaptability"
                  className="w-full bg-[#FFF9F5] border border-[#EEE9E7] focus:border-[#F45B3D] rounded-xl p-3 text-xs text-[#202024] focus:outline-hidden"
                />
              </div>
            </div>
          )}

          {/* TAB 4: WORK EXPERIENCE */}
          {activeTab === 'experience' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#202024]">Professional Experience ({experiences.length})</h3>
                <button
                  type="button"
                  onClick={() => updateData((d) => {
                    d.experiences = d.experiences || [];
                    d.experiences.push({
                      company: 'New Enterprise Company',
                      title: personal.headline || 'Software Professional',
                      location: personal.location || 'Remote',
                      start_date: '2023',
                      end_date: 'Present',
                      is_current: true,
                      description: 'Executed technical projects and systems engineering.',
                      highlights: ['Led core engineering initiatives and streamlined system workflows.'],
                      technologies: ['React', 'Node.js', 'PostgreSQL'],
                    });
                    return d;
                  })}
                  className="bg-[#F45B3D] hover:bg-[#D9432A] text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Experience</span>
                </button>
              </div>

              {experiences.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#777477] bg-[#FFF9F5] rounded-2xl border border-[#EEE9E7]">
                  No experience entries yet. Click "Add Experience" to create one.
                </div>
              ) : (
                experiences.map((exp: any, expIdx: number) => (
                  <div key={expIdx} className="bg-[#FFF9F5] p-4 rounded-2xl border border-[#EEE9E7] space-y-3.5 relative">
                    <div className="flex items-center justify-between border-b border-[#EEE9E7] pb-2.5">
                      <span className="text-xs font-bold text-[#F45B3D]">Position #{expIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() => updateData((d) => {
                          d.experiences.splice(expIdx, 1);
                          return d;
                        })}
                        className="text-[#777477] hover:text-[#BE123C] p-1 rounded-lg transition-colors cursor-pointer"
                        title="Delete this experience"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Company / Organization</label>
                        <input
                          type="text"
                          value={exp.company || ''}
                          onChange={(e) => updateData((d) => {
                            d.experiences[expIdx].company = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. Google or Enterprise Solutions"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Job Title</label>
                        <input
                          type="text"
                          value={exp.title || ''}
                          onChange={(e) => updateData((d) => {
                            d.experiences[expIdx].title = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. Lead Full Stack Developer"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Start Date</label>
                        <input
                          type="text"
                          value={exp.start_date || ''}
                          onChange={(e) => updateData((d) => {
                            d.experiences[expIdx].start_date = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. 2023 or Jan 2023"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">End Date</label>
                        <input
                          type="text"
                          value={exp.end_date || ''}
                          onChange={(e) => updateData((d) => {
                            d.experiences[expIdx].end_date = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. Present or Dec 2024"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#514D4D]">Overview / Responsibilities</label>
                      <textarea
                        rows={2}
                        value={exp.description || ''}
                        onChange={(e) => updateData((d) => {
                          d.experiences[expIdx].description = e.target.value;
                          return d;
                        })}
                        placeholder="Core responsibilities and system architecture overview..."
                        className="w-full bg-white border border-[#EEE9E7] rounded-lg p-2.5 text-xs text-[#202024] focus:outline-hidden"
                      />
                    </div>

                    {/* Bullet Highlights */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Achievement Bullets (STAR Format)</label>
                        <button
                          type="button"
                          onClick={() => updateData((d) => {
                            d.experiences[expIdx].highlights = d.experiences[expIdx].highlights || [];
                            d.experiences[expIdx].highlights.push('Engineered new feature resulting in measurable performance improvement.');
                            return d;
                          })}
                          className="text-[10px] font-semibold text-[#F45B3D] hover:text-[#D9432A] flex items-center space-x-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Bullet</span>
                        </button>
                      </div>

                      {(exp.highlights || []).map((h: string, hIdx: number) => (
                        <div key={hIdx} className="flex items-center space-x-2">
                          <span className="text-[#F45B3D] font-bold text-xs">•</span>
                          <input
                            type="text"
                            value={h}
                            onChange={(e) => updateData((d) => {
                              d.experiences[expIdx].highlights[hIdx] = e.target.value;
                              return d;
                            })}
                            className="flex-1 bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                          />
                          <button
                            type="button"
                            onClick={() => updateData((d) => {
                              d.experiences[expIdx].highlights.splice(hIdx, 1);
                              return d;
                            })}
                            className="text-[#777477] hover:text-[#BE123C] p-1 cursor-pointer"
                            title="Remove bullet"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 5: EDUCATION */}
          {activeTab === 'education' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#202024]">Education Background ({educations.length})</h3>
                <button
                  type="button"
                  onClick={() => updateData((d) => {
                    d.educations = d.educations || [];
                    d.educations.push({
                      institution: 'Addis Ababa University',
                      degree: 'B.Sc. in Computer Science',
                      location: personal.location || 'Ethiopia',
                      start_date: '2020',
                      end_date: '2024',
                      details: 'CGPA: 3.80/4.00 | Academic Excellence Award',
                    });
                    return d;
                  })}
                  className="bg-[#F45B3D] hover:bg-[#D9432A] text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Education</span>
                </button>
              </div>

              {educations.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#777477] bg-[#FFF9F5] rounded-2xl border border-[#EEE9E7]">
                  No education entries yet. Click "Add Education" to create one.
                </div>
              ) : (
                educations.map((edu: any, eduIdx: number) => (
                  <div key={eduIdx} className="bg-[#FFF9F5] p-4 rounded-2xl border border-[#EEE9E7] space-y-3 relative">
                    <div className="flex items-center justify-between border-b border-[#EEE9E7] pb-2">
                      <span className="text-xs font-bold text-[#F45B3D]">Education #{eduIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() => updateData((d) => {
                          d.educations.splice(eduIdx, 1);
                          return d;
                        })}
                        className="text-[#777477] hover:text-[#BE123C] p-1 rounded-lg transition-colors cursor-pointer"
                        title="Delete this education"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">University / Institution</label>
                        <input
                          type="text"
                          value={edu.institution || ''}
                          onChange={(e) => updateData((d) => {
                            d.educations[eduIdx].institution = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. Addis Ababa University (AAiT)"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Degree & Major</label>
                        <input
                          type="text"
                          value={edu.degree || ''}
                          onChange={(e) => updateData((d) => {
                            d.educations[eduIdx].degree = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. Bachelor of Science in Software Engineering"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Start Year</label>
                        <input
                          type="text"
                          value={edu.start_date || ''}
                          onChange={(e) => updateData((d) => {
                            d.educations[eduIdx].start_date = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. 2020"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Graduation Year</label>
                        <input
                          type="text"
                          value={edu.end_date || ''}
                          onChange={(e) => updateData((d) => {
                            d.educations[eduIdx].end_date = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. 2024"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#514D4D]">Honors / CGPA / Details</label>
                      <input
                        type="text"
                        value={edu.details || ''}
                        onChange={(e) => updateData((d) => {
                          d.educations[eduIdx].details = e.target.value;
                          return d;
                        })}
                        placeholder="e.g. CGPA: 3.86/4.00 • Very Great Distinction • Dean's List"
                        className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 6: PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#202024]">Key Projects ({projects.length})</h3>
                <button
                  type="button"
                  onClick={() => updateData((d) => {
                    d.projects = d.projects || [];
                    d.projects.push({
                      name: 'Full Stack Web Platform',
                      role: 'Lead Architect',
                      description: 'Engineered high-performance web solution with modern cloud architecture.',
                      technologies: ['React', 'Node.js', 'PostgreSQL'],
                      highlights: ['Automated workflows boosting system throughput by 30%.'],
                      url: 'https://github.com/example/project',
                    });
                    return d;
                  })}
                  className="bg-[#F45B3D] hover:bg-[#D9432A] text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Project</span>
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#777477] bg-[#FFF9F5] rounded-2xl border border-[#EEE9E7]">
                  No projects added yet. Click "Add Project" to showcase capstones or client work.
                </div>
              ) : (
                projects.map((proj: any, pIdx: number) => (
                  <div key={pIdx} className="bg-[#FFF9F5] p-4 rounded-2xl border border-[#EEE9E7] space-y-3 relative">
                    <div className="flex items-center justify-between border-b border-[#EEE9E7] pb-2">
                      <span className="text-xs font-bold text-[#F45B3D]">Project #{pIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() => updateData((d) => {
                          d.projects.splice(pIdx, 1);
                          return d;
                        })}
                        className="text-[#777477] hover:text-[#BE123C] p-1 rounded-lg transition-colors cursor-pointer"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Project Name</label>
                        <input
                          type="text"
                          value={proj.name || proj.title || ''}
                          onChange={(e) => updateData((d) => {
                            d.projects[pIdx].name = e.target.value;
                            d.projects[pIdx].title = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. AI Mock Interview Platform"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#514D4D]">Role</label>
                        <input
                          type="text"
                          value={proj.role || ''}
                          onChange={(e) => updateData((d) => {
                            d.projects[pIdx].role = e.target.value;
                            return d;
                          })}
                          placeholder="e.g. Lead Full Stack Architect"
                          className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#514D4D]">Tech Stack (comma-separated)</label>
                      <input
                        type="text"
                        value={Array.isArray(proj.technologies) ? proj.technologies.join(', ') : (proj.technologies || '')}
                        onChange={(e) => updateData((d) => {
                          d.projects[pIdx].technologies = e.target.value.split(/[,;\n]+/).map((s: string) => s.trim()).filter(Boolean);
                          return d;
                        })}
                        placeholder="e.g. Next.js, Node.js, Express, SQLite, Gemini AI"
                        className="w-full bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#514D4D]">Description & Results</label>
                      <textarea
                        rows={2}
                        value={proj.description || (Array.isArray(proj.highlights) ? proj.highlights.join('. ') : '')}
                        onChange={(e) => updateData((d) => {
                          d.projects[pIdx].description = e.target.value;
                          return d;
                        })}
                        placeholder="Describe key features built, architectural choices, and measurable outcomes..."
                        className="w-full bg-white border border-[#EEE9E7] rounded-lg p-2.5 text-xs text-[#202024] focus:outline-hidden"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 7: CERTIFICATIONS & LANGUAGES */}
          {activeTab === 'certifications' && (
            <div className="space-y-6">
              {/* Languages */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#202024]">Spoken Languages (comma-separated)</label>
                <input
                  type="text"
                  value={languagesStr}
                  onChange={(e) => {
                    const list = e.target.value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
                    updateData((d) => {
                      d.languages = list;
                      return d;
                    });
                  }}
                  placeholder="e.g. English (Fluent), Amharic (Native), French (Intermediate)"
                  className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl px-3 py-2 text-xs text-[#202024] focus:outline-hidden"
                />
              </div>

              {/* Certifications List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#202024]">Certifications & Training ({certifications.length})</h3>
                  <button
                    type="button"
                    onClick={() => updateData((d) => {
                      d.certifications = d.certifications || [];
                      d.certifications.push({
                        name: 'AWS Certified Solutions Architect',
                        issuer: 'Amazon Web Services',
                        date: '2023',
                      });
                      return d;
                    })}
                    className="bg-[#F45B3D] hover:bg-[#D9432A] text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Certification</span>
                  </button>
                </div>

                {certifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#777477] bg-[#FFF9F5] rounded-2xl border border-[#EEE9E7]">
                    No certifications added yet.
                  </div>
                ) : (
                  certifications.map((cert: any, cIdx: number) => (
                    <div key={cIdx} className="bg-[#FFF9F5] p-3.5 rounded-2xl border border-[#EEE9E7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 w-full">
                        <input
                          type="text"
                          value={cert.name || ''}
                          onChange={(e) => updateData((d) => {
                            d.certifications[cIdx].name = e.target.value;
                            return d;
                          })}
                          placeholder="Certification Name"
                          className="bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                        <input
                          type="text"
                          value={cert.issuer || cert.issuing_organization || ''}
                          onChange={(e) => updateData((d) => {
                            d.certifications[cIdx].issuer = e.target.value;
                            return d;
                          })}
                          placeholder="Issuer (e.g. AWS, Meta)"
                          className="bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                        <input
                          type="text"
                          value={cert.date || cert.year || ''}
                          onChange={(e) => updateData((d) => {
                            d.certifications[cIdx].date = e.target.value;
                            return d;
                          })}
                          placeholder="Year / Date"
                          className="bg-white border border-[#EEE9E7] rounded-lg px-2.5 py-1.5 text-xs text-[#202024] focus:outline-hidden"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => updateData((d) => {
                          d.certifications.splice(cIdx, 1);
                          return d;
                        })}
                        className="text-[#777477] hover:text-[#BE123C] p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="Delete certification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>

        {/* Modal Action Footer */}
        <div className="p-4 sm:p-5 border-t border-[#EEE9E7] bg-[#FFF9F5] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#514D4D] flex items-center space-x-1.5">
            <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
            <span>Changes are automatically synced to the template preview in real-time.</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {onSaveToProfile && (
              <button
                type="button"
                onClick={onSaveToProfile}
                className="bg-[#FFF0EA] hover:bg-[#FFF0EA] text-[#D9432A] border border-[#FFE8D5] text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                title="Sync these edited details directly to your candidate profile"
              >
                Sync to Candidate Profile
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial bg-[#F45B3D] hover:bg-[#D9432A] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-[0_4px_20px_rgba(244,91,61,0.18)] flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Done Editing</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

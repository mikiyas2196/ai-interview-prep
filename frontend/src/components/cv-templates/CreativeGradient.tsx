'use client';

import React from 'react';
import { Sparkles, FolderGit2, CheckCircle2 } from 'lucide-react';

export const CreativeGradient: React.FC<{ data: any; accent?: string; isEditable?: boolean }> = ({ data, isEditable }) => {
  const p = data?.personal_info || {};
  const skills = data?.skills || {};
  const experiences = data?.experiences || [];
  const educations = data?.educations || [];
  const projects = data?.projects || [];
  const certs = data?.certifications || [];
  const languages = data?.languages || [];

  return (
    <div
      id="cv-print-root"
      contentEditable={isEditable}
      suppressContentEditableWarning={true}
      className={`w-[794px] min-w-[794px] max-w-[794px] min-h-[1123px] bg-white text-slate-800 font-sans shadow-2xl rounded-xs print:shadow-none print:max-w-none text-xs box-border overflow-hidden flex flex-col justify-between ${
        isEditable ? 'outline-3 outline-dashed outline-amber-500 ring-4 ring-amber-500/20 cursor-text' : ''
      }`}
      style={{ width: '794px', minHeight: '1123px' }}
    >
      <div className="flex-1 flex flex-col">
        {/* Top Gradient Banner */}
        <div className="bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white px-8 py-6 box-border">
          <div className="flex items-center justify-between gap-4">
            <div className="max-w-[460px]">
              <span className="inline-flex items-center text-[9.5px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full mb-1">
                <Sparkles className="w-2.5 h-2.5 mr-1 text-amber-300" /> Professional Portfolio
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">{p.full_name || 'Candidate Name'}</h1>
              <p className="text-indigo-100 font-medium text-xs mt-0.5">{p.headline || 'Creative Specialist'}</p>
            </div>
            <div className="text-[10.5px] space-y-0.5 bg-black/15 backdrop-blur-xs px-3 py-2 rounded-lg border border-white/10 text-right shrink-0">
              {p.email && <div>{p.email}</div>}
              {p.phone && <div>{p.phone}</div>}
              {p.location && <div>{p.location}</div>}
              {p.website && <div className="text-indigo-200">{p.website.replace(/^https?:\/\//, '')}</div>}
            </div>
          </div>
        </div>

        <div className="px-8 py-6 space-y-5 flex-1 flex flex-col justify-evenly box-border">
          {/* About */}
          {data.summary && (
            <div className="bg-indigo-50/50 p-3 rounded-lg border border-indigo-100">
              <h2 className="text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-900 mb-0.5 flex items-center gap-1.5">
                <span>About Me</span>
              </h2>
              <p className="text-slate-700 text-[11px] leading-relaxed">{data.summary}</p>
            </div>
          )}

          {/* Skills */}
          {((skills.technical && skills.technical.length > 0) || (skills.tools && skills.tools.length > 0)) && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 pb-0.5 mb-1.5 flex items-center gap-1.5">
                <span className="w-1.5 h-3.5 bg-gradient-to-b from-indigo-500 to-violet-600 rounded-full"></span>
                <span>Skills & Toolkit</span>
              </h2>
              <div className="flex flex-wrap gap-1">
                {(skills.technical || []).map((s: string, i: number) => (
                  <span key={i} className="bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-200/80">
                    {s}
                  </span>
                ))}
                {(skills.tools || []).map((s: string, i: number) => (
                  <span key={i} className="bg-cyan-50 text-cyan-800 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-cyan-200">
                    {s}
                  </span>
                ))}
                {(skills.soft || []).map((s: string, i: number) => (
                  <span key={i} className="bg-emerald-50 text-emerald-800 text-[10px] font-medium px-2 py-0.5 rounded-full border border-emerald-200">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Experience */}
          {experiences.length > 0 && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 pb-0.5 mb-2 flex items-center gap-1.5">
                <span className="w-1.5 h-3.5 bg-gradient-to-b from-indigo-500 to-violet-600 rounded-full"></span>
                <span>Experience & Track Record</span>
              </h2>
              <div className="space-y-2.5">
                {experiences.map((exp: any, i: number) => (
                  <div key={i} className="relative pl-3.5 border-l-2 border-indigo-200 space-y-0.5">
                    <div className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-white"></div>
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-bold text-slate-900 text-xs">{exp.title}</h3>
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full">
                        {exp.start_date} – {exp.end_date || 'Present'}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600">{exp.company} {exp.location && `• ${exp.location}`}</div>
                    {exp.description && <p className="text-slate-600 text-[10.5px] leading-snug">{exp.description}</p>}
                    {exp.highlights && exp.highlights.length > 0 && (
                      <ul className="space-y-0.5 text-slate-600 text-[10px] mt-0.5">
                        {exp.highlights.slice(0, 3).map((h: string, hIdx: number) => (
                          <li key={hIdx} className="flex items-start gap-1 leading-snug">
                            <CheckCircle2 className="w-3 h-3 text-indigo-500 shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Projects */}
          {projects.length > 0 && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 pb-0.5 mb-1.5 flex items-center gap-1.5">
                <span className="w-1.5 h-3.5 bg-gradient-to-b from-indigo-500 to-violet-600 rounded-full"></span>
                <span>Featured Work & Projects</span>
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {projects.slice(0, 2).map((proj: any, i: number) => (
                  <div key={i} className="p-2.5 bg-gradient-to-br from-white to-slate-50 border border-slate-200 rounded-lg space-y-0.5">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
                        <FolderGit2 className="w-3 h-3 text-indigo-500 shrink-0" />
                        <span>{proj.name || proj.title}</span>
                      </h3>
                    </div>
                    <p className="text-slate-600 text-[10px] leading-snug">{proj.description}</p>
                    {proj.technologies && proj.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {proj.technologies.map((t: string, tIdx: number) => (
                          <span key={tIdx} className="text-[8.5px] bg-slate-200/70 text-slate-700 px-1 py-0.2 rounded font-mono">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Education & Certifications */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            {educations.length > 0 && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 pb-0.5 mb-1.5 flex items-center gap-1.5">
                  <span className="w-1.5 h-3.5 bg-gradient-to-b from-indigo-500 to-violet-600 rounded-full"></span>
                  <span>Education</span>
                </h2>
                {educations.map((edu: any, i: number) => (
                  <div key={i} className="text-xs space-y-0.5">
                    <div className="font-bold text-slate-800 text-[11px]">{edu.degree}</div>
                    <div className="text-indigo-600 font-medium text-[10.5px]">{edu.institution}</div>
                    <div className="text-slate-400 text-[10px]">{edu.start_date} – {edu.end_date}</div>
                    {edu.details && <div className="text-slate-600 italic text-[10px]">{edu.details}</div>}
                  </div>
                ))}
              </div>
            )}

            {(certs.length > 0 || languages.length > 0) && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 pb-0.5 mb-1.5 flex items-center gap-1.5">
                  <span className="w-1.5 h-3.5 bg-gradient-to-b from-indigo-500 to-violet-600 rounded-full"></span>
                  <span>Certifications & Languages</span>
                </h2>
                <div className="space-y-1 text-xs">
                  {certs.map((c: any, i: number) => (
                    <div key={i} className="text-slate-700 text-[10.5px]">
                      <span className="font-bold">{c.name}</span> {c.issuer && `(${c.issuer})`}
                    </div>
                  ))}
                  {languages.length > 0 && (
                    <div className="text-slate-600 text-[10.5px] pt-0.5">
                      <span className="font-bold text-slate-700">Languages:</span> {languages.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-7 py-2 bg-gradient-to-r from-violet-50 to-indigo-50 border-t border-indigo-100 flex justify-between items-center text-[9.5px] text-slate-400">
        <span>{p.full_name || 'Candidate'} • Creative Portfolio</span>
        <span>A4 Single Page Format</span>
      </div>
    </div>
  );
};

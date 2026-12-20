'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export const TechMinimalist: React.FC<{ data: any; accent?: string; isEditable?: boolean }> = ({ data, isEditable }) => {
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
      className={`w-[794px] min-w-[794px] max-w-[794px] min-h-[1123px] bg-white text-slate-900 font-sans shadow-2xl rounded-xs print:shadow-none print:max-w-none text-xs p-7 box-border overflow-hidden flex flex-col justify-between ${
        isEditable ? 'outline-3 outline-dashed outline-amber-500 ring-4 ring-amber-500/20 cursor-text' : ''
      }`}
      style={{ width: '794px', minHeight: '1123px' }}
    >
      <div className="space-y-5 flex-1 flex flex-col justify-evenly">
        {/* Header */}
        <div className="border-b border-slate-300 pb-3">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 font-mono">{p.full_name || 'Candidate Name'}</h1>
              <p className="text-emerald-700 font-semibold text-xs mt-0.5 font-mono">{p.headline || 'Software Engineer'}</p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[11px] text-slate-600 font-mono text-right shrink-0">
              {p.email && <span>{p.email}</span>}
              {p.phone && <span>• {p.phone}</span>}
              {p.location && <span>• {p.location}</span>}
              {p.website && <span>• {p.website.replace(/^https?:\/\//, '')}</span>}
            </div>
          </div>
        </div>

        {/* Summary */}
        {data.summary && (
          <div className="space-y-1">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400 font-mono">// About</h2>
            <p className="text-slate-700 text-[11px] leading-relaxed">{data.summary}</p>
          </div>
        )}

        {/* Technical Stack */}
        {((skills.technical && skills.technical.length > 0) || (skills.tools && skills.tools.length > 0)) && (
          <div className="space-y-1.5">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400 font-mono">// Tech Stack & Proficiencies</h2>
            <div className="grid grid-cols-2 gap-2 text-[10.5px]">
              {skills.technical && skills.technical.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 p-2 rounded font-mono">
                  <span className="font-bold text-slate-800">Languages & Frameworks: </span>
                  <span className="text-slate-600">{skills.technical.join(', ')}</span>
                </div>
              )}
              {skills.tools && skills.tools.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 p-2 rounded font-mono">
                  <span className="font-bold text-slate-800">Tools, Cloud & DevOps: </span>
                  <span className="text-slate-600">{skills.tools.join(', ')}</span>
                </div>
              )}
              {skills.soft && skills.soft.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 p-2 rounded font-mono col-span-2">
                  <span className="font-bold text-slate-800">Leadership & Practices: </span>
                  <span className="text-slate-600">{skills.soft.join(', ')}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Work Experience */}
        {experiences.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400 font-mono">// Experience</h2>
            <div className="space-y-2.5">
              {experiences.map((exp: any, i: number) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex justify-between items-baseline font-mono">
                    <h3 className="font-bold text-slate-900 text-xs">
                      {exp.title} <span className="font-normal text-emerald-700">@ {exp.company}</span>
                    </h3>
                    <span className="text-[10px] text-slate-500 font-normal">
                      {exp.start_date} → {exp.end_date || 'Present'}
                    </span>
                  </div>
                  {exp.description && <p className="text-slate-600 text-[10.5px] leading-snug">{exp.description}</p>}
                  {exp.highlights && exp.highlights.length > 0 && (
                    <ul className="list-disc list-inside space-y-0.5 text-slate-700 text-[10px] pl-0.5">
                      {exp.highlights.slice(0, 3).map((h: string, hIdx: number) => (
                        <li key={hIdx} className="leading-snug">{h}</li>
                      ))}
                    </ul>
                  )}
                  {exp.technologies && exp.technologies.length > 0 && (
                    <div className="text-[9.5px] text-slate-500 font-mono pt-0.5">
                      stack: [{exp.technologies.join(', ')}]
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Projects */}
        {projects.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400 font-mono">// Selected Projects</h2>
            <div className="grid grid-cols-2 gap-2">
              {projects.slice(0, 2).map((proj: any, i: number) => (
                <div key={i} className="border border-slate-200 p-2.5 rounded bg-white space-y-0.5">
                  <div className="flex justify-between items-baseline font-mono">
                    <h3 className="font-bold text-slate-900 text-[11px]">
                      {proj.name || proj.title} {proj.role && <span className="text-[9.5px] text-emerald-700 font-normal">({proj.role})</span>}
                    </h3>
                    {proj.url && (
                      <a href={proj.url} target="_blank" rel="noreferrer" className="text-[9px] text-emerald-600 hover:underline inline-flex items-center">
                        live demo <ArrowUpRight className="w-2.5 h-2.5 ml-0.5" />
                      </a>
                    )}
                  </div>
                  <p className="text-slate-600 text-[10px] leading-snug">{proj.description}</p>
                  {proj.technologies && proj.technologies.length > 0 && (
                    <div className="text-[9px] text-slate-400 font-mono">
                      build: {proj.technologies.join(' / ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education & Certs */}
        <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-3 font-mono text-xs">
          {educations.length > 0 && (
            <div className="space-y-1">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">// Education</h2>
              {educations.map((edu: any, i: number) => (
                <div key={i} className="space-y-0.5">
                  <div className="font-bold text-slate-800 text-[10.5px]">{edu.degree}</div>
                  <div className="text-slate-600 text-[10px]">{edu.institution} ({edu.start_date} - {edu.end_date})</div>
                  {edu.details && <div className="text-[9.5px] text-emerald-700 italic">{edu.details}</div>}
                </div>
              ))}
            </div>
          )}
          {(certs.length > 0 || languages.length > 0) && (
            <div className="space-y-1">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">// Credentials</h2>
              {certs.map((c: any, i: number) => (
                <div key={i} className="text-slate-700 text-[10px]">
                  • {c.name} {c.issuer && <span className="text-slate-500">({c.issuer})</span>}
                </div>
              ))}
              {languages.length > 0 && (
                <div className="pt-0.5 text-slate-600 text-[10px]">
                  languages: {languages.join(', ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Terminal style footer */}
      <div className="pt-3 border-t border-slate-200 flex justify-between items-center font-mono text-[9.5px] text-slate-400">
        <span>// {p.full_name || 'candidate'}.ts - compiled successfully</span>
        <span>A4 single page</span>
      </div>
    </div>
  );
};

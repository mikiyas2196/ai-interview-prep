'use client';

import React from 'react';

export const ClassicCorporate: React.FC<{ data: any; accent?: string; isEditable?: boolean }> = ({ data, isEditable }) => {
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
      className={`w-[794px] min-w-[794px] max-w-[794px] min-h-[1123px] bg-white text-slate-900 font-serif shadow-2xl rounded-xs print:shadow-none print:max-w-none text-xs p-7 box-border overflow-hidden flex flex-col justify-between ${
        isEditable ? 'outline-3 outline-dashed outline-amber-500 ring-4 ring-amber-500/20 cursor-text' : ''
      }`}
      style={{ width: '794px', minHeight: '1123px' }}
    >
      <div className="space-y-5 flex-1 flex flex-col justify-evenly">
        {/* Centered Traditional Header */}
        <div className="text-center space-y-1 border-b-2 border-slate-900 pb-3">
          <h1 className="text-2xl font-bold tracking-normal uppercase text-slate-950 font-serif">{p.full_name || 'Candidate Name'}</h1>
          <p className="text-xs font-semibold tracking-wide text-slate-700 italic">{p.headline || 'Senior Executive'}</p>
          <div className="flex flex-wrap justify-center items-center gap-x-3 text-[10.5px] text-slate-700 font-sans pt-0.5">
            {p.location && <span>{p.location}</span>}
            {p.phone && <span>• {p.phone}</span>}
            {p.email && <span>• {p.email}</span>}
            {p.website && <span>• {p.website.replace(/^https?:\/\//, '')}</span>}
          </div>
        </div>

        {/* Summary */}
        {data.summary && (
          <div className="space-y-0.5">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 font-sans">
              Executive Summary
            </h2>
            <p className="text-slate-800 text-[11px] leading-relaxed font-serif pt-0.5">{data.summary}</p>
          </div>
        )}

        {/* Areas of Expertise / Skills */}
        {((skills.technical && skills.technical.length > 0) || (skills.tools && skills.tools.length > 0)) && (
          <div className="space-y-0.5">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 font-sans">
              Areas of Expertise & Skills
            </h2>
            <div className="text-[10.5px] text-slate-800 font-sans pt-0.5 leading-snug space-y-0.5">
              {skills.technical && skills.technical.length > 0 && (
                <div><strong className="font-semibold text-slate-900">Technical Skills:</strong> {skills.technical.join(' • ')}</div>
              )}
              {skills.tools && skills.tools.length > 0 && (
                <div><strong className="font-semibold text-slate-900">Tools & Systems:</strong> {skills.tools.join(' • ')}</div>
              )}
              {skills.soft && skills.soft.length > 0 && (
                <div><strong className="font-semibold text-slate-900">Professional Competencies:</strong> {skills.soft.join(' • ')}</div>
              )}
            </div>
          </div>
        )}

        {/* Experience */}
        {experiences.length > 0 && (
          <div className="space-y-1.5">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 font-sans">
              Professional Experience
            </h2>
            <div className="space-y-2 pt-0.5">
              {experiences.map((exp: any, i: number) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex justify-between items-baseline font-serif">
                    <span className="font-bold text-slate-900 text-xs">{exp.title}</span>
                    <span className="text-[10.5px] text-slate-700 font-sans italic">{exp.start_date} – {exp.end_date || 'Present'}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-semibold text-slate-800 font-sans">
                    <span>{exp.company}</span>
                    {exp.location && <span className="font-normal text-slate-600">{exp.location}</span>}
                  </div>
                  {exp.description && <p className="text-slate-800 text-[10.5px] leading-snug font-serif">{exp.description}</p>}
                  {exp.highlights && exp.highlights.length > 0 && (
                    <ul className="list-disc list-inside space-y-0.5 text-slate-800 text-[10px] font-serif pl-0.5">
                      {exp.highlights.slice(0, 3).map((h: string, idx: number) => (
                        <li key={idx} className="leading-snug">{h}</li>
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
          <div className="space-y-1.5">
            <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 font-sans">
              Key Projects & Initiatives
            </h2>
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              {projects.slice(0, 2).map((proj: any, i: number) => (
                <div key={i} className="p-2 border border-slate-200 rounded space-y-0.5">
                  <div className="flex justify-between items-baseline">
                    <span className="font-bold text-slate-900 text-[11px] font-serif">{proj.name || proj.title}</span>
                    {proj.role && <span className="text-[9.5px] text-slate-600 font-sans italic">({proj.role})</span>}
                  </div>
                  <p className="text-slate-800 text-[10px] font-serif leading-snug">{proj.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education & Credentials */}
        <div className="grid grid-cols-2 gap-4 pt-1">
          {educations.length > 0 && (
            <div className="space-y-0.5">
              <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 font-sans">
                Education
              </h2>
              <div className="space-y-1 pt-0.5">
                {educations.map((edu: any, i: number) => (
                  <div key={i} className="text-[10.5px]">
                    <div className="font-bold text-slate-900">{edu.degree}</div>
                    <div className="text-slate-700">{edu.institution}</div>
                    <div className="text-slate-500 text-[9.5px]">{edu.start_date} – {edu.end_date}</div>
                    {edu.details && <div className="italic text-slate-600 text-[9.5px]">{edu.details}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(certs.length > 0 || languages.length > 0) && (
            <div className="space-y-0.5">
              <h2 className="text-[10.5px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 font-sans">
                Certifications & Languages
              </h2>
              <div className="space-y-0.5 text-[10.5px] pt-0.5">
                {certs.map((c: any, i: number) => (
                  <div key={i} className="text-slate-800">
                    • <strong>{c.name}</strong> {c.issuer && `— ${c.issuer}`}
                  </div>
                ))}
                {languages.length > 0 && (
                  <div className="pt-0.5 text-slate-800">
                    <strong>Languages:</strong> {languages.join(', ')}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Ivy League Footer */}
      <div className="pt-3 border-t border-slate-300 flex justify-between items-center text-[9.5px] text-slate-500 font-sans">
        <span>{p.full_name || 'Candidate'} — Professional Resume</span>
        <span>Standard 1-Page Format</span>
      </div>
    </div>
  );
};

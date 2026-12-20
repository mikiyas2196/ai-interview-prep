'use client';

import React from 'react';
import { Mail, Phone, MapPin, Globe } from 'lucide-react';

export const CompactTwoColumn: React.FC<{ data: any; accent?: string; isEditable?: boolean }> = ({ data, isEditable }) => {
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
      className={`w-[794px] min-w-[794px] max-w-[794px] min-h-[1123px] bg-white text-slate-800 font-sans shadow-2xl rounded-xs print:shadow-none print:max-w-none text-xs flex flex-row box-border overflow-hidden ${
        isEditable ? 'outline-3 outline-dashed outline-amber-500 ring-4 ring-amber-500/20 cursor-text' : ''
      }`}
      style={{ width: '794px', minHeight: '1123px' }}
    >
      {/* Left Sidebar (33%) */}
      <div className="w-[33%] bg-slate-900 text-slate-200 p-5 space-y-3.5 flex flex-col justify-between shrink-0 box-border">
        <div className="space-y-3.5">
          {/* Avatar / Initials */}
          <div>
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white font-black text-xl flex items-center justify-center shadow-md shadow-indigo-600/30 mb-2">
              {(p.full_name || 'CV').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <h1 className="text-base font-extrabold text-white uppercase leading-tight">{p.full_name || 'Candidate Name'}</h1>
            <p className="text-indigo-400 font-medium text-[11px] mt-0.5">{p.headline || 'Professional'}</p>
          </div>

          {/* Contact Details */}
          <div className="space-y-1.5 border-t border-slate-800 pt-3 text-[10.5px]">
            <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Contact</h2>
            {p.email && (
              <div className="flex items-center space-x-1.5 text-slate-300 break-all">
                <Mail className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>{p.email}</span>
              </div>
            )}
            {p.phone && (
              <div className="flex items-center space-x-1.5 text-slate-300">
                <Phone className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>{p.phone}</span>
              </div>
            )}
            {p.location && (
              <div className="flex items-center space-x-1.5 text-slate-300">
                <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>{p.location}</span>
              </div>
            )}
            {p.website && (
              <div className="flex items-center space-x-1.5 text-slate-300 break-all">
                <Globe className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>{p.website.replace(/^https?:\/\//, '')}</span>
              </div>
            )}
          </div>

          {/* Skills Column */}
          {((skills.technical && skills.technical.length > 0) || (skills.tools && skills.tools.length > 0)) && (
            <div className="space-y-1.5 border-t border-slate-800 pt-3">
              <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Core Skills</h2>
              <div className="flex flex-wrap gap-1">
                {(skills.technical || []).map((s: string, i: number) => (
                  <span key={i} className="bg-slate-800 text-indigo-300 text-[9.5px] font-medium px-1.5 py-0.5 rounded border border-slate-700">
                    {s}
                  </span>
                ))}
                {(skills.tools || []).map((s: string, i: number) => (
                  <span key={i} className="bg-slate-800/80 text-cyan-300 text-[9.5px] font-medium px-1.5 py-0.5 rounded border border-slate-700/60">
                    {s}
                  </span>
                ))}
                {(skills.soft || []).map((s: string, i: number) => (
                  <span key={i} className="bg-slate-800/60 text-slate-300 text-[9.5px] px-1.5 py-0.5 rounded">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Education */}
          {educations.length > 0 && (
            <div className="space-y-1.5 border-t border-slate-800 pt-3 text-[10.5px]">
              <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Education</h2>
              <div className="space-y-1.5">
                {educations.map((edu: any, i: number) => (
                  <div key={i} className="space-y-0.2">
                    <div className="font-bold text-white text-[11px]">{edu.degree}</div>
                    <div className="text-indigo-400 text-[10px]">{edu.institution}</div>
                    <div className="text-slate-400 text-[9.5px]">{edu.start_date} – {edu.end_date || 'Present'}</div>
                    {edu.details && <div className="text-slate-300 text-[9.5px] italic leading-tight">{edu.details}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Certifications */}
          {certs.length > 0 && (
            <div className="space-y-1 border-t border-slate-800 pt-3 text-[10.5px]">
              <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Certifications</h2>
              <div className="space-y-1">
                {certs.map((c: any, i: number) => (
                  <div key={i} className="text-slate-300">
                    <div className="font-semibold text-white text-[10px]">{c.name}</div>
                    <div className="text-[9px] text-slate-400">{c.issuer}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Languages */}
          {languages.length > 0 && (
            <div className="space-y-1 border-t border-slate-800 pt-3 text-[10.5px]">
              <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Languages</h2>
              <p className="text-slate-300 text-[10px]">{languages.join(' • ')}</p>
            </div>
          )}
        </div>

        <div className="text-[9px] text-slate-500 pt-3 border-t border-slate-800/60">
          Professional CV Profile • A4
        </div>
      </div>

      {/* Right Main Column (67%) */}
      <div className="w-[67%] p-6 space-y-4 box-border flex flex-col justify-between">
        <div className="space-y-4">
          {/* Executive Summary */}
          {data.summary && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b-2 border-indigo-600 pb-0.5 mb-1.5">
                Profile Summary
              </h2>
              <p className="text-slate-600 text-[11px] leading-relaxed">{data.summary}</p>
            </div>
          )}

          {/* Experience */}
          {experiences.length > 0 && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b-2 border-indigo-600 pb-0.5 mb-2">
                Work Experience
              </h2>
              <div className="space-y-2.5">
                {experiences.map((exp: any, i: number) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-bold text-slate-900 text-xs">{exp.title}</h3>
                      <span className="text-[10px] font-semibold text-slate-500">{exp.start_date} – {exp.end_date || 'Present'}</span>
                    </div>
                    <div className="text-[11px] font-medium text-indigo-700">{exp.company} {exp.location && `• ${exp.location}`}</div>
                    {exp.description && <p className="text-slate-600 text-[10.5px] leading-snug">{exp.description}</p>}
                    {exp.highlights && exp.highlights.length > 0 && (
                      <ul className="list-disc list-inside space-y-0.5 text-slate-600 text-[10px] pl-0.5">
                        {exp.highlights.slice(0, 3).map((h: string, hIdx: number) => (
                          <li key={hIdx} className="leading-snug">{h}</li>
                        ))}
                      </ul>
                    )}
                    {exp.technologies && exp.technologies.length > 0 && (
                      <div className="text-[9.5px] text-slate-400 pt-0.5">
                        <span className="font-semibold text-slate-500">Tech:</span> {exp.technologies.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Projects */}
          {projects.length > 0 && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b-2 border-indigo-600 pb-0.5 mb-2">
                Key Projects
              </h2>
              <div className="space-y-2">
                {projects.slice(0, 2).map((proj: any, i: number) => (
                  <div key={i} className="p-2.5 bg-slate-50 rounded border border-slate-200 space-y-0.5">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-slate-900 text-[11px]">{proj.name || proj.title}</h3>
                      {proj.role && <span className="text-[9.5px] text-indigo-600 font-semibold">{proj.role}</span>}
                    </div>
                    <p className="text-slate-600 text-[10px] leading-snug">{proj.description}</p>
                    {proj.highlights && proj.highlights.length > 0 && (
                      <ul className="text-[9.5px] text-slate-600 list-disc list-inside space-y-0.5">
                        {proj.highlights.slice(0, 2).map((h: string, idx: number) => (
                          <li key={idx}>{h}</li>
                        ))}
                      </ul>
                    )}
                    {proj.technologies && proj.technologies.length > 0 && (
                      <div className="text-[9px] text-slate-500 font-mono">
                        Stack: {proj.technologies.join(' • ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[9px] text-slate-400">
          <span>{p.full_name || 'Candidate'}</span>
          <span>A4 1-Page Layout</span>
        </div>
      </div>
    </div>
  );
};

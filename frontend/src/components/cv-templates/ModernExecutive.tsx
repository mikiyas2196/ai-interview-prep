'use client';

import React from 'react';
import { Mail, Phone, MapPin, Globe } from 'lucide-react';

export const ModernExecutive: React.FC<{ data: any; accent?: string; isEditable?: boolean }> = ({ data, isEditable }) => {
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
        {/* Top Header Banner */}
        <div className="bg-slate-900 text-white px-8 py-6 border-b-4 border-indigo-600 box-border">
          <div className="flex items-center justify-between gap-4">
            <div className="max-w-[460px]">
              <h1 className="text-2xl font-black tracking-tight text-white uppercase leading-tight">{p.full_name || 'Your Full Name'}</h1>
              <p className="text-indigo-400 font-semibold text-xs mt-0.5 tracking-wide">{p.headline || 'Professional Headline'}</p>
            </div>
            <div className="text-[11px] space-y-1 text-slate-300 text-right shrink-0">
              {p.email && (
                <div className="flex items-center justify-end space-x-1.5">
                  <span>{p.email}</span>
                  <Mail className="w-3 h-3 text-indigo-400 shrink-0" />
                </div>
              )}
              {p.phone && (
                <div className="flex items-center justify-end space-x-1.5">
                  <span>{p.phone}</span>
                  <Phone className="w-3 h-3 text-indigo-400 shrink-0" />
                </div>
              )}
              {p.location && (
                <div className="flex items-center justify-end space-x-1.5">
                  <span>{p.location}</span>
                  <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                </div>
              )}
              {p.website && (
                <div className="flex items-center justify-end space-x-1.5">
                  <span>{p.website.replace(/^https?:\/\//, '')}</span>
                  <Globe className="w-3 h-3 text-indigo-400 shrink-0" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-8 py-6 space-y-5 flex-1 flex flex-col justify-evenly box-border">
          {/* Executive Summary */}
          {data.summary && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5 mb-1.5 flex items-center space-x-1.5">
                <span className="w-2 h-2 bg-indigo-600 rounded-xs inline-block"></span>
                <span>Executive Profile</span>
              </h2>
              <p className="text-slate-600 leading-relaxed text-[11px]">{data.summary}</p>
            </div>
          )}

          {/* Core Skills */}
          {((skills.technical && skills.technical.length > 0) || (skills.tools && skills.tools.length > 0)) && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5 mb-1.5 flex items-center space-x-1.5">
                <span className="w-2 h-2 bg-indigo-600 rounded-xs inline-block"></span>
                <span>Core Competencies & Skills</span>
              </h2>
              <div className="flex flex-wrap gap-1">
                {(skills.technical || []).map((s: string, i: number) => (
                  <span key={i} className="bg-slate-100 text-slate-800 text-[10px] font-semibold px-2 py-0.5 rounded border border-slate-200">
                    {s}
                  </span>
                ))}
                {(skills.tools || []).map((s: string, i: number) => (
                  <span key={i} className="bg-indigo-50 text-indigo-700 text-[10px] font-semibold px-2 py-0.5 rounded border border-indigo-200/60">
                    {s}
                  </span>
                ))}
                {(skills.soft || []).map((s: string, i: number) => (
                  <span key={i} className="bg-emerald-50 text-emerald-800 text-[10px] font-medium px-2 py-0.5 rounded border border-emerald-200">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Professional Experience */}
          {experiences.length > 0 && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5 mb-2 flex items-center space-x-1.5">
                <span className="w-2 h-2 bg-indigo-600 rounded-xs inline-block"></span>
                <span>Professional Experience</span>
              </h2>
              <div className="space-y-2.5">
                {experiences.map((exp: any, i: number) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-bold text-slate-900 text-xs">{exp.title}</h3>
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {exp.start_date} – {exp.end_date || (exp.is_current ? 'Present' : 'Present')}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-indigo-700 flex justify-between">
                      <span>{exp.company}</span>
                      {exp.location && <span className="text-slate-400 font-normal">{exp.location}</span>}
                    </div>
                    {exp.description && <p className="text-slate-600 text-[10.5px] leading-snug">{exp.description}</p>}
                    {exp.highlights && exp.highlights.length > 0 && (
                      <ul className="list-disc list-inside space-y-0.5 text-slate-600 text-[10px] pl-0.5">
                        {exp.highlights.slice(0, 3).map((h: string, hIdx: number) => (
                          <li key={hIdx} className="leading-snug"><span className="text-slate-700">{h}</span></li>
                        ))}
                      </ul>
                    )}
                    {exp.technologies && exp.technologies.length > 0 && (
                      <div className="text-[9.5px] text-slate-500 pt-0.5">
                        <span className="font-semibold text-slate-600">Technologies:</span> {exp.technologies.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Projects */}
          {projects.length > 0 && (
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5 mb-2 flex items-center space-x-1.5">
                <span className="w-2 h-2 bg-indigo-600 rounded-xs inline-block"></span>
                <span>Key Projects & Portfolio</span>
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {projects.slice(0, 2).map((proj: any, i: number) => (
                  <div key={i} className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-0.5">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-slate-900 text-[11px]">{proj.name || proj.title}</h3>
                      {proj.role && <span className="text-[9.5px] text-indigo-600 font-medium">{proj.role}</span>}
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
                        {proj.technologies.join(' • ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Education & Certifications Row */}
          <div className="grid grid-cols-2 gap-4 pt-0.5">
            {/* Education */}
            {educations.length > 0 && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5 mb-1.5 flex items-center space-x-1.5">
                  <span className="w-2 h-2 bg-indigo-600 rounded-xs inline-block"></span>
                  <span>Education</span>
                </h2>
                <div className="space-y-1.5">
                  {educations.map((edu: any, i: number) => (
                    <div key={i} className="space-y-0.5">
                      <div className="font-bold text-slate-900 text-[11px]">{edu.degree}</div>
                      <div className="text-[10.5px] text-indigo-700 font-medium">{edu.institution}</div>
                      <div className="text-[10px] text-slate-500">{edu.start_date} – {edu.end_date || 'Present'}</div>
                      {edu.details && <div className="text-[10px] text-slate-600 italic leading-snug">{edu.details}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Certifications & Languages */}
            {(certs.length > 0 || languages.length > 0) && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5 mb-1.5 flex items-center space-x-1.5">
                  <span className="w-2 h-2 bg-indigo-600 rounded-xs inline-block"></span>
                  <span>Certifications & Languages</span>
                </h2>
                {certs.length > 0 && (
                  <div className="space-y-1 mb-2">
                    {certs.map((c: any, i: number) => (
                      <div key={i} className="text-[10.5px]">
                        <div className="font-semibold text-slate-800">{c.name}</div>
                        <div className="text-[9.5px] text-slate-500">{c.issuer} {c.date && `• ${c.date}`}</div>
                      </div>
                    ))}
                  </div>
                )}
                {languages.length > 0 && (
                  <div className="text-[10.5px]">
                    <span className="font-bold text-slate-700">Languages: </span>
                    <span className="text-slate-600">{languages.join(', ')}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle bottom footer to frame the A4 page */}
      <div className="px-7 py-2 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-[9.5px] text-slate-400">
        <span>{p.full_name || 'Candidate'} • Professional CV</span>
      </div>
    </div>
  );
};

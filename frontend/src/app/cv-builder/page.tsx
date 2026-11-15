'use client';

import React, { useState, useEffect, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { CV_TEMPLATES, CvTemplateRenderer } from '@/components/cv-templates/CvTemplateRenderer';
import {
  FileText,
  Sparkles,
  Download,
  Printer,
  Save,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Wand2,
  Edit3,
  Eye,
  RefreshCw,
  Layout,
  Briefcase,
  Layers,
  HelpCircle,
  Loader2,
  Check,
  ChevronRight,
  Info,
  FileCode
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toPng } from 'html-to-image';
import { downloadDocx } from '@/utils/docxExport';

export default function CvBuilderPage() {
  const { user } = useAuth();

  // Wizard Steps: 1 = Gather Info, 2 = Choose Template, 3 = Preview & Download
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Target role configuration
  const [targetRole, setTargetRole] = useState<string>('');
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategoryIndex, setActiveCategoryIndex] = useState<number>(0);

  // User Answers to AI questions
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [enhancingKey, setEnhancingKey] = useState<string | null>(null);

  // Selected Template
  const [selectedTemplate, setSelectedTemplate] = useState<string>('modern_executive');

  // Generated CV Data
  const [buildingCv, setBuildingCv] = useState<boolean>(false);
  const [cvData, setCvData] = useState<any>(null);

  // Export Format (PDF or DOCX) & Export States
  const [downloadFormat, setDownloadFormat] = useState<'pdf' | 'docx'>('pdf');
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [downloadingDocx, setDownloadingDocx] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Set default target role from user profile on mount
  useEffect(() => {
    if (user?.profile?.target_roles && user.profile.target_roles.length > 0) {
      setTargetRole(user.profile.target_roles[0]);
    } else if (user?.profile?.professional_headline) {
      setTargetRole(user.profile.professional_headline);
    } else {
      setTargetRole('Full Stack Software Engineer');
    }
  }, [user]);

  // Fetch AI Questions on load or when target role is confirmed
  const fetchAiQuestions = async (roleOverride?: string) => {
    setLoadingQuestions(true);
    setStatusMessage(null);
    try {
      const res = await api.post('/cv-builder/questions', {
        target_role: roleOverride || targetRole || 'Software Professional',
      });

      setCategories(res.data.categories || []);
      
      // Auto-prefill if answers are currently empty
      if (Object.keys(answers).length === 0 && res.data.prefilled) {
        setAnswers(res.data.prefilled);
      }
    } catch (err: any) {
      console.error('Failed to load CV questions', err);
      setStatusMessage({ type: 'error', text: 'Failed to generate questions. You can fill the fields manually.' });
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    if (targetRole) {
      fetchAiQuestions();
    }
  }, [targetRole]);

  // Handle Input Changes
  const handleAnswerChange = (key: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  // Quick fill from user profile
  const handleQuickFillFromProfile = () => {
    if (!user) return;
    const prefilled: Record<string, string> = {
      full_name: user.profile?.full_name || user.name || '',
      headline: user.profile?.professional_headline || targetRole,
      email: user.email || '',
      phone: user.profile?.phone || '',
      location: user.profile?.location || '',
      website: '',
      summary: user.profile?.professional_summary || '',
      technical_skills: (user.skills || []).map((s) => s.name).join(', '),
      soft_skills: 'Problem Solving, Agile Collaboration, System Design, Communication',
      experience_details: (user.experiences || [])
        .map(
          (e) =>
            `Company: ${e.company}\nTitle: ${e.title}\nDates: ${e.start_date || ''} - ${e.end_date || 'Present'}\nDetails: ${e.description || ''}`
        )
        .join('\n\n'),
      education_details: (user.educations || [])
        .map(
          (ed) =>
            `Institution: ${ed.institution}\nDegree: ${ed.degree} (${ed.field_of_study || ''})\nDates: ${ed.start_date || ''} - ${ed.end_date || ''}\nDetails: ${ed.description || ''}`
        )
        .join('\n\n'),
      project_details: (user.projects || [])
        .map(
          (p) =>
            `Project: ${p.title}\nRole: ${p.role || 'Developer'}\nTech Stack: ${(p.technologies || []).join(', ')}\nDetails: ${p.description || ''}`
        )
        .join('\n\n'),
      certifications_list: (user.certifications || []).map((c) => `${c.name} (${c.issuing_organization || ''})`).join(', '),
      languages_list: (user.profile?.languages || ['English']).join(', '),
    };

    setAnswers(prefilled);
    setStatusMessage({ type: 'success', text: 'Loaded information from your candidate profile!' });
  };

  // 1-Click AI Polish (STAR Format)
  const handleAiPolishSection = async (key: string, sectionType: string) => {
    const rawVal = answers[key];
    if (!rawVal || rawVal.trim().length < 5) {
      setStatusMessage({ type: 'error', text: 'Please enter some draft notes or bullet points before asking AI to enhance.' });
      return;
    }

    setEnhancingKey(key);
    try {
      const res = await api.post('/cv-builder/enhance-section', {
        section_type: sectionType,
        raw_input: rawVal,
        target_role: targetRole,
      });

      if (res.data.enhanced_text) {
        setAnswers((prev) => ({ ...prev, [key]: res.data.enhanced_text }));
        setStatusMessage({
          type: 'success',
          text: `Enhanced with STAR impact action verbs! Improvements: ${(res.data.key_improvements || []).join(', ')}`,
        });
      }
    } catch (err: any) {
      console.error('Enhance error:', err);
      setStatusMessage({ type: 'error', text: 'AI enhancement failed. Please try again.' });
    } finally {
      setEnhancingKey(null);
    }
  };

  // Build the CV immediately using User Answers & Selected Template
  const handleBuildCv = async () => {
    setBuildingCv(true);
    setStatusMessage(null);
    try {
      const res = await api.post('/cv-builder/build', {
        answers,
        target_role: targetRole,
        template_id: selectedTemplate,
      });

      setCvData(res.data.cv_data);
      setCurrentStep(3); // Jump to preview & download!
    } catch (err: any) {
      console.error('Build CV error:', err);
      setStatusMessage({ type: 'error', text: 'Failed to synthesize CV: ' + (err.response?.data?.message || err.message) });
    } finally {
      setBuildingCv(false);
    }
  };

  // 1-Page A4 PDF Download with exact alignment and proportional scaling
  const handleDownloadPdf = async () => {
    const element = document.getElementById('cv-print-root');
    if (!element) {
      setStatusMessage({ type: 'error', text: 'CV preview element not found. Please re-select a template.' });
      return;
    }

    setDownloadingPdf(true);
    setStatusMessage(null);

    try {
      // 1. Fixed standard A4 dimensions (794px width) to prevent responsive clipping
      const targetWidth = 794;
      const targetHeight = element.offsetHeight || 1123;

      let dataUrl = '';
      try {
        dataUrl = await toPng(element, {
          quality: 1,
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          width: targetWidth,
          height: targetHeight,
          style: {
            width: `${targetWidth}px`,
            maxWidth: `${targetWidth}px`,
            minWidth: `${targetWidth}px`,
            margin: '0',
            transform: 'none',
          },
          cacheBust: true,
        });
      } catch (toImgErr) {
        console.warn('html-to-image attempt failed, falling back to html2canvas...', toImgErr);
        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          width: targetWidth,
          height: targetHeight,
        });
        dataUrl = canvas.toDataURL('image/png');
      }

      if (!dataUrl) {
        throw new Error('Unable to serialize CV preview.');
      }

      // 2. Build standard A4 PDF (210mm x 297mm)
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfPageWidth = 210;
      const pdfPageHeight = 297;
      const imgProps = pdf.getImageProperties(dataUrl);

      // 3. Strict 1-Page Alignment without top/bottom blank gaps:
      // A standard CV must start at the very top (yOffset = 0) and fill the page width (210mm)
      const renderWidth = pdfPageWidth;
      const renderHeight = (imgProps.height * pdfPageWidth) / imgProps.width;

      let finalWidth = renderWidth;
      let finalHeight = renderHeight;
      let xOffset = 0;
      let yOffset = 0;

      if (finalHeight > pdfPageHeight) {
        // If content slightly exceeds 297mm, proportionally scale to fit exactly 1 page
        const scaleFactor = pdfPageHeight / finalHeight;
        finalHeight = pdfPageHeight;
        finalWidth = renderWidth * scaleFactor;
        xOffset = (pdfPageWidth - finalWidth) / 2;
        yOffset = 0;
      } else {
        // Fill full page height and width edge-to-edge with 0 gap above or below
        finalHeight = pdfPageHeight;
        finalWidth = pdfPageWidth;
        xOffset = 0;
        yOffset = 0;
      }

      // Add single page image with exact alignment
      pdf.addImage(dataUrl, 'PNG', xOffset, yOffset, finalWidth, finalHeight, undefined, 'FAST');

      const candidateName = (cvData?.personal_info?.full_name || 'Candidate').replace(/\s+/g, '_');
      pdf.save(`${candidateName}_CV.pdf`);

      setStatusMessage({ type: 'success', text: `Downloaded 1-page "${candidateName}_CV.pdf" successfully with proper alignment!` });
    } catch (err: any) {
      console.error('PDF generation error:', err);
      setStatusMessage({
        type: 'error',
        text: 'PDF export error: ' + (err.message || 'Rendering failed') + '. You can also use the "Print / Vector PDF" button.',
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Editable Word Document (.docx) Export
  const handleDownloadDocx = async () => {
    if (!cvData) {
      setStatusMessage({ type: 'error', text: 'CV data not found. Please build your CV first.' });
      return;
    }

    setDownloadingDocx(true);
    setStatusMessage(null);

    try {
      await downloadDocx(cvData);
      const candidateName = (cvData?.personal_info?.full_name || 'Candidate').replace(/\s+/g, '_');
      setStatusMessage({
        type: 'success',
        text: `Downloaded editable Word document "${candidateName}_CV.docx" successfully!`,
      });
    } catch (err: any) {
      console.error('Word export error:', err);
      setStatusMessage({
        type: 'error',
        text: 'DOCX export error: ' + (err.message || 'Generation failed'),
      });
    } finally {
      setDownloadingDocx(false);
    }
  };

  // Native Browser Print Dialog
  const handlePrint = () => {
    window.print();
  };

  // Save CV to Database
  const handleSaveCv = async () => {
    if (!cvData) return;
    try {
      await api.post('/cv-builder/save', {
        title: `${cvData.personal_info?.full_name || 'My'} CV (${targetRole})`,
        template_id: selectedTemplate,
        cv_data: cvData,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      setStatusMessage({ type: 'success', text: 'CV saved to your dashboard portfolio!' });
    } catch (err: any) {
      console.error('Save CV error:', err);
      setStatusMessage({ type: 'error', text: 'Failed to save CV.' });
    }
  };

  return (
    <DashboardLayout>
      <div className="w-full space-y-6 max-w-6xl mx-auto pb-16 print:p-0 print:m-0 print:max-w-none min-w-0">
        {/* Top Header & Breadcrumb (Hidden during print) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
          <div className="min-w-0">
            <div className="flex items-center space-x-2 text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span>AI CV Studio & Generator</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-100 tracking-tight">AI-Powered CV Builder</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Answer tailored AI questions, choose from 5 attractive templates, and build a publication-ready PDF in seconds.
            </p>
          </div>

          {/* Step Progress Indicators */}
          <div className="flex items-center space-x-1 sm:space-x-2 bg-slate-900 border border-slate-800 p-1.5 rounded-2xl overflow-x-auto max-w-full scrollbar-thin shrink-0">
            <button
              onClick={() => setCurrentStep(1)}
              className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                currentStep === 1
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" />
              <span>1. Information</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <button
              onClick={() => setCurrentStep(2)}
              className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                currentStep === 2
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layout className="w-3.5 h-3.5 shrink-0" />
              <span>2. Templates</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <button
              onClick={() => {
                if (cvData) setCurrentStep(3);
                else handleBuildCv();
              }}
              className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                currentStep === 3
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>3. Preview & PDF</span>
            </button>
          </div>
        </div>

        {/* Global Alert Notification */}
        {statusMessage && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-center justify-between border print:hidden ${
              statusMessage.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Info className="w-4 h-4 shrink-0" />
              <span>{statusMessage.text}</span>
            </div>
            <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-200 cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {/* =========================================================================
            STEP 1: INFORMATION GATHERING & AI QUESTIONNAIRE
           ========================================================================= */}
        {currentStep === 1 && (
          <div className="space-y-6 min-w-0">
            {/* Top Toolbar: Target Role & Quick Actions */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex-1 w-full xl:max-w-md">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Target Role / Specialty
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Full Stack Developer"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-hidden min-w-0"
                  />
                  <button
                    onClick={() => fetchAiQuestions(targetRole)}
                    disabled={loadingQuestions}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-2 rounded-xl border border-slate-700 transition-colors flex items-center space-x-1 shrink-0 cursor-pointer"
                  >
                    {loadingQuestions ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handleQuickFillFromProfile}
                  className="flex-1 sm:flex-none justify-center bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-300 border border-indigo-500/30 text-xs font-medium px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Quick-Fill from Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="flex-1 sm:flex-none justify-center bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center space-x-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Select Template</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Main Questionnaire Box */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden w-full min-w-0">
              {/* Category Navigation Pills */}
              <div className="flex overflow-x-auto border-b border-slate-800 bg-slate-950/60 p-2 gap-1.5 scrollbar-thin">
                {categories.map((cat, idx) => (
                  <button
                    key={cat.id || idx}
                    onClick={() => setActiveCategoryIndex(idx)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      activeCategoryIndex === idx
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <span>{cat.title}</span>
                  </button>
                ))}
              </div>

              {/* Active Category Questions Form */}
              <div className="p-6">
                {loadingQuestions ? (
                  <div className="py-12 text-center space-y-3">
                    <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
                    <p className="text-xs text-slate-400">Gemini AI is generating tailored questions for "{targetRole}"...</p>
                  </div>
                ) : categories.length > 0 && categories[activeCategoryIndex] ? (
                  <div className="space-y-6">
                    <div className="border-b border-slate-800/80 pb-3">
                      <h2 className="text-base font-bold text-slate-100 flex items-center space-x-2">
                        <span>{categories[activeCategoryIndex].title}</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">{categories[activeCategoryIndex].description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {categories[activeCategoryIndex].questions?.map((q: any) => {
                        const isTextarea = q.type === 'textarea';
                        const currentVal = answers[q.key] || '';
                        const isEnhancing = enhancingKey === q.key;

                        return (
                          <div
                            key={q.key}
                            className={`space-y-1.5 ${isTextarea ? 'md:col-span-2' : ''}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="text-xs font-semibold text-slate-200 flex items-center space-x-1.5">
                                <span>{q.label}</span>
                                {q.required && <span className="text-rose-400 text-[10px]">*</span>}
                              </label>

                              {/* AI Enhance button for textareas */}
                              {isTextarea && (
                                <button
                                  type="button"
                                  onClick={() => handleAiPolishSection(q.key, categories[activeCategoryIndex].id)}
                                  disabled={isEnhancing}
                                  className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 px-2.5 py-1 rounded-lg transition-all flex items-center space-x-1 cursor-pointer shrink-0"
                                >
                                  {isEnhancing ? (
                                    <>
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      <span>Polishing with AI...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Wand2 className="w-3 h-3 text-amber-300" />
                                      <span>AI Polish (STAR Action Format)</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>

                            {isTextarea ? (
                              <textarea
                                rows={4}
                                value={currentVal}
                                onChange={(e) => handleAnswerChange(q.key, e.target.value)}
                                placeholder={q.placeholder}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-hidden leading-relaxed font-sans min-w-0"
                              />
                            ) : (
                              <input
                                type={q.type || 'text'}
                                value={currentVal}
                                onChange={(e) => handleAnswerChange(q.key, e.target.value)}
                                placeholder={q.placeholder}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-hidden min-w-0"
                              />
                            )}

                            {q.tip && <p className="text-[11px] text-slate-500">{q.tip}</p>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Navigation Buttons within Wizard */}
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-slate-800">
                      <button
                        type="button"
                        disabled={activeCategoryIndex === 0}
                        onClick={() => setActiveCategoryIndex((prev) => Math.max(0, prev - 1))}
                        className="w-full sm:w-auto text-center px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 transition-colors cursor-pointer"
                      >
                        ← Previous Section
                      </button>

                      {activeCategoryIndex < categories.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setActiveCategoryIndex((prev) => Math.min(categories.length - 1, prev + 1))}
                          className="w-full sm:w-auto text-center bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
                        >
                          Next: {categories[activeCategoryIndex + 1]?.title} →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="w-full sm:w-auto text-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/30 flex items-center space-x-2 cursor-pointer"
                        >
                          <span>Proceed to Template Selection</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-slate-400 text-xs">No questions loaded yet.</p>
                    <button
                      onClick={() => fetchAiQuestions()}
                      className="bg-indigo-600 text-white text-xs px-4 py-2 rounded-xl font-medium cursor-pointer"
                    >
                      Generate Questions
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 2: CHOOSE FROM 5 ATTRACTIVE TEMPLATES
           ========================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h2 className="text-xl font-extrabold text-slate-100">Choose Your Favorite CV Template</h2>
              <p className="text-xs text-slate-400">
                Select one of 5 professionally crafted, ATS-optimized templates. You can switch templates anytime with 1 click.
              </p>
            </div>

            {/* Template Selection Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {CV_TEMPLATES.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;

                return (
                  <div
                    key={tpl.id}
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`relative rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-indigo-950/40 border-indigo-500 shadow-xl shadow-indigo-500/20 ring-2 ring-indigo-500/50'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Badge */}
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                        {tpl.badge}
                      </span>
                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Miniature Template Visual Preview Mockup */}
                    <div className="w-full h-36 bg-white rounded-lg p-2.5 shadow-inner mb-3 overflow-hidden text-[6px] text-slate-800 space-y-1.5 opacity-90">
                      {tpl.id === 'modern_executive' && (
                        <div>
                          <div className="h-6 bg-slate-900 rounded-xs mb-1.5 p-1 flex justify-between items-center text-white font-bold">
                            <span>NAME</span>
                            <span className="text-indigo-400">ROLE</span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-1.5 w-1/3 bg-indigo-600 rounded-xs"></div>
                            <div className="h-1 w-full bg-slate-200 rounded-xs"></div>
                            <div className="h-1 w-5/6 bg-slate-200 rounded-xs"></div>
                            <div className="h-1.5 w-1/4 bg-indigo-600 rounded-xs mt-2"></div>
                            <div className="h-1 w-4/5 bg-slate-200 rounded-xs"></div>
                          </div>
                        </div>
                      )}

                      {tpl.id === 'tech_minimalist' && (
                        <div className="font-mono">
                          <div className="border-b border-slate-300 pb-1 mb-1 font-bold text-slate-900">
                            &gt; CANDIDATE_NAME
                          </div>
                          <div className="text-[5px] text-emerald-700 mb-1">// STACK: REACT, NODE</div>
                          <div className="space-y-1">
                            <div className="h-1 w-full bg-slate-200 rounded-xs"></div>
                            <div className="h-1 w-3/4 bg-slate-200 rounded-xs"></div>
                            <div className="h-1.5 w-1/3 bg-slate-800 rounded-xs mt-1.5"></div>
                            <div className="h-1 w-5/6 bg-slate-200 rounded-xs"></div>
                          </div>
                        </div>
                      )}

                      {tpl.id === 'creative_gradient' && (
                        <div>
                          <div className="h-7 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 rounded-xs mb-1.5 p-1 text-white font-bold">
                            <span>CREATIVE</span>
                          </div>
                          <div className="space-y-1">
                            <div className="flex gap-1">
                              <span className="h-2 w-8 bg-indigo-100 rounded-full"></span>
                              <span className="h-2 w-8 bg-violet-100 rounded-full"></span>
                            </div>
                            <div className="h-1 w-full bg-slate-200 rounded-xs"></div>
                            <div className="h-1 w-4/5 bg-slate-200 rounded-xs"></div>
                          </div>
                        </div>
                      )}

                      {tpl.id === 'classic_corporate' && (
                        <div className="text-center font-serif">
                          <div className="border-b border-slate-900 pb-1 mb-1 font-bold">
                            TRADITIONAL EXECUTIVE
                          </div>
                          <div className="h-1 w-full bg-slate-200 rounded-xs mb-1"></div>
                          <div className="h-1 w-3/4 mx-auto bg-slate-200 rounded-xs mb-2"></div>
                          <div className="border-b border-slate-300 pb-0.5 mb-1 text-left font-bold text-[5px]">
                            EXPERIENCE
                          </div>
                          <div className="h-1 w-full bg-slate-200 rounded-xs"></div>
                        </div>
                      )}

                      {tpl.id === 'compact_two_column' && (
                        <div className="flex h-full gap-1">
                          <div className="w-1/3 bg-slate-900 rounded-xs p-1 text-white space-y-1">
                            <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                            <div className="h-0.5 w-full bg-slate-700"></div>
                            <div className="h-0.5 w-4/5 bg-slate-700"></div>
                          </div>
                          <div className="w-2/3 p-1 space-y-1">
                            <div className="h-1.5 w-1/2 bg-indigo-600 rounded-xs"></div>
                            <div className="h-1 w-full bg-slate-200 rounded-xs"></div>
                            <div className="h-1 w-3/4 bg-slate-200 rounded-xs"></div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-sm text-slate-100">{tpl.name}</h3>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">{tpl.description}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800">
                      <button
                        type="button"
                        className={`w-full py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Use Template'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="w-full sm:w-auto justify-center px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 flex items-center space-x-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1 shrink-0" />
                <span>Back to Information Form</span>
              </button>

              <button
                type="button"
                onClick={handleBuildCv}
                disabled={buildingCv}
                className="w-full sm:w-auto justify-center bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-6 py-3 rounded-xl transition-all shadow-lg shadow-indigo-600/30 flex items-center space-x-2 cursor-pointer"
              >
                {buildingCv ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>AI Synthesizing Your CV...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Build CV Immediately</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 3: LIVE PREVIEW & PDF DOWNLOAD
           ========================================================================= */}
        {currentStep === 3 && cvData && (
          <div className="space-y-6 min-w-0">
            {/* Top Action Toolbar */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
              {/* Quick Template Switcher */}
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-xs font-semibold text-slate-400 shrink-0">Template:</span>
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-100 text-xs rounded-xl px-3 py-1.5 font-medium focus:outline-hidden cursor-pointer min-w-0"
                >
                  {CV_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} ({tpl.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Action Buttons: Edit, Save, Print, Download PDF */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Edit Details</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveCv}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  {saveSuccess ? <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <Save className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                  <span>{saveSuccess ? 'Saved!' : 'Save CV'}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Print / Vector PDF</span>
                </button>

                {/* Format Chooser (PDF or DOCX) */}
                <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setDownloadFormat('pdf')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer ${
                      downloadFormat === 'pdf'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDownloadFormat('docx')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer ${
                      downloadFormat === 'docx'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <FileCode className="w-3.5 h-3.5 shrink-0" />
                    <span>DOCX</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={downloadFormat === 'pdf' ? handleDownloadPdf : handleDownloadDocx}
                  disabled={downloadingPdf || downloadingDocx}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-5 py-2 rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center space-x-2 cursor-pointer"
                >
                  {downloadingPdf || downloadingDocx ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Generating {downloadFormat.toUpperCase()}...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Download {downloadFormat === 'pdf' ? 'PDF' : 'DOCX'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Rendered CV Document Canvas */}
            <div className="p-2 sm:p-4 md:p-6 bg-slate-950/80 border border-slate-800/80 rounded-2xl flex justify-start lg:justify-center overflow-x-auto scrollbar-thin print:p-0 print:border-none print:bg-transparent max-w-full">
              <div className="shadow-2xl ring-1 ring-slate-800/80 my-1 mx-auto rounded-xs overflow-hidden w-fit shrink-0">
                <CvTemplateRenderer
                  templateId={selectedTemplate}
                  data={cvData}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

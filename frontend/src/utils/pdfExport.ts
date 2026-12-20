import jsPDF from 'jspdf';

type Rgb = [number, number, number];

interface TemplateTheme {
  headerBg: Rgb | null;
  headerText: Rgb;
  accent: Rgb;
  accentLight: Rgb;
  font: 'helvetica' | 'times' | 'courier';
  centeredHeader?: boolean;
  twoColumn?: boolean;
}

const THEMES: Record<string, TemplateTheme> = {
  modern_executive: {
    headerBg: [15, 23, 42], // slate-900
    headerText: [255, 255, 255],
    accent: [79, 70, 229], // indigo-600
    accentLight: [238, 242, 255],
    font: 'helvetica',
  },
  classic_corporate: {
    headerBg: null,
    headerText: [15, 23, 42],
    accent: [30, 41, 59],
    accentLight: [241, 245, 249],
    font: 'times',
    centeredHeader: true,
  },
  compact_two_column: {
    headerBg: [15, 23, 42],
    headerText: [255, 255, 255],
    accent: [79, 70, 229],
    accentLight: [238, 242, 255],
    font: 'helvetica',
    twoColumn: true,
  },
  creative_gradient: {
    headerBg: [79, 70, 229], // indigo-600
    headerText: [255, 255, 255],
    accent: [124, 58, 237], // violet-600
    accentLight: [238, 242, 255],
    font: 'helvetica',
  },
  tech_minimalist: {
    headerBg: null,
    headerText: [15, 23, 42],
    accent: [4, 120, 87], // emerald-700
    accentLight: [236, 253, 245],
    font: 'courier',
  },
};

function sanitizeText(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\u2022/g, '-')
    .trim();
}

function drawFooter(pdf: jsPDF, font: string, fullName: string) {
  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.3);
  pdf.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

  pdf.setFont(font, 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(148, 163, 184);
  pdf.text(`${fullName} • Professional CV`, marginX, pageHeight - 8);
}

function exportTwoColumnPdf(pdf: jsPDF, cvData: any, theme: TemplateTheme): string {
  const pageWidth = 210;
  const pageHeight = 297;
  const sidebarW = 68;
  const rightX = sidebarW + 8;
  const rightW = pageWidth - rightX - 12;

  const p = cvData?.personal_info || {};
  const skills = cvData?.skills || {};
  const experiences = Array.isArray(cvData?.experiences) ? cvData.experiences : [];
  const educations = Array.isArray(cvData?.educations) ? cvData.educations : [];
  const projects = Array.isArray(cvData?.projects) ? cvData.projects : [];
  const certs = Array.isArray(cvData?.certifications) ? cvData.certifications : [];
  const languages = Array.isArray(cvData?.languages) ? cvData.languages : [];

  const fullName = sanitizeText(p.full_name) || 'Candidate Name';
  const headline = sanitizeText(p.headline);

  // Dark left sidebar background
  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, sidebarW, pageHeight, 'F');

  let sy = 16;
  const sMargin = 8;
  const sWidth = sidebarW - sMargin * 2;

  // Initials badge
  const initials = fullName
    .split(/\s+/)
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  pdf.setFillColor(...theme.accent);
  pdf.roundedRect(sMargin, sy, 12, 12, 2, 2, 'F');
  pdf.setFont(theme.font, 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(255, 255, 255);
  pdf.text(initials || 'CV', sMargin + 6, sy + 7.8, { align: 'center' });
  sy += 17;

  // Name & headline in sidebar
  pdf.setFont(theme.font, 'bold');
  pdf.setFontSize(12);
  pdf.setTextColor(255, 255, 255);
  const nameLines = pdf.splitTextToSize(fullName.toUpperCase(), sWidth) as string[];
  for (const l of nameLines) {
    pdf.text(l, sMargin, sy);
    sy += 5.2;
  }
  if (headline) {
    pdf.setFont(theme.font, 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(129, 140, 248);
    const hLines = pdf.splitTextToSize(headline, sWidth) as string[];
    for (const l of hLines) {
      pdf.text(l, sMargin, sy);
      sy += 4.2;
    }
  }
  sy += 4;

  const drawSidebarHeading = (title: string) => {
    pdf.setDrawColor(51, 65, 85);
    pdf.setLineWidth(0.3);
    pdf.line(sMargin, sy, sidebarW - sMargin, sy);
    sy += 4.5;
    pdf.setFont(theme.font, 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text(title.toUpperCase(), sMargin, sy);
    sy += 4.5;
  };

  // Contact in sidebar
  const contactLines = [
    sanitizeText(p.email),
    sanitizeText(p.phone),
    sanitizeText(p.location),
    sanitizeText(p.website).replace(/^https?:\/\//, ''),
  ].filter(Boolean);
  if (contactLines.length > 0) {
    drawSidebarHeading('Contact');
    pdf.setFont(theme.font, 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(203, 213, 225);
    for (const c of contactLines) {
      const wrapped = pdf.splitTextToSize(c, sWidth) as string[];
      for (const l of wrapped) {
        pdf.text(l, sMargin, sy);
        sy += 4;
      }
    }
    sy += 3;
  }

  // Skills in sidebar
  const allSkills = [
    ...(Array.isArray(skills.technical) ? skills.technical : []),
    ...(Array.isArray(skills.tools) ? skills.tools : []),
    ...(Array.isArray(skills.soft) ? skills.soft : []),
  ].filter(Boolean);
  if (allSkills.length > 0) {
    drawSidebarHeading('Skills');
    pdf.setFont(theme.font, 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(226, 232, 240);
    const wrapped = pdf.splitTextToSize(allSkills.join(' • '), sWidth) as string[];
    for (const l of wrapped) {
      pdf.text(l, sMargin, sy);
      sy += 4.1;
    }
    sy += 3;
  }

  // Education in sidebar
  if (educations.length > 0) {
    drawSidebarHeading('Education');
    for (const ed of educations) {
      pdf.setFont(theme.font, 'bold');
      pdf.setFontSize(8.2);
      pdf.setTextColor(255, 255, 255);
      const dLines = pdf.splitTextToSize(sanitizeText(ed.degree || 'Degree'), sWidth) as string[];
      for (const l of dLines) {
        pdf.text(l, sMargin, sy);
        sy += 3.9;
      }
      if (ed.institution) {
        pdf.setFont(theme.font, 'normal');
        pdf.setFontSize(7.8);
        pdf.setTextColor(129, 140, 248);
        const iLines = pdf.splitTextToSize(sanitizeText(ed.institution), sWidth) as string[];
        for (const l of iLines) {
          pdf.text(l, sMargin, sy);
          sy += 3.8;
        }
      }
      const dateStr = [sanitizeText(ed.start_date), sanitizeText(ed.end_date)].filter(Boolean).join(' - ');
      if (dateStr) {
        pdf.setFontSize(7.5);
        pdf.setTextColor(148, 163, 184);
        pdf.text(dateStr, sMargin, sy);
        sy += 4;
      }
      sy += 2;
    }
  }

  // Languages in sidebar
  if (languages.length > 0) {
    drawSidebarHeading('Languages');
    pdf.setFont(theme.font, 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(226, 232, 240);
    const wrapped = pdf.splitTextToSize(languages.join(', '), sWidth) as string[];
    for (const l of wrapped) {
      pdf.text(l, sMargin, sy);
      sy += 4;
    }
  }

  // Right Main Column
  let ry = 16;
  const ensureRightSpace = (needed: number) => {
    if (ry + needed > pageHeight - 16) {
      pdf.addPage();
      pdf.setFillColor(15, 23, 42);
      pdf.rect(0, 0, sidebarW, pageHeight, 'F');
      ry = 16;
    }
  };

  const drawRightHeading = (title: string) => {
    ensureRightSpace(12);
    pdf.setFont(theme.font, 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(...theme.accent);
    pdf.text(title.toUpperCase(), rightX, ry);
    ry += 1.8;
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.35);
    pdf.line(rightX, ry, pageWidth - 12, ry);
    ry += 5;
  };

  const drawRightText = (text: string, size = 9, color: Rgb = [51, 65, 85], style: 'normal' | 'bold' | 'italic' = 'normal', indent = 0) => {
    const clean = sanitizeText(text);
    if (!clean) return;
    pdf.setFont(theme.font, style);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(clean, rightW - indent) as string[];
    for (const l of lines) {
      ensureRightSpace(4.6);
      pdf.text(l, rightX + indent, ry);
      ry += 4.3;
    }
  };

  if (cvData?.summary) {
    drawRightHeading('Executive Profile');
    drawRightText(cvData.summary, 9, [51, 65, 85]);
    ry += 4;
  }

  if (experiences.length > 0) {
    drawRightHeading('Work Experience');
    for (const exp of experiences) {
      ensureRightSpace(14);
      pdf.setFont(theme.font, 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(sanitizeText(exp.title || 'Role'), rightX, ry);
      const dateStr = [sanitizeText(exp.start_date), exp.is_current ? 'Present' : sanitizeText(exp.end_date)].filter(Boolean).join(' - ');
      if (dateStr) {
        pdf.setFont(theme.font, 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139);
        pdf.text(dateStr, pageWidth - 12, ry, { align: 'right' });
      }
      ry += 4.2;
      if (exp.company) {
        pdf.setFont(theme.font, 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor(...theme.accent);
        pdf.text(sanitizeText(exp.company), rightX, ry);
        ry += 4.2;
      }
      if (exp.description) drawRightText(exp.description, 8.7);
      if (Array.isArray(exp.highlights)) {
        for (const h of exp.highlights) {
          if (sanitizeText(h)) drawRightText(`- ${sanitizeText(h)}`, 8.5, [51, 65, 85], 'normal', 2.5);
        }
      }
      ry += 3;
    }
  }

  if (projects.length > 0) {
    drawRightHeading('Key Projects');
    for (const proj of projects) {
      ensureRightSpace(14);
      pdf.setFont(theme.font, 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(sanitizeText(proj.name || proj.title || 'Project'), rightX, ry);
      if (proj.role) {
        pdf.setFont(theme.font, 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(...theme.accent);
        pdf.text(sanitizeText(proj.role), pageWidth - 12, ry, { align: 'right' });
      }
      ry += 4.2;
      if (proj.description) drawRightText(proj.description, 8.7);
      if (Array.isArray(proj.highlights)) {
        for (const h of proj.highlights) {
          if (sanitizeText(h)) drawRightText(`- ${sanitizeText(h)}`, 8.5, [51, 65, 85], 'normal', 2.5);
        }
      }
      if (Array.isArray(proj.technologies) && proj.technologies.length > 0) {
        drawRightText(proj.technologies.join(' • '), 8, [100, 116, 139], 'italic');
      }
      ry += 3;
    }
  }

  if (certs.length > 0) {
    drawRightHeading('Certifications');
    for (const c of certs) {
      const name = sanitizeText(c.name);
      const meta = [sanitizeText(c.issuer), sanitizeText(c.date)].filter(Boolean).join(' • ');
      if (name) {
        drawRightText(meta ? `${name} (${meta})` : name, 8.7, [30, 41, 59]);
      }
    }
  }

  const fileName = `${fullName.replace(/\s+/g, '_')}_CV.pdf`;
  pdf.save(fileName);
  return fileName;
}

export function exportCvToVectorPdf(cvData: any, templateId = 'modern_executive'): string {
  const theme = THEMES[templateId] || THEMES.modern_executive;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  if (theme.twoColumn) {
    return exportTwoColumnPdf(pdf, cvData, theme);
  }

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const bottomLimit = pageHeight - 18;
  const contentWidth = pageWidth - marginX * 2;

  const p = cvData?.personal_info || {};
  const skills = cvData?.skills || {};
  const experiences = Array.isArray(cvData?.experiences) ? cvData.experiences : [];
  const educations = Array.isArray(cvData?.educations) ? cvData.educations : [];
  const projects = Array.isArray(cvData?.projects) ? cvData.projects : [];
  const certs = Array.isArray(cvData?.certifications) ? cvData.certifications : [];
  const languages = Array.isArray(cvData?.languages) ? cvData.languages : [];

  const fullName = sanitizeText(p.full_name) || 'Candidate Name';
  const headline = sanitizeText(p.headline);
  const contactParts = [
    sanitizeText(p.email),
    sanitizeText(p.phone),
    sanitizeText(p.location),
    sanitizeText(p.website).replace(/^https?:\/\//, ''),
  ].filter(Boolean);

  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      drawFooter(pdf, theme.font, fullName);
      pdf.addPage();
      y = 16;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(12);
    // Small square accent indicator (like ModernExecutive)
    pdf.setFillColor(...theme.accent);
    pdf.rect(marginX, y - 2.3, 1.8, 1.8, 'F');

    pdf.setFont(theme.font, 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(15, 23, 42);
    pdf.text(title.toUpperCase(), marginX + 3.5, y);
    y += 1.8;
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.35);
    pdf.line(marginX, y, pageWidth - marginX, y);
    y += 4.5;
  };

  const drawWrappedText = (
    text: string,
    x: number,
    maxWidth: number,
    fontSize = 9,
    color: Rgb = [51, 65, 85],
    style: 'normal' | 'bold' | 'italic' = 'normal',
    lineHeight = 4.3
  ) => {
    const clean = sanitizeText(text);
    if (!clean) return;
    pdf.setFont(theme.font, style);
    pdf.setFontSize(fontSize);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(clean, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 2);
      pdf.text(line, x, y);
      y += lineHeight;
    }
  };

  // 1. Header
  if (theme.headerBg) {
    const headerHeight = 31;
    pdf.setFillColor(...theme.headerBg);
    pdf.rect(0, 0, pageWidth, headerHeight, 'F');
    pdf.setFillColor(...theme.accent);
    pdf.rect(0, headerHeight, pageWidth, 1.3, 'F');

    pdf.setFont(theme.font, 'bold');
    pdf.setFontSize(17.5);
    pdf.setTextColor(...theme.headerText);
    pdf.text(fullName.toUpperCase(), marginX, 13.5);

    if (headline) {
      pdf.setFont(theme.font, 'normal');
      pdf.setFontSize(9.2);
      pdf.setTextColor(165, 180, 252);
      const headLines = pdf.splitTextToSize(headline, contentWidth - 58) as string[];
      pdf.text(headLines[0] || '', marginX, 19.8);
    }

    if (contactParts.length > 0) {
      pdf.setFont(theme.font, 'normal');
      pdf.setFontSize(8.2);
      pdf.setTextColor(226, 232, 240);
      let cy = 10.5;
      for (const part of contactParts.slice(0, 4)) {
        pdf.text(part, pageWidth - marginX, cy, { align: 'right' });
        cy += 4.6;
      }
    }

    y = headerHeight + 8;
  } else if (theme.centeredHeader) {
    pdf.setFont(theme.font, 'bold');
    pdf.setFontSize(18);
    pdf.setTextColor(...theme.headerText);
    pdf.text(fullName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
    y += 5.5;

    if (headline) {
      pdf.setFont(theme.font, 'italic');
      pdf.setFontSize(10);
      pdf.setTextColor(71, 85, 105);
      pdf.text(headline, pageWidth / 2, y, { align: 'center' });
      y += 4.8;
    }

    if (contactParts.length > 0) {
      pdf.setFont(theme.font, 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(71, 85, 105);
      pdf.text(contactParts.join('  •  '), pageWidth / 2, y, { align: 'center' });
      y += 4;
    }

    pdf.setDrawColor(...theme.headerText);
    pdf.setLineWidth(0.6);
    pdf.line(marginX, y, pageWidth - marginX, y);
    y += 7;
  } else {
    pdf.setFont(theme.font, 'bold');
    pdf.setFontSize(17.5);
    pdf.setTextColor(...theme.headerText);
    pdf.text(fullName, marginX, y);
    y += 5.2;

    if (headline) {
      pdf.setFont(theme.font, 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(...theme.accent);
      pdf.text(headline, marginX, y);
      y += 4.8;
    }

    if (contactParts.length > 0) {
      pdf.setFont(theme.font, 'normal');
      pdf.setFontSize(8.2);
      pdf.setTextColor(71, 85, 105);
      pdf.text(contactParts.join('  •  '), marginX, y);
      y += 4;
    }

    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.4);
    pdf.line(marginX, y, pageWidth - marginX, y);
    y += 7;
  }

  // 2. Executive Summary
  if (cvData?.summary) {
    drawSectionHeading('Executive Profile');
    drawWrappedText(cvData.summary, marginX, contentWidth, 9, [51, 65, 85], 'normal', 4.3);
    y += 4;
  }

  // 3. Skills (Rendered as pill badges matching the template!)
  const techSkills = Array.isArray(skills.technical) ? skills.technical.filter(Boolean) : [];
  const toolSkills = Array.isArray(skills.tools) ? skills.tools.filter(Boolean) : [];
  const softSkills = Array.isArray(skills.soft) ? skills.soft.filter(Boolean) : [];
  const skillBadges: { label: string; bg: Rgb; border: Rgb; text: Rgb }[] = [
    ...techSkills.map((s: string) => ({ label: sanitizeText(s), bg: [241, 245, 249] as Rgb, border: [226, 232, 240] as Rgb, text: [30, 41, 59] as Rgb })),
    ...toolSkills.map((s: string) => ({ label: sanitizeText(s), bg: [238, 242, 255] as Rgb, border: [199, 210, 254] as Rgb, text: [67, 56, 202] as Rgb })),
    ...softSkills.map((s: string) => ({ label: sanitizeText(s), bg: [236, 253, 245] as Rgb, border: [167, 243, 208] as Rgb, text: [6, 95, 70] as Rgb })),
  ].filter(b => b.label);

  if (skillBadges.length > 0) {
    drawSectionHeading('Core Competencies & Skills');
    let bx = marginX;
    const pillH = 5.4;
    const gap = 1.8;
    pdf.setFont(theme.font, 'bold');
    pdf.setFontSize(8);

    for (const badge of skillBadges) {
      const tw = pdf.getTextWidth(badge.label);
      const pillW = tw + 4.4;
      if (bx + pillW > pageWidth - marginX) {
        bx = marginX;
        y += pillH + gap;
        ensureSpace(pillH + 3);
      }
      pdf.setFillColor(...badge.bg);
      pdf.setDrawColor(...badge.border);
      pdf.setLineWidth(0.25);
      pdf.roundedRect(bx, y - 3.8, pillW, pillH, 1.2, 1.2, 'FD');
      pdf.setTextColor(...badge.text);
      pdf.text(badge.label, bx + 2.2, y - 0.3);
      bx += pillW + gap;
    }
    y += pillH + 3;
  }

  // 4. Work Experience
  if (experiences.length > 0) {
    drawSectionHeading('Work Experience');
    for (const exp of experiences) {
      ensureSpace(15);
      const title = sanitizeText(exp.title || 'Role');
      const company = sanitizeText(exp.company || '');
      const dateStr = [sanitizeText(exp.start_date), exp.is_current ? 'Present' : sanitizeText(exp.end_date)]
        .filter(Boolean)
        .join(' - ');

      pdf.setFont(theme.font, 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(title, marginX, y);

      if (dateStr) {
        pdf.setFont(theme.font, 'normal');
        pdf.setFontSize(8.2);
        pdf.setTextColor(100, 116, 139);
        pdf.text(dateStr, pageWidth - marginX, y, { align: 'right' });
      }
      y += 4.1;

      if (company) {
        const companyLine = exp.location ? `${company}  •  ${sanitizeText(exp.location)}` : company;
        pdf.setFont(theme.font, 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor(...theme.accent);
        pdf.text(companyLine, marginX, y);
        y += 4.2;
      }

      if (exp.description) {
        drawWrappedText(exp.description, marginX, contentWidth, 8.7, [51, 65, 85], 'normal', 4.1);
      }
      if (Array.isArray(exp.highlights)) {
        for (const h of exp.highlights) {
          if (sanitizeText(h)) {
            drawWrappedText(`• ${sanitizeText(h)}`, marginX + 2.5, contentWidth - 2.5, 8.5, [51, 65, 85], 'normal', 4.0);
          }
        }
      }
      y += 2.8;
    }
    y += 2;
  }

  // 5. Key Projects & Portfolio (2-Column Card Grid matching preview!)
  if (projects.length > 0) {
    drawSectionHeading('Key Projects & Portfolio');
    const colGap = 4;
    const cardW = (contentWidth - colGap) / 2;
    const cardPad = 3.5;
    const innerW = cardW - cardPad * 2;

    for (let i = 0; i < projects.length; i += 2) {
      const pair = projects.slice(i, i + 2);
      // Measure height of each card in the pair so both cards in a row have equal height
      const measureCard = (proj: any): { height: number; lines: { text: string; size: number; style: 'normal' | 'bold' | 'italic'; color: Rgb; lh: number }[] } => {
        const items: { text: string; size: number; style: 'normal' | 'bold' | 'italic'; color: Rgb; lh: number }[] = [];
        const name = sanitizeText(proj.name || proj.title || 'Project');
        const role = sanitizeText(proj.role || '');
        pdf.setFont(theme.font, 'bold');
        pdf.setFontSize(9);
        for (const l of pdf.splitTextToSize(name, innerW) as string[]) {
          items.push({ text: l, size: 9, style: 'bold', color: [15, 23, 42], lh: 3.9 });
        }
        if (role) {
          pdf.setFont(theme.font, 'normal');
          pdf.setFontSize(7.8);
          for (const l of pdf.splitTextToSize(role, innerW) as string[]) {
            items.push({ text: l, size: 7.8, style: 'normal', color: theme.accent, lh: 3.6 });
          }
        }
        if (proj.description) {
          pdf.setFont(theme.font, 'normal');
          pdf.setFontSize(8.2);
          for (const l of pdf.splitTextToSize(sanitizeText(proj.description), innerW) as string[]) {
            items.push({ text: l, size: 8.2, style: 'normal', color: [71, 85, 105], lh: 3.7 });
          }
        }
        if (Array.isArray(proj.highlights)) {
          pdf.setFont(theme.font, 'normal');
          pdf.setFontSize(8);
          for (const h of proj.highlights) {
            if (!sanitizeText(h)) continue;
            for (const l of pdf.splitTextToSize(`• ${sanitizeText(h)}`, innerW) as string[]) {
              items.push({ text: l, size: 8, style: 'normal', color: [71, 85, 105], lh: 3.6 });
            }
          }
        }
        if (Array.isArray(proj.technologies) && proj.technologies.length > 0) {
          pdf.setFont(theme.font, 'normal');
          pdf.setFontSize(7.5);
          for (const l of pdf.splitTextToSize(proj.technologies.join(' • '), innerW) as string[]) {
            items.push({ text: l, size: 7.5, style: 'normal', color: [100, 116, 139], lh: 3.5 });
          }
        }
        const totalH = cardPad * 2 + items.reduce((acc, it) => acc + it.lh, 0);
        return { height: totalH, lines: items };
      };

      const measured = pair.map(measureCard);
      const rowH = Math.max(...measured.map((m: { height: number }) => m.height));
      ensureSpace(rowH + 4);

      pair.forEach((_: any, idx: number) => {
        const cx = marginX + idx * (cardW + colGap);
        pdf.setFillColor(248, 250, 252);
        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(0.25);
        pdf.roundedRect(cx, y, cardW, rowH, 1.5, 1.5, 'FD');

        let cy = y + cardPad + 2.5;
        for (const item of measured[idx].lines) {
          pdf.setFont(theme.font, item.style);
          pdf.setFontSize(item.size);
          pdf.setTextColor(item.color[0], item.color[1], item.color[2]);
          pdf.text(item.text, cx + cardPad, cy);
          cy += item.lh;
        }
      });

      y += rowH + 3.5;
    }
    y += 2;
  }

  // 6. Bottom 2-Column Grid: Education (left) & Certifications + Languages (right)
  const hasEdu = educations.length > 0;
  const hasCertsOrLangs = certs.length > 0 || languages.length > 0;

  if (hasEdu || hasCertsOrLangs) {
    ensureSpace(24);
    const useTwoCols = hasEdu && hasCertsOrLangs;
    const colW = useTwoCols ? (contentWidth - 6) / 2 : contentWidth;
    const startY = y;
    let leftY = startY;
    let rightY = startY;

    if (hasEdu) {
      pdf.setFillColor(...theme.accent);
      pdf.rect(marginX, leftY - 2.3, 1.8, 1.8, 'F');
      pdf.setFont(theme.font, 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text('EDUCATION', marginX + 3.5, leftY);
      leftY += 1.8;
      pdf.setDrawColor(226, 232, 240);
      pdf.line(marginX, leftY, marginX + colW, leftY);
      leftY += 4.5;

      for (const ed of educations) {
        pdf.setFont(theme.font, 'bold');
        pdf.setFontSize(9);
        pdf.setTextColor(15, 23, 42);
        for (const l of pdf.splitTextToSize(sanitizeText(ed.degree || 'Degree'), colW) as string[]) {
          pdf.text(l, marginX, leftY);
          leftY += 4;
        }
        if (ed.institution) {
          pdf.setFont(theme.font, 'normal');
          pdf.setFontSize(8.5);
          pdf.setTextColor(...theme.accent);
          for (const l of pdf.splitTextToSize(sanitizeText(ed.institution), colW) as string[]) {
            pdf.text(l, marginX, leftY);
            leftY += 3.8;
          }
        }
        const dateStr = [sanitizeText(ed.start_date), sanitizeText(ed.end_date)].filter(Boolean).join(' - ');
        if (dateStr) {
          pdf.setFont(theme.font, 'normal');
          pdf.setFontSize(8);
          pdf.setTextColor(100, 116, 139);
          pdf.text(dateStr, marginX, leftY);
          leftY += 3.8;
        }
        if (ed.details) {
          pdf.setFont(theme.font, 'italic');
          pdf.setFontSize(8);
          pdf.setTextColor(71, 85, 105);
          for (const l of pdf.splitTextToSize(sanitizeText(ed.details), colW) as string[]) {
            pdf.text(l, marginX, leftY);
            leftY += 3.7;
          }
        }
        leftY += 2.5;
      }
    }

    if (hasCertsOrLangs) {
      const rx = useTwoCols ? marginX + colW + 6 : marginX;
      pdf.setFillColor(...theme.accent);
      pdf.rect(rx, rightY - 2.3, 1.8, 1.8, 'F');
      pdf.setFont(theme.font, 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text('CERTIFICATIONS & LANGUAGES', rx + 3.5, rightY);
      rightY += 1.8;
      pdf.setDrawColor(226, 232, 240);
      pdf.line(rx, rightY, rx + colW, rightY);
      rightY += 4.5;

      for (const c of certs) {
        const name = sanitizeText(c.name);
        if (!name) continue;
        pdf.setFont(theme.font, 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor(15, 23, 42);
        for (const l of pdf.splitTextToSize(name, colW) as string[]) {
          pdf.text(l, rx, rightY);
          rightY += 3.8;
        }
        const meta = [sanitizeText(c.issuer), sanitizeText(c.date)].filter(Boolean).join(' • ');
        if (meta) {
          pdf.setFont(theme.font, 'normal');
          pdf.setFontSize(7.8);
          pdf.setTextColor(100, 116, 139);
          pdf.text(meta, rx, rightY);
          rightY += 3.8;
        }
        rightY += 1.2;
      }

      if (languages.length > 0) {
        rightY += 1;
        pdf.setFont(theme.font, 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor(15, 23, 42);
        const langLine = `Languages: ${languages.join(', ')}`;
        pdf.setFont(theme.font, 'normal');
        for (const l of pdf.splitTextToSize(langLine, colW) as string[]) {
          pdf.text(l, rx, rightY);
          rightY += 3.8;
        }
      }
    }

    y = Math.max(leftY, rightY) + 4;
  }

  drawFooter(pdf, theme.font, fullName);

  const fileName = `${fullName.replace(/\s+/g, '_')}_CV.pdf`;
  pdf.save(fileName);
  return fileName;
}

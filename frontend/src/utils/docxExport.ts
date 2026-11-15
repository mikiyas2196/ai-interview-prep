import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
} from 'docx';

export async function generateDocxBlob(cvData: any): Promise<Blob> {
  const p = cvData?.personal_info || {};
  const skills = cvData?.skills || {};
  const experiences = cvData?.experiences || [];
  const educations = cvData?.educations || [];
  const projects = cvData?.projects || [];
  const certs = cvData?.certifications || [];
  const languages = cvData?.languages || [];

  const children: Paragraph[] = [];

  // 1. Header: Full Name
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: (p.full_name || 'Candidate Name').toUpperCase(),
          bold: true,
          size: 36, // 18pt
          color: '0f172a',
          font: 'Calibri',
        }),
      ],
    })
  );

  // 2. Headline
  if (p.headline) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: p.headline,
            bold: true,
            size: 24, // 12pt
            color: '4338ca', // Indigo
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // 3. Contact Info Line
  const contactParts: string[] = [];
  if (p.email) contactParts.push(p.email);
  if (p.phone) contactParts.push(p.phone);
  if (p.location) contactParts.push(p.location);
  if (p.website) contactParts.push(p.website.replace(/^https?:\/\//, ''));

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        border: {
          bottom: {
            color: 'cbd5e1',
            space: 6,
            style: BorderStyle.SINGLE,
            size: 12,
          },
        },
        children: [
          new TextRun({
            text: contactParts.join('  •  '),
            size: 19, // 9.5pt
            color: '475569',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Helper for Section Headings
  const createSectionHeading = (title: string) => {
    return new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 120 },
      border: {
        bottom: {
          color: '4338ca',
          space: 4,
          style: BorderStyle.SINGLE,
          size: 12,
        },
      },
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 22, // 11pt
          color: '1e1b4b',
          font: 'Calibri',
        }),
      ],
    });
  };

  // 4. Executive Summary
  if (cvData.summary) {
    children.push(createSectionHeading('Professional Profile'));
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: cvData.summary,
            size: 20, // 10pt
            color: '334155',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // 5. Skills
  const hasSkills =
    (skills.technical && skills.technical.length > 0) ||
    (skills.tools && skills.tools.length > 0) ||
    (skills.soft && skills.soft.length > 0);

  if (hasSkills) {
    children.push(createSectionHeading('Core Competencies & Technical Skills'));

    if (skills.technical && skills.technical.length > 0) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({ text: 'Technical Skills: ', bold: true, size: 20, color: '0f172a', font: 'Calibri' }),
            new TextRun({ text: skills.technical.join(', '), size: 20, color: '334155', font: 'Calibri' }),
          ],
        })
      );
    }

    if (skills.tools && skills.tools.length > 0) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({ text: 'Tools & Technologies: ', bold: true, size: 20, color: '0f172a', font: 'Calibri' }),
            new TextRun({ text: skills.tools.join(', '), size: 20, color: '334155', font: 'Calibri' }),
          ],
        })
      );
    }

    if (skills.soft && skills.soft.length > 0) {
      children.push(
        new Paragraph({
          spacing: { after: 160 },
          children: [
            new TextRun({ text: 'Professional Competencies: ', bold: true, size: 20, color: '0f172a', font: 'Calibri' }),
            new TextRun({ text: skills.soft.join(', '), size: 20, color: '334155', font: 'Calibri' }),
          ],
        })
      );
    }
  }

  // 6. Experience
  if (experiences.length > 0) {
    children.push(createSectionHeading('Professional Experience'));

    for (const exp of experiences) {
      const dateText = `${exp.start_date || ''} – ${exp.end_date || (exp.is_current ? 'Present' : 'Present')}`;
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 40 },
          children: [
            new TextRun({ text: exp.title || 'Role', bold: true, size: 21, color: '0f172a', font: 'Calibri' }),
            new TextRun({ text: `  |  ${exp.company || 'Company'}`, bold: true, size: 20, color: '4338ca', font: 'Calibri' }),
            new TextRun({ text: `    (${dateText}${exp.location ? ' • ' + exp.location : ''})`, size: 19, italics: true, color: '64748b', font: 'Calibri' }),
          ],
        })
      );

      if (exp.description) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({ text: exp.description, size: 20, color: '334155', font: 'Calibri' }),
            ],
          })
        );
      }

      if (exp.highlights && exp.highlights.length > 0) {
        for (const h of exp.highlights) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 40 },
              children: [
                new TextRun({ text: h, size: 19, color: '334155', font: 'Calibri' }),
              ],
            })
          );
        }
      }

      if (exp.technologies && exp.technologies.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'Tech Stack: ', bold: true, size: 18, color: '64748b', font: 'Calibri' }),
              new TextRun({ text: exp.technologies.join(', '), size: 18, color: '64748b', font: 'Calibri' }),
            ],
          })
        );
      }
    }
  }

  // 7. Projects
  if (projects.length > 0) {
    children.push(createSectionHeading('Key Projects & Portfolio'));

    for (const proj of projects) {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 40 },
          children: [
            new TextRun({ text: proj.name || proj.title || 'Project', bold: true, size: 21, color: '0f172a', font: 'Calibri' }),
            proj.role ? new TextRun({ text: ` (${proj.role})`, italics: true, size: 19, color: '4338ca', font: 'Calibri' }) : new TextRun(''),
          ],
        })
      );

      if (proj.description) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: proj.description, size: 20, color: '334155', font: 'Calibri' }),
            ],
          })
        );
      }

      if (proj.highlights && proj.highlights.length > 0) {
        for (const h of proj.highlights) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 30 },
              children: [
                new TextRun({ text: h, size: 19, color: '334155', font: 'Calibri' }),
              ],
            })
          );
        }
      }

      if (proj.technologies && proj.technologies.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 80 },
            children: [
              new TextRun({ text: 'Technologies: ', bold: true, size: 18, color: '64748b', font: 'Calibri' }),
              new TextRun({ text: proj.technologies.join(', '), size: 18, color: '64748b', font: 'Calibri' }),
            ],
          })
        );
      }
    }
  }

  // 8. Education
  if (educations.length > 0) {
    children.push(createSectionHeading('Education'));

    for (const edu of educations) {
      const dates = `${edu.start_date || ''} – ${edu.end_date || 'Present'}`;
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 30 },
          children: [
            new TextRun({ text: edu.degree || 'Degree', bold: true, size: 20, color: '0f172a', font: 'Calibri' }),
            new TextRun({ text: `  •  ${edu.institution || 'University'}`, size: 20, color: '4338ca', font: 'Calibri' }),
            new TextRun({ text: `  (${dates})`, italics: true, size: 19, color: '64748b', font: 'Calibri' }),
          ],
        })
      );

      if (edu.details) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({ text: edu.details, italics: true, size: 19, color: '475569', font: 'Calibri' }),
            ],
          })
        );
      }
    }
  }

  // 9. Certifications & Languages
  if (certs.length > 0 || languages.length > 0) {
    children.push(createSectionHeading('Certifications & Languages'));

    if (certs.length > 0) {
      for (const c of certs) {
        children.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({ text: '• ', bold: true, color: '4338ca', font: 'Calibri' }),
              new TextRun({ text: c.name || 'Certification', bold: true, size: 20, color: '0f172a', font: 'Calibri' }),
              new TextRun({ text: ` — ${c.issuer || 'Issuing Authority'}${c.date ? ` (${c.date})` : ''}`, size: 19, color: '64748b', font: 'Calibri' }),
            ],
          })
        );
      }
    }

    if (languages.length > 0) {
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 120 },
          children: [
            new TextRun({ text: 'Languages: ', bold: true, size: 20, color: '0f172a', font: 'Calibri' }),
            new TextRun({ text: languages.join(', '), size: 20, color: '334155', font: 'Calibri' }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1080, // 0.75 in
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}

export async function downloadDocx(cvData: any): Promise<void> {
  const blob = await generateDocxBlob(cvData);
  const candidateName = (cvData?.personal_info?.full_name || 'Candidate').replace(/\s+/g, '_');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${candidateName}_CV.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

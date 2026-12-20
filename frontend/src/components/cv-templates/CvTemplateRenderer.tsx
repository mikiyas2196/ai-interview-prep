'use client';

import React from 'react';
import { ModernExecutive } from './ModernExecutive';
import { TechMinimalist } from './TechMinimalist';
import { CreativeGradient } from './CreativeGradient';
import { ClassicCorporate } from './ClassicCorporate';
import { CompactTwoColumn } from './CompactTwoColumn';

export interface TemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  accent: string;
  badge: string;
}

export const CV_TEMPLATES: TemplateDefinition[] = [
  {
    id: 'modern_executive',
    name: 'Modern Executive',
    category: 'Executive & Management',
    description: 'Sleek navy header, clean balanced typography, and high-contrast section dividers for modern leaders.',
    accent: 'indigo',
    badge: 'Popular',
  },
  {
    id: 'tech_minimalist',
    name: 'Tech Minimalist',
    category: 'Engineering & Tech',
    description: 'Silicon Valley monospace aesthetic with clean layout, code-style tech stack grid, and direct GitHub links.',
    accent: 'emerald',
    badge: 'Devs Choice',
  },
  {
    id: 'creative_gradient',
    name: 'Creative Contemporary',
    category: 'Design & Product',
    description: 'Vibrant indigo-to-violet gradient header, stylish pill badges, and showcase cards for modern creators.',
    accent: 'violet',
    badge: 'Modern',
  },
  {
    id: 'classic_corporate',
    name: 'Classic Corporate',
    category: 'Finance & Consulting',
    description: 'Ivy League traditional serif typography, horizontal divider rules, and high ATS parsing compatibility.',
    accent: 'slate',
    badge: 'ATS Safe',
  },
  {
    id: 'compact_two_column',
    name: 'Compact Two-Column',
    category: 'All-Rounder',
    description: 'Dark left sidebar for contact, competencies and education; right column for experience and key projects.',
    accent: 'sky',
    badge: 'Max Density',
  },
];

interface CvTemplateRendererProps {
  templateId: string;
  data: any;
  accent?: string;
  isEditable?: boolean;
}

export const CvTemplateRenderer: React.FC<CvTemplateRendererProps> = ({ templateId, data, accent, isEditable }) => {
  switch (templateId) {
    case 'tech_minimalist':
      return <TechMinimalist data={data} accent={accent} isEditable={isEditable} />;
    case 'creative_gradient':
      return <CreativeGradient data={data} accent={accent} isEditable={isEditable} />;
    case 'classic_corporate':
      return <ClassicCorporate data={data} accent={accent} isEditable={isEditable} />;
    case 'compact_two_column':
      return <CompactTwoColumn data={data} accent={accent} isEditable={isEditable} />;
    case 'modern_executive':
    default:
      return <ModernExecutive data={data} accent={accent} isEditable={isEditable} />;
  }
};

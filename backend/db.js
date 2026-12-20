const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim();
let supabaseUrl = rawSupabaseUrl;
if (rawSupabaseUrl) {
  try {
    supabaseUrl = new URL(rawSupabaseUrl).origin;
  } catch {
    supabaseUrl = rawSupabaseUrl.replace(/\/+$/, '');
  }
}
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    '[Supabase] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY) in server/.env. Database queries will fail until configured.'
  );
}

const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

function parseJsonSafe(val, fallback = null) {
  if (val === null || val === undefined) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

async function getUserWithRelations(userId) {
  const { data: user, error: userErr } = await supabase
    .from('users')
    .select('id, name, email, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (userErr) throw userErr;
  if (!user) return null;

  const [
    profileRes,
    skillsRes,
    educationsRes,
    experiencesRes,
    projectsRes,
    certificationsRes,
    settingsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('skills').select('*').eq('user_id', userId).order('id', { ascending: false }),
    supabase.from('educations').select('*').eq('user_id', userId).order('id', { ascending: false }),
    supabase.from('experiences').select('*').eq('user_id', userId).order('id', { ascending: false }),
    supabase.from('projects').select('*').eq('user_id', userId).order('id', { ascending: false }),
    supabase.from('certifications').select('*').eq('user_id', userId).order('id', { ascending: false }),
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (skillsRes.error) throw skillsRes.error;
  if (educationsRes.error) throw educationsRes.error;
  if (experiencesRes.error) throw experiencesRes.error;
  if (projectsRes.error) throw projectsRes.error;
  if (certificationsRes.error) throw certificationsRes.error;
  if (settingsRes.error) throw settingsRes.error;

  const profile = profileRes.data
    ? {
        ...profileRes.data,
        target_roles: parseJsonSafe(profileRes.data.target_roles, []),
        languages: parseJsonSafe(profileRes.data.languages, ['English']),
      }
    : null;

  const educations = (educationsRes.data || []).map((e) => ({
    ...e,
    is_current: Boolean(e.is_current),
  }));

  const experiences = (experiencesRes.data || []).map((e) => ({
    ...e,
    is_current: Boolean(e.is_current),
    technologies: parseJsonSafe(e.technologies, []),
  }));

  const projects = (projectsRes.data || []).map((p) => ({
    ...p,
    technologies: parseJsonSafe(p.technologies, []),
    key_achievements: parseJsonSafe(p.key_achievements, []),
  }));

  let settings = settingsRes.data;
  if (!settings) {
    const { data: createdSettings, error: createSettingsErr } = await supabase
      .from('user_settings')
      .insert({ user_id: userId })
      .select('*')
      .single();
    if (createSettingsErr) throw createSettingsErr;
    settings = createdSettings;
  }

  if (settings) {
    settings = {
      ...settings,
      memory_enabled: Boolean(settings.memory_enabled),
      voice_enabled: Boolean(settings.voice_enabled),
      immediate_feedback: Boolean(settings.immediate_feedback),
      dark_mode: Boolean(settings.dark_mode),
    };
  }

  return {
    ...user,
    profile,
    skills: skillsRes.data || [],
    educations,
    experiences,
    projects,
    certifications: certificationsRes.data || [],
    settings,
  };
}

module.exports = {
  supabase,
  parseJsonSafe,
  getUserWithRelations,
};

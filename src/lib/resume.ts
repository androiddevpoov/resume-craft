import { getSupabaseClient } from "@/lib/browser-supabase";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  location: string | null;
  updated_at?: string;
};
export type Resume = { id: string; user_id: string; title: string; summary: string | null; updated_at: string };
export type Skill = { id: string; resume_id: string; category: string; skill_name: string; sort_order: number };
export type Experience = {
  id: string; resume_id: string; company: string | null; role: string | null; location: string | null;
  start_date: string | null; end_date: string | null; is_current: boolean; bullets: string[]; sort_order: number;
};
export type Project = {
  id: string; resume_id: string; name: string | null; tech_stack: string | null;
  start_date: string | null; end_date: string | null; is_current: boolean; bullets: string[]; sort_order: number;
};
export type Achievement = {
  id: string; resume_id: string; title: string | null; date: string | null; link_url: string | null;
  bullets: string[]; sort_order: number;
};
export type Education = {
  id: string; resume_id: string; institution: string | null; degree: string | null; field: string | null;
  start_year: string | null; end_year: string | null; location: string | null; sort_order: number;
};

export type FullResume = {
  profile: Profile;
  resume: Resume;
  skills: Skill[];
  experience: Experience[];
  projects: Project[];
  achievements: Achievement[];
  education: Education[];
};

async function getOrCreateActiveResumeWithClient(userId: string, supabase: Awaited<ReturnType<typeof getSupabaseClient>>): Promise<Resume> {
  const { data } = await supabase.from("resumes").select("*").eq("user_id", userId).order("created_at").limit(1);
  if (data && data.length > 0) return data[0] as Resume;
  const { data: created, error } = await supabase
    .from("resumes")
    .insert({ user_id: userId, title: "My Resume" })
    .select()
    .single();
  if (error) throw error;
  return created as Resume;
}

export async function getOrCreateActiveResume(userId: string): Promise<Resume> {
  const supabase = await getSupabaseClient();
  return getOrCreateActiveResumeWithClient(userId, supabase);
}

export async function loadFullResume(userId: string): Promise<FullResume> {
  const supabase = await getSupabaseClient();
  const [{ data: profile }, resume] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    getOrCreateActiveResumeWithClient(userId, supabase),
  ]);
  const [skills, experience, projects, achievements, education] = await Promise.all([
    supabase.from("resume_skills").select("*").eq("resume_id", resume.id).order("sort_order"),
    supabase.from("resume_experience").select("*").eq("resume_id", resume.id).order("sort_order"),
    supabase.from("resume_projects").select("*").eq("resume_id", resume.id).order("sort_order"),
    supabase.from("resume_achievements").select("*").eq("resume_id", resume.id).order("sort_order"),
    supabase.from("resume_education").select("*").eq("resume_id", resume.id).order("sort_order"),
  ]);
  return {
    profile: (profile as Profile) ?? { id: userId, full_name: "", email: "", phone: "", linkedin_url: "", github_url: "", portfolio_url: "", location: "" },
    resume,
    skills: (skills.data ?? []) as Skill[],
    experience: (experience.data ?? []) as Experience[],
    projects: (projects.data ?? []) as Project[],
    achievements: (achievements.data ?? []) as Achievement[],
    education: (education.data ?? []) as Education[],
  };
}

export async function loadFullResumeById(resumeId: string): Promise<FullResume | null> {
  const supabase = await getSupabaseClient();
  const { data: resume } = await supabase.from("resumes").select("*").eq("id", resumeId).maybeSingle();
  if (!resume) return null;
  const [{ data: profile }, skills, experience, projects, achievements, education] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", (resume as Resume).user_id).maybeSingle(),
    supabase.from("resume_skills").select("*").eq("resume_id", resumeId).order("sort_order"),
    supabase.from("resume_experience").select("*").eq("resume_id", resumeId).order("sort_order"),
    supabase.from("resume_projects").select("*").eq("resume_id", resumeId).order("sort_order"),
    supabase.from("resume_achievements").select("*").eq("resume_id", resumeId).order("sort_order"),
    supabase.from("resume_education").select("*").eq("resume_id", resumeId).order("sort_order"),
  ]);
  return {
    profile: (profile as Profile) ?? ({} as Profile),
    resume: resume as Resume,
    skills: (skills.data ?? []) as Skill[],
    experience: (experience.data ?? []) as Experience[],
    projects: (projects.data ?? []) as Project[],
    achievements: (achievements.data ?? []) as Achievement[],
    education: (education.data ?? []) as Education[],
  };
}

export function profileStrength(r: FullResume): number {
  let pts = 0;
  const max = 7;
  if (r.profile.full_name && r.profile.email) pts++;
  if (r.resume.summary && r.resume.summary.length > 20) pts++;
  if (r.skills.length > 0) pts++;
  if (r.experience.length > 0) pts++;
  if (r.projects.length > 0) pts++;
  if (r.achievements.length > 0) pts++;
  if (r.education.length > 0) pts++;
  return Math.round((pts / max) * 100);
}

export function atsChecks(r: FullResume) {
  const hasMetric = r.experience.some((e) => e.bullets.some((b) => /\d/.test(b)));
  const grouped = new Set(r.skills.map((s) => s.category)).size >= 2;
  const links = !!(r.profile.github_url || r.profile.portfolio_url);
  const datesOk = r.experience.every((e) => (e.is_current || /\d{4}/.test(e.end_date || "")) && /\d{4}/.test(e.start_date || ""));
  return [
    { label: "Summary written", ok: !!(r.resume.summary && r.resume.summary.length > 20) },
    { label: "Metrics used in bullets", ok: hasMetric },
    { label: "Skills grouped by category", ok: grouped },
    { label: "GitHub or Portfolio added", ok: links },
    { label: "All experience dates have year", ok: r.experience.length > 0 && datesOk },
  ];
}

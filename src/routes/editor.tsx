import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  User, FileText, Wrench, Briefcase, FolderGit2, Trophy, GraduationCap,
  Plus, Trash2, Download, Eye, LogOut, ArrowLeft, CheckCircle2, Circle,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/browser-supabase";
import { useRequireAuth } from "@/lib/auth";
import { loadFullResume, atsChecks, type FullResume } from "@/lib/resume";
import { SAMPLE } from "@/lib/sample";
import { ResumePreview } from "@/components/ResumePreview";
import { exportResumePdf } from "@/lib/pdf";
import { ExportDialog } from "@/components/ExportDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/editor")({ component: EditorPage });

const SECTIONS = [
  { id: "personal", label: "Personal Info", Icon: User },
  { id: "summary", label: "Summary", Icon: FileText },
  { id: "skills", label: "Technical Skills", Icon: Wrench },
  { id: "experience", label: "Experience", Icon: Briefcase },
  { id: "projects", label: "Projects", Icon: FolderGit2 },
  { id: "achievements", label: "Achievements", Icon: Trophy },
  { id: "education", label: "Education", Icon: GraduationCap },
] as const;

type SectionId = typeof SECTIONS[number]["id"];

// debounce helper
function useDebouncedEffect(cb: () => void, deps: any[], delay = 1000) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(cb, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function EditorPage() {
  const { user, signOut } = useRequireAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<FullResume | null>(null);
  const [section, setSection] = useState<SectionId>("personal");
  const previewRef = useRef<HTMLDivElement>(null);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadFullResume(user.id).then(setData);
  }, [user?.id]);

  if (!user || !data) return <EditorSkeleton />;

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background sticky top-0 z-10">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/" })}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Dashboard
            </Button>
            <span className="font-semibold">Resume Editor</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/preview">
              <Button variant="outline" size="sm"><Eye className="h-4 w-4 mr-1" /> Preview</Button>
            </Link>
            <Button size="sm" onClick={() => setExportOpen(true)}>
              <Download className="h-4 w-4 mr-1" /> Export PDF
            </Button>
            <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate({ to: "/auth" }); }}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)_minmax(0,1fr)] gap-4 p-4">
        {/* Sidebar */}
        <aside className="hidden lg:block">
          <Card className="p-2 sticky top-20">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                className={`w-full text-left px-3 py-2 rounded-md flex items-center gap-2 text-sm ${section === s.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
              >
                <s.Icon className="h-4 w-4" />
                {s.label}
              </button>
            ))}
          </Card>
          <ATSPanel data={data} />
        </aside>

        {/* Mobile tabs */}
        <div className="lg:hidden">
          <Tabs value={section} onValueChange={(v) => setSection(v as SectionId)}>
            <TabsList className="w-full overflow-x-auto flex">
              {SECTIONS.map((s) => (
                <TabsTrigger key={s.id} value={s.id} className="text-xs">{s.label}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Form */}
        <main>
          <Card className="p-5">
            {section === "personal" && <PersonalForm data={data} setData={setData} />}
            {section === "summary" && <SummaryForm data={data} setData={setData} />}
            {section === "skills" && <SkillsForm data={data} setData={setData} />}
            {section === "experience" && <ExperienceForm data={data} setData={setData} />}
            {section === "projects" && <ProjectsForm data={data} setData={setData} />}
            {section === "achievements" && <AchievementsForm data={data} setData={setData} />}
            {section === "education" && <EducationForm data={data} setData={setData} />}
          </Card>
        </main>

        {/* Preview */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-auto border rounded-md bg-white">
            <div style={{ transform: "scale(0.6)", transformOrigin: "top left", width: "166%" }}>
              <ResumePreview ref={previewRef} data={data} />
            </div>
          </div>
        </aside>
      </div>

      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        companySuggestions={data.experience.map((e) => e.company || "").filter(Boolean)}
        defaultCompany={data.experience[0]?.company || ""}
        onSubmit={async (opts) => {
          if (!previewRef.current) return;
          toast.promise(
            exportResumePdf(previewRef.current, data.profile.full_name || "Resume", data.resume.id, user.id, opts),
            { loading: "Generating PDF...", success: "Resume downloaded", error: "Export failed" }
          );
        }}
      />
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

function ATSPanel({ data }: { data: FullResume }) {
  const checks = atsChecks(data);
  const score = checks.filter((c) => c.ok).length;
  return (
    <Card className="p-4 mt-3">
      <div className="text-sm font-semibold mb-2">ATS Score: {score}/5</div>
      <div className="h-2 rounded-full bg-muted overflow-hidden mb-3">
        <div className="h-full bg-primary transition-all" style={{ width: `${(score / 5) * 100}%` }} />
      </div>
      <ul className="space-y-1 text-xs">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-2">
            {c.ok ? <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /> : <Circle className="h-4 w-4 text-muted-foreground shrink-0" />}
            <span className={c.ok ? "" : "text-muted-foreground"}>{c.label}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ============== Personal Info ============== */
function PersonalForm({ data, setData }: { data: FullResume; setData: (d: FullResume) => void }) {
  const [p, setP] = useState(data.profile);
  useDebouncedEffect(() => {
    getSupabaseClient().then((supabase) => {
      supabase.from("profiles").upsert(p as any).then(({ error }) => {
        if (error) toast.error("Save failed"); else { setData({ ...data, profile: p }); toast.success("Saved", { duration: 1200 }); }
      });
    });
  }, [p], 1000);

  const f = (k: keyof typeof p, placeholder?: string) => (
    <div>
      <Label className="text-xs">{String(k).replace(/_/g, " ").replace("url", "URL")}</Label>
      <Input value={(p[k] as string) ?? ""} placeholder={placeholder} onChange={(e) => setP({ ...p, [k]: e.target.value })} />
    </div>
  );

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Personal Info</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {f("full_name", SAMPLE.full_name)}
        {f("email", SAMPLE.email)}
        {f("phone", SAMPLE.phone)}
        {f("location", SAMPLE.location)}
        {f("linkedin_url", SAMPLE.linkedin_url)}
        {f("github_url", SAMPLE.github_url)}
        {f("portfolio_url", SAMPLE.portfolio_url)}
      </div>
    </div>
  );
}

/* ============== Summary ============== */
function SummaryForm({ data, setData }: { data: FullResume; setData: (d: FullResume) => void }) {
  const [s, setS] = useState(data.resume.summary ?? "");
  useDebouncedEffect(() => {
    getSupabaseClient().then((supabase) => {
      supabase.from("resumes").update({ summary: s }).eq("id", data.resume.id).then(({ error }) => {
        if (error) toast.error("Save failed");
        else { setData({ ...data, resume: { ...data.resume, summary: s } }); toast.success("Saved", { duration: 1200 }); }
      });
    });
  }, [s]);
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Professional Summary</h2>
      <p className="text-xs text-muted-foreground">Tip: Write 3–4 lines covering years of experience, core skills, and domain expertise.</p>
      <Textarea rows={6} value={s} placeholder={SAMPLE.summary} onChange={(e) => setS(e.target.value)} />
      <div className="text-xs text-muted-foreground text-right">{s.length} chars</div>
    </div>
  );
}

/* ============== Skills ============== */
function SkillsForm({ data, setData }: { data: FullResume; setData: (d: FullResume) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, typeof data.skills>();
    data.skills.forEach((s) => { if (!m.has(s.category)) m.set(s.category, []); m.get(s.category)!.push(s); });
    return Array.from(m.entries());
  }, [data.skills]);
  const [newCat, setNewCat] = useState("");

  const reload = async () => {
    const supabase = await getSupabaseClient();
    const { data: skills } = await supabase.from("resume_skills").select("*").eq("resume_id", data.resume.id).order("sort_order");
    setData({ ...data, skills: (skills ?? []) as any });
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    const supabase = await getSupabaseClient();
    await supabase.from("resume_skills").insert({ resume_id: data.resume.id, category: newCat.trim(), skill_name: "New Skill", sort_order: data.skills.length });
    setNewCat(""); reload();
  };
  const addSkill = async (cat: string) => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_skills").insert({ resume_id: data.resume.id, category: cat, skill_name: "Skill", sort_order: data.skills.length });
    reload();
  };
  const updateSkill = async (id: string, skill_name: string) => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_skills").update({ skill_name }).eq("id", id);
    setData({ ...data, skills: data.skills.map((s) => s.id === id ? { ...s, skill_name } : s) });
  };
  const removeSkill = async (id: string) => { const supabase = await getSupabaseClient(); await supabase.from("resume_skills").delete().eq("id", id); reload(); };
  const removeCategory = async (cat: string) => { const supabase = await getSupabaseClient(); await supabase.from("resume_skills").delete().eq("resume_id", data.resume.id).eq("category", cat); reload(); };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Technical Skills</h2>
      <div className="flex gap-2">
        <Input value={newCat} placeholder={SAMPLE.skills_category} onChange={(e) => setNewCat(e.target.value)} />
        <Button onClick={addCategory}><Plus className="h-4 w-4 mr-1" /> Category</Button>
      </div>
      {groups.length === 0 && <EmptyState text="No skill categories yet. Add one like 'Mobile Development'." />}
      {groups.map(([cat, items]) => (
        <Card key={cat} className="p-3 space-y-2">
          <div className="flex justify-between items-center">
            <div className="font-semibold">{cat}</div>
            <Button variant="ghost" size="sm" onClick={() => removeCategory(cat)}><Trash2 className="h-4 w-4" /></Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {items.map((s) => (
              <div key={s.id} className="flex items-center gap-1 bg-muted rounded-full pl-3 pr-1 py-1">
                <input
                  value={s.skill_name}
                  onChange={(e) => updateSkill(s.id, e.target.value)}
                  className="bg-transparent text-sm outline-none w-32"
                />
                <button onClick={() => removeSkill(s.id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => addSkill(cat)}><Plus className="h-3 w-3 mr-1" /> Skill</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ============== Generic repeatable card helpers ============== */
function BulletEditor({ bullets, onChange, placeholder }: { bullets: string[]; onChange: (b: string[]) => void; placeholder?: string }) {
  return (
    <div className="space-y-1">
      {bullets.map((b, i) => (
        <div key={i} className="flex gap-2">
          <Input value={b} placeholder={placeholder} onChange={(e) => { const c = [...bullets]; c[i] = e.target.value; onChange(c); }} />
          <Button variant="ghost" size="sm" onClick={() => onChange(bullets.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...bullets, ""])}><Plus className="h-3 w-3 mr-1" /> Bullet</Button>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="border border-dashed rounded-md p-6 text-center text-sm text-muted-foreground">{text}</div>;
}

/* ============== Experience ============== */
function ExperienceForm({ data, setData }: { data: FullResume; setData: (d: FullResume) => void }) {
  const reload = async () => {
    const supabase = await getSupabaseClient();
    const { data: items } = await supabase.from("resume_experience").select("*").eq("resume_id", data.resume.id).order("sort_order");
    setData({ ...data, experience: (items ?? []) as any });
  };
  const add = async () => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_experience").insert({ resume_id: data.resume.id, sort_order: data.experience.length, bullets: [] });
    reload();
  };
  const update = async (id: string, patch: any) => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_experience").update(patch).eq("id", id);
    setData({ ...data, experience: data.experience.map((e) => e.id === id ? { ...e, ...patch } : e) });
  };
  const remove = async (id: string) => { const supabase = await getSupabaseClient(); await supabase.from("resume_experience").delete().eq("id", id); reload(); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Work Experience</h2>
        <Button onClick={add}><Plus className="h-4 w-4 mr-1" /> Add</Button>
      </div>
      <p className="text-xs text-muted-foreground">Tip: Use measurable wins — "Built X for Y users, improving Z by N%"</p>
      {data.experience.length === 0 && <EmptyState text="No experience yet. Click Add to create your first entry." />}
      {data.experience.map((e) => (
        <Card key={e.id} className="p-3 space-y-2">
          <div className="grid sm:grid-cols-2 gap-2">
            <Input placeholder={SAMPLE.company} defaultValue={e.company ?? ""} onBlur={(ev) => update(e.id, { company: ev.target.value })} />
            <Input placeholder={SAMPLE.role} defaultValue={e.role ?? ""} onBlur={(ev) => update(e.id, { role: ev.target.value })} />
            <Input placeholder="Location" defaultValue={e.location ?? ""} onBlur={(ev) => update(e.id, { location: ev.target.value })} />
            <div className="flex items-center gap-2">
              <Switch checked={e.is_current} onCheckedChange={(v) => update(e.id, { is_current: v })} />
              <span className="text-sm">Currently here</span>
            </div>
            <Input placeholder="Start (e.g. Jan 2022)" defaultValue={e.start_date ?? ""} onBlur={(ev) => update(e.id, { start_date: ev.target.value })} />
            <Input placeholder="End (e.g. Mar 2024)" disabled={e.is_current} defaultValue={e.end_date ?? ""} onBlur={(ev) => update(e.id, { end_date: ev.target.value })} />
          </div>
          <BulletEditor bullets={e.bullets} placeholder={SAMPLE.bullet} onChange={(b) => update(e.id, { bullets: b })} />
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => remove(e.id)}><Trash2 className="h-4 w-4 mr-1" /> Remove</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ============== Projects ============== */
function ProjectsForm({ data, setData }: { data: FullResume; setData: (d: FullResume) => void }) {
  const reload = async () => {
    const supabase = await getSupabaseClient();
    const { data: items } = await supabase.from("resume_projects").select("*").eq("resume_id", data.resume.id).order("sort_order");
    setData({ ...data, projects: (items ?? []) as any });
  };
  const add = async () => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_projects").insert({ resume_id: data.resume.id, sort_order: data.projects.length, bullets: [] });
    reload();
  };
  const update = async (id: string, patch: any) => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_projects").update(patch).eq("id", id);
    setData({ ...data, projects: data.projects.map((e) => e.id === id ? { ...e, ...patch } : e) });
  };
  const remove = async (id: string) => { const supabase = await getSupabaseClient(); await supabase.from("resume_projects").delete().eq("id", id); reload(); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Projects</h2>
        <Button onClick={add}><Plus className="h-4 w-4 mr-1" /> Add</Button>
      </div>
      {data.projects.length === 0 && <EmptyState text="No projects yet." />}
      {data.projects.map((p) => (
        <Card key={p.id} className="p-3 space-y-2">
          <div className="grid sm:grid-cols-2 gap-2">
            <Input placeholder={SAMPLE.project} defaultValue={p.name ?? ""} onBlur={(ev) => update(p.id, { name: ev.target.value })} />
            <Input placeholder={SAMPLE.tech} defaultValue={p.tech_stack ?? ""} onBlur={(ev) => update(p.id, { tech_stack: ev.target.value })} />
            <Input placeholder="Start" defaultValue={p.start_date ?? ""} onBlur={(ev) => update(p.id, { start_date: ev.target.value })} />
            <Input placeholder="End" disabled={p.is_current} defaultValue={p.end_date ?? ""} onBlur={(ev) => update(p.id, { end_date: ev.target.value })} />
            <div className="flex items-center gap-2">
              <Switch checked={p.is_current} onCheckedChange={(v) => update(p.id, { is_current: v })} />
              <span className="text-sm">Ongoing</span>
            </div>
          </div>
          <BulletEditor bullets={p.bullets} placeholder={SAMPLE.bullet} onChange={(b) => update(p.id, { bullets: b })} />
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => remove(p.id)}><Trash2 className="h-4 w-4 mr-1" /> Remove</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ============== Achievements ============== */
function AchievementsForm({ data, setData }: { data: FullResume; setData: (d: FullResume) => void }) {
  const reload = async () => {
    const supabase = await getSupabaseClient();
    const { data: items } = await supabase.from("resume_achievements").select("*").eq("resume_id", data.resume.id).order("sort_order");
    setData({ ...data, achievements: (items ?? []) as any });
  };
  const add = async () => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_achievements").insert({ resume_id: data.resume.id, sort_order: data.achievements.length, bullets: [] });
    reload();
  };
  const update = async (id: string, patch: any) => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_achievements").update(patch).eq("id", id);
    setData({ ...data, achievements: data.achievements.map((e) => e.id === id ? { ...e, ...patch } : e) });
  };
  const remove = async (id: string) => { const supabase = await getSupabaseClient(); await supabase.from("resume_achievements").delete().eq("id", id); reload(); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Achievements</h2>
        <Button onClick={add}><Plus className="h-4 w-4 mr-1" /> Add</Button>
      </div>
      {data.achievements.length === 0 && <EmptyState text="No achievements yet." />}
      {data.achievements.map((a) => (
        <Card key={a.id} className="p-3 space-y-2">
          <div className="grid sm:grid-cols-3 gap-2">
            <Input className="sm:col-span-2" placeholder={SAMPLE.achievement} defaultValue={a.title ?? ""} onBlur={(ev) => update(a.id, { title: ev.target.value })} />
            <Input placeholder="Date" defaultValue={a.date ?? ""} onBlur={(ev) => update(a.id, { date: ev.target.value })} />
            <Input className="sm:col-span-3" placeholder="Link URL (optional)" defaultValue={a.link_url ?? ""} onBlur={(ev) => update(a.id, { link_url: ev.target.value })} />
          </div>
          <BulletEditor bullets={a.bullets} placeholder={SAMPLE.bullet} onChange={(b) => update(a.id, { bullets: b })} />
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => remove(a.id)}><Trash2 className="h-4 w-4 mr-1" /> Remove</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ============== Education ============== */
function EducationForm({ data, setData }: { data: FullResume; setData: (d: FullResume) => void }) {
  const reload = async () => {
    const supabase = await getSupabaseClient();
    const { data: items } = await supabase.from("resume_education").select("*").eq("resume_id", data.resume.id).order("sort_order");
    setData({ ...data, education: (items ?? []) as any });
  };
  const add = async () => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_education").insert({ resume_id: data.resume.id, sort_order: data.education.length });
    reload();
  };
  const update = async (id: string, patch: any) => {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_education").update(patch).eq("id", id);
    setData({ ...data, education: data.education.map((e) => e.id === id ? { ...e, ...patch } : e) });
  };
  const remove = async (id: string) => { const supabase = await getSupabaseClient(); await supabase.from("resume_education").delete().eq("id", id); reload(); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Education</h2>
        <Button onClick={add}><Plus className="h-4 w-4 mr-1" /> Add</Button>
      </div>
      {data.education.length === 0 && <EmptyState text="No education yet." />}
      {data.education.map((ed) => (
        <Card key={ed.id} className="p-3 space-y-2">
          <div className="grid sm:grid-cols-2 gap-2">
            <Input placeholder={SAMPLE.institution} defaultValue={ed.institution ?? ""} onBlur={(ev) => update(ed.id, { institution: ev.target.value })} />
            <Input placeholder="Location" defaultValue={ed.location ?? ""} onBlur={(ev) => update(ed.id, { location: ev.target.value })} />
            <Input placeholder={SAMPLE.degree} defaultValue={ed.degree ?? ""} onBlur={(ev) => update(ed.id, { degree: ev.target.value })} />
            <Input placeholder={SAMPLE.field} defaultValue={ed.field ?? ""} onBlur={(ev) => update(ed.id, { field: ev.target.value })} />
            <Input placeholder="Start year" defaultValue={ed.start_year ?? ""} onBlur={(ev) => update(ed.id, { start_year: ev.target.value })} />
            <Input placeholder="End year" defaultValue={ed.end_year ?? ""} onBlur={(ev) => update(ed.id, { end_year: ev.target.value })} />
          </div>
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => remove(ed.id)}><Trash2 className="h-4 w-4 mr-1" /> Remove</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

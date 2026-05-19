import type { FullResume } from "@/lib/resume";
import { forwardRef } from "react";

type Props = { data: FullResume };

const fmtRange = (s?: string | null, e?: string | null, current?: boolean) => {
  const start = s || "";
  const end = current ? "Present" : e || "";
  if (!start && !end) return "";
  return `${start}${start && end ? " – " : ""}${end}`;
};

const SectionHeader = ({ title }: { title: string }) => (
  <div data-pdf-block className="mt-4 mb-2">
    <h2 className="text-[11pt] font-bold uppercase tracking-wider text-black">{title}</h2>
    <div style={{ height: "1.5px", backgroundColor: "#000", marginTop: "2px" }} />
  </div>
);

export const ResumePreview = forwardRef<HTMLDivElement, Props>(({ data }, ref) => {
  const { profile, resume, skills, experience, projects, achievements, education } = data;

  const skillGroups = skills.reduce<Record<string, string[]>>((acc, s) => {
    (acc[s.category] ||= []).push(s.skill_name);
    return acc;
  }, {});

  const contactParts = [profile.phone, profile.email, profile.linkedin_url].filter(Boolean);
  const secondaryParts = [profile.github_url, profile.portfolio_url, profile.location].filter(Boolean);

  return (
    <div
      ref={ref}
      className="bg-white text-black mx-auto"
      style={{
        width: "794px",
        minHeight: "1123px",
        padding: "48px 56px",
        fontFamily: "Calibri, Inter, Arial, sans-serif",
        fontSize: "10pt",
        color: "#000",
      }}
    >
      <header data-pdf-block className="text-center">
        <h1 className="font-bold" style={{ fontSize: "20pt", letterSpacing: "0.5px" }}>
          {profile.full_name || "Your Name"}
        </h1>
        {contactParts.length > 0 && <p className="mt-1 text-[10pt]">{contactParts.join("  |  ")}</p>}
        {secondaryParts.length > 0 && (
          <p className="text-[9.5pt] text-black/80">{secondaryParts.join("  |  ")}</p>
        )}
      </header>

      {resume.summary && (
        <>
          <SectionHeader title="Summary" />
          <div data-pdf-block className="text-[10pt] leading-snug text-black">
            <p>{resume.summary}</p>
          </div>
        </>
      )}

      {Object.keys(skillGroups).length > 0 && (
        <>
          <SectionHeader title="Technical Skills" />
          <div data-pdf-block className="text-[10pt] leading-snug">
            <ul className="space-y-1">
              {Object.entries(skillGroups).map(([cat, list]) => (
                <li key={cat}>
                  <span className="font-bold">{cat}:</span> {list.join(", ")}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {experience.length > 0 && (
        <>
          <SectionHeader title="Professional Experience" />
          {experience.map((e) => (
            <div key={e.id} data-pdf-block className="text-[10pt] leading-snug mb-2">
              <div className="flex justify-between">
                <div className="font-bold">
                  <span data-pdf-company>{e.company || "Company"}</span>
                  {e.location ? ` — ${e.location}` : ""}
                </div>
                <div>{fmtRange(e.start_date, e.end_date, e.is_current)}</div>
              </div>
              {e.role && <div className="italic">{e.role}</div>}
              {e.bullets.length > 0 && (
                <ul className="mt-1 pl-4">
                  {e.bullets.filter(Boolean).map((b, i) => (
                    <li key={i} className="flex"><span className="mr-2">•</span><span>{b}</span></li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </>
      )}

      {projects.length > 0 && (
        <>
          <SectionHeader title="Projects" />
          {projects.map((p) => (
            <div key={p.id} data-pdf-block className="text-[10pt] leading-snug mb-2">
              <div className="flex justify-between">
                <div>
                  <span className="font-bold">{p.name || "Project"}</span>
                  {p.tech_stack && <span className="text-[9.5pt] text-black/80"> | {p.tech_stack}</span>}
                </div>
                <div>{fmtRange(p.start_date, p.end_date, p.is_current)}</div>
              </div>
              {p.bullets.length > 0 && (
                <ul className="mt-1 pl-4">
                  {p.bullets.filter(Boolean).map((b, i) => (
                    <li key={i} className="flex"><span className="mr-2">•</span><span>{b}</span></li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </>
      )}

      {achievements.length > 0 && (
        <>
          <SectionHeader title="Achievements" />
          {achievements.map((a) => (
            <div key={a.id} data-pdf-block className="text-[10pt] leading-snug mb-2">
              <div className="flex justify-between">
                <div className="font-bold">
                  {a.title || "Achievement"}
                  {a.link_url && <span className="font-normal text-[9.5pt]"> — {a.link_url}</span>}
                </div>
                <div>{a.date}</div>
              </div>
              {a.bullets.length > 0 && (
                <ul className="mt-1 pl-4">
                  {a.bullets.filter(Boolean).map((b, i) => (
                    <li key={i} className="flex"><span className="mr-2">•</span><span>{b}</span></li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </>
      )}

      {education.length > 0 && (
        <>
          <SectionHeader title="Education" />
          {education.map((ed) => (
            <div key={ed.id} data-pdf-block className="text-[10pt] leading-snug mb-2">
              <div className="flex justify-between">
                <div className="font-bold">{ed.institution || "Institution"}{ed.location ? ` — ${ed.location}` : ""}</div>
                <div>{[ed.start_year, ed.end_year].filter(Boolean).join(" – ")}</div>
              </div>
              <div>{[ed.degree, ed.field].filter(Boolean).join(", ")}</div>
            </div>
          ))}
        </>
      )}
    </div>
  );
});
ResumePreview.displayName = "ResumePreview";

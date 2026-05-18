import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/lib/auth";
import { loadFullResume, profileStrength, type FullResume } from "@/lib/resume";
import { FileText, Pencil, Eye, Download, Shield, LogOut } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/")({ component: Dashboard });

function Dashboard() {
  const { user, isAdmin, signOut } = useRequireAuth();
  const [data, setData] = useState<FullResume | null>(null);
  const navigate = useNavigate();

  useEffect(() => { if (user) loadFullResume(user.id).then(setData); }, [user?.id]);

  if (!user) return null;
  if (!data) return <div className="p-6 space-y-3"><Skeleton className="h-12 w-64" /><Skeleton className="h-48 w-full" /></div>;

  const strength = profileStrength(data);
  const completed = [
    data.resume.summary, data.skills.length, data.experience.length, data.projects.length, data.achievements.length, data.education.length,
  ].filter(Boolean).length;

  const initial = (data.profile.full_name || data.profile.email || "U")[0]?.toUpperCase();

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 h-14">
          <div className="font-semibold flex items-center gap-2"><FileText className="h-5 w-5" /> Resume Builder</div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link to="/admin"><Button variant="outline" size="sm"><Shield className="h-4 w-4 mr-1" /> Admin</Button></Link>
            )}
            <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">{initial}</div>
            <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate({ to: "/auth" }); }}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Welcome{data.profile.full_name ? `, ${data.profile.full_name.split(" ")[0]}` : ""}</h1>
          <p className="text-sm text-muted-foreground">Build, preview, and export your resume.</p>
        </div>

        <Card className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-lg font-semibold">{data.resume.title}</div>
              <div className="text-xs text-muted-foreground">
                Last updated {formatDistanceToNow(new Date(data.resume.updated_at))} ago
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/editor"><Button><Pencil className="h-4 w-4 mr-1" /> Edit</Button></Link>
              <Link to="/preview"><Button variant="outline"><Eye className="h-4 w-4 mr-1" /> Preview</Button></Link>
              <Link to="/preview"><Button variant="outline"><Download className="h-4 w-4 mr-1" /> Export PDF</Button></Link>
            </div>
          </div>
        </Card>

        <div className="grid sm:grid-cols-2 gap-4">
          <Card className="p-5">
            <div className="text-sm text-muted-foreground">Sections completed</div>
            <div className="text-3xl font-bold mt-1">{completed} / 6</div>
          </Card>
          <Card className="p-5">
            <div className="text-sm text-muted-foreground mb-2">Profile strength</div>
            <div className="text-3xl font-bold">{strength}%</div>
            <div className="h-2 mt-3 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${strength}%` }} />
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}

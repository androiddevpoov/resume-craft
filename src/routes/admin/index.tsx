import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useRequireAdmin } from "@/lib/auth";
import { getSupabaseClient } from "@/lib/browser-supabase";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users } from "lucide-react";

export const Route = createFileRoute("/admin/")({ component: AdminDashboard });

function AdminDashboard() {
  const { isAdmin, loading } = useRequireAdmin();
  const [stats, setStats] = useState({ users: 0, resumes: 0, exportsToday: 0 });
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const supabase = await getSupabaseClient();
      const since = new Date(); since.setHours(0, 0, 0, 0);
      const [u, r, e] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("resumes").select("*", { count: "exact", head: true }),
        supabase.from("resume_exports").select("*", { count: "exact", head: true }).gte("created_at", since.toISOString()),
      ]);
      setStats({ users: u.count ?? 0, resumes: r.count ?? 0, exportsToday: e.count ?? 0 });
    })();
  }, [isAdmin]);

  if (loading || !isAdmin) return null;
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 h-14">
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/" })}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
          <span className="font-semibold">Admin</span>
          <Link to="/admin/users"><Button variant="outline" size="sm"><Users className="h-4 w-4 mr-1" /> Users</Button></Link>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-6 space-y-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid sm:grid-cols-3 gap-4">
          <Stat label="Total users" value={stats.users} />
          <Stat label="Resumes created" value={stats.resumes} />
          <Stat label="Exports today" value={stats.exportsToday} />
        </div>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-5">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-3xl font-bold mt-1">{value}</div>
    </Card>
  );
}

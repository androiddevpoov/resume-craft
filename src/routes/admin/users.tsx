import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useRequireAdmin } from "@/lib/auth";
import { getSupabaseClient } from "@/lib/browser-supabase";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Eye } from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/admin/users")({ component: UsersPage });

type Row = {
  id: string; full_name: string | null; email: string | null;
  created_at: string; last_active_at: string | null;
  resume_id?: string;
};

function UsersPage() {
  const { isAdmin } = useRequireAdmin();
  const [rows, setRows] = useState<Row[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const supabase = await getSupabaseClient();
      const { data: profiles } = await supabase.from("profiles").select("id,full_name,email,created_at,last_active_at").order("created_at", { ascending: false });
      const { data: resumes } = await supabase.from("resumes").select("id,user_id");
      const map = new Map((resumes ?? []).map((r) => [r.user_id, r.id]));
      setRows((profiles ?? []).map((p) => ({ ...p, resume_id: map.get(p.id) })) as Row[]);
    })();
  }, [isAdmin]);

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 h-14">
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/admin" })}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
          <span className="font-semibold">Users</span>
          <span />
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-6">
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Last active</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="p-3">{r.full_name || "—"}</td>
                  <td className="p-3">{r.email}</td>
                  <td className="p-3">{format(new Date(r.created_at), "MMM d, yyyy")}</td>
                  <td className="p-3">{r.last_active_at ? format(new Date(r.last_active_at), "MMM d, yyyy") : "—"}</td>
                  <td className="p-3 text-right">
                    {r.resume_id && (
                      <Link to="/admin/resume/$id" params={{ id: r.resume_id }}>
                        <Button size="sm" variant="outline"><Eye className="h-4 w-4 mr-1" /> View Resume</Button>
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No users</td></tr>}
            </tbody>
          </table>
        </Card>
      </main>
    </div>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useRequireAdmin } from "@/lib/auth";
import { loadFullResumeById, type FullResume } from "@/lib/resume";
import { ResumePreview } from "@/components/ResumePreview";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download } from "lucide-react";
import { exportResumePdf } from "@/lib/pdf";
import { ExportDialog } from "@/components/ExportDialog";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/resume/$id")({ component: AdminResumeView });

function AdminResumeView() {
  const { id } = Route.useParams();
  const { isAdmin } = useRequireAdmin();
  const [data, setData] = useState<FullResume | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => { if (isAdmin) loadFullResumeById(id).then(setData); }, [isAdmin, id]);

  if (!data) return null;
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 h-14">
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/admin/users" })}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
          <span className="font-semibold">{data.profile.full_name || "Resume"}</span>
          <Button size="sm" onClick={() => setOpen(true)}><Download className="h-4 w-4 mr-1" /> Export PDF</Button>
        </div>
      </header>
      <div className="py-8 flex justify-center">
        <div className="shadow-lg"><ResumePreview ref={ref} data={data} /></div>
      </div>

      <ExportDialog
        open={open}
        onOpenChange={setOpen}
        companySuggestions={data.experience.map((e) => e.company || "").filter(Boolean)}
        defaultCompany={data.experience[0]?.company || ""}
        onSubmit={async (opts) => {
          if (!ref.current) return;
          toast.promise(
            exportResumePdf(ref.current, data.profile.full_name || "Resume", undefined, undefined, opts),
            { loading: "Generating...", success: "Downloaded", error: "Failed" }
          );
        }}
      />
    </div>
  );
}

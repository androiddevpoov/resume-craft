import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download } from "lucide-react";
import { useRequireAuth } from "@/lib/auth";
import { loadFullResume, type FullResume } from "@/lib/resume";
import { ResumePreview } from "@/components/ResumePreview";
import { exportResumePdf } from "@/lib/pdf";
import { ExportDialog } from "@/components/ExportDialog";
import { toast } from "sonner";

export const Route = createFileRoute("/preview")({ component: PreviewPage });

function PreviewPage() {
  const { user } = useRequireAuth();
  const [data, setData] = useState<FullResume | null>(null);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { if (user) loadFullResume(user.id).then(setData); }, [user?.id]);

  if (!data) return null;
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 h-14">
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/editor" })}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
          <Button size="sm" onClick={() => setOpen(true)}><Download className="h-4 w-4 mr-1" /> Export PDF</Button>
        </div>
      </header>
      <div className="py-8 flex justify-center">
        <div className="shadow-lg">
          <ResumePreview ref={ref} data={data} />
        </div>
      </div>

      <ExportDialog
        open={open}
        onOpenChange={setOpen}
        companySuggestions={data.experience.map((e) => e.company || "").filter(Boolean)}
        defaultCompany={data.experience[0]?.company || ""}
        onSubmit={async (opts) => {
          if (!ref.current || !user) return;
          toast.promise(
            exportResumePdf(ref.current, data.profile.full_name || "Resume", data.resume.id, user.id, opts),
            { loading: "Generating PDF...", success: "Downloaded", error: "Failed" }
          );
        }}
      />
    </div>
  );
}

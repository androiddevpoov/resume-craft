import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Download } from "lucide-react";

export type ExportSubmitOptions = { companyToMask?: string; mask: boolean };

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultCompany?: string;
  companySuggestions?: string[];
  onSubmit: (opts: ExportSubmitOptions) => void | Promise<void>;
};

export function ExportDialog({ open, onOpenChange, defaultCompany = "", companySuggestions = [], onSubmit }: Props) {
  const [company, setCompany] = useState(defaultCompany);
  const [mask, setMask] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export Resume</DialogTitle>
          <DialogDescription>Optionally mask a confidential company name in the exported PDF.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="text-sm">Company name (optional)</Label>
            <Input
              list="company-suggestions"
              placeholder="e.g. Acme Corp"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
            <datalist id="company-suggestions">
              {companySuggestions.filter(Boolean).map((c) => <option key={c} value={c} />)}
            </datalist>
            <p className="text-xs text-muted-foreground mt-1">If provided, only this company is masked. Otherwise all companies are masked.</p>
          </div>
          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <div className="text-sm font-medium">Mark as confidential</div>
              <div className="text-xs text-muted-foreground">Replaces company name(s) with “[Confidential]” in the PDF only.</div>
            </div>
            <Switch checked={mask} onCheckedChange={setMask} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={async () => {
            await onSubmit({ companyToMask: company.trim() || undefined, mask });
            onOpenChange(false);
          }}>
            <Download className="h-4 w-4 mr-1" /> Export PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

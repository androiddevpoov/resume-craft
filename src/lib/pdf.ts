import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { getSupabaseClient } from "@/lib/browser-supabase";

export type ExportOptions = {
  companyToMask?: string;
  mask?: boolean;
  maskLabel?: string;
};

const A4_W_MM = 210;
const A4_H_MM = 297;
const MARGIN_MM = 12;
const CONTENT_W_MM = A4_W_MM - MARGIN_MM * 2;
const CONTENT_H_MM = A4_H_MM - MARGIN_MM * 2;

function applyMask(root: HTMLElement, company: string, label: string): Array<() => void> {
  const restorers: Array<() => void> = [];
  const needle = company.trim().toLowerCase();
  const nodes = root.querySelectorAll<HTMLElement>("[data-pdf-company]");
  nodes.forEach((n) => {
    const original = n.textContent ?? "";
    // If a specific company is provided, only mask matches; otherwise mask all companies.
    if (!needle || original.toLowerCase().includes(needle)) {
      n.textContent = label;
      restorers.push(() => { n.textContent = original; });
    }
  });
  return restorers;
}

export async function exportResumePdf(
  el: HTMLElement,
  fullName: string,
  resumeId?: string,
  userId?: string,
  options?: ExportOptions,
) {
  const restorers =
    options?.mask && options.companyToMask
      ? applyMask(el, options.companyToMask, options.maskLabel || "[Confidential]")
      : [];

  try {
    const blocks = Array.from(el.querySelectorAll<HTMLElement>("[data-pdf-block]"));
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    let cursorY = MARGIN_MM;
    const SCALE = 2;

    const targets = blocks.length > 0 ? blocks : [el];

    for (const block of targets) {
      const canvas = await html2canvas(block, {
        scale: SCALE,
        backgroundColor: "#ffffff",
        useCORS: true,
      });
      const pxW = canvas.width / SCALE;
      const pxH = canvas.height / SCALE;
      const mmPerPx = CONTENT_W_MM / pxW;
      const blockHmm = pxH * mmPerPx;
      const imgData = canvas.toDataURL("image/png");

      // If block itself is taller than a page, slice it across pages.
      if (blockHmm > CONTENT_H_MM) {
        const pageSlicePx = Math.floor((CONTENT_H_MM / mmPerPx) * SCALE);
        let offsetPx = 0;
        while (offsetPx < canvas.height) {
          if (cursorY > MARGIN_MM) {
            pdf.addPage();
            cursorY = MARGIN_MM;
          }
          const sliceH = Math.min(pageSlicePx, canvas.height - offsetPx);
          const sliceCanvas = document.createElement("canvas");
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = sliceH;
          const ctx = sliceCanvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          ctx.drawImage(canvas, 0, -offsetPx);
          const sliceData = sliceCanvas.toDataURL("image/png");
          const sliceHmm = (sliceH / SCALE) * mmPerPx;
          pdf.addImage(sliceData, "PNG", MARGIN_MM, cursorY, CONTENT_W_MM, sliceHmm);
          cursorY += sliceHmm;
          offsetPx += sliceH;
        }
        continue;
      }

      const remaining = A4_H_MM - MARGIN_MM - cursorY;
      if (blockHmm > remaining && cursorY > MARGIN_MM) {
        pdf.addPage();
        cursorY = MARGIN_MM;
      }
      pdf.addImage(imgData, "PNG", MARGIN_MM, cursorY, CONTENT_W_MM, blockHmm);
      cursorY += blockHmm;
    }

    const safe = (fullName || "Resume").replace(/\s+/g, "_");
    pdf.save(`${safe}_Resume.pdf`);

    if (resumeId && userId) {
      const supabase = await getSupabaseClient();
      await supabase.from("resume_exports").insert({ user_id: userId, resume_id: resumeId });
    }
  } finally {
    restorers.forEach((r) => r());
  }
}

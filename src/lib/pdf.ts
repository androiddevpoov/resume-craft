import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { getSupabaseClient } from "@/lib/browser-supabase";

export async function exportResumePdf(el: HTMLElement, fullName: string, resumeId?: string, userId?: string) {
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW;
  const imgH = (canvas.height * imgW) / canvas.width;
  let heightLeft = imgH;
  let position = 0;
  pdf.addImage(imgData, "PNG", 0, position, imgW, imgH);
  heightLeft -= pageH;
  while (heightLeft > 0) {
    position = heightLeft - imgH;
    pdf.addPage();
    pdf.addImage(imgData, "PNG", 0, position, imgW, imgH);
    heightLeft -= pageH;
  }
  const safe = (fullName || "Resume").replace(/\s+/g, "_");
  pdf.save(`${safe}_Resume.pdf`);
  if (resumeId && userId) {
    const supabase = await getSupabaseClient();
    await supabase.from("resume_exports").insert({ user_id: userId, resume_id: resumeId });
  }
}

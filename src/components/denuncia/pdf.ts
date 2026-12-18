import type { Documento } from "./documento";

export interface Foto { id: string; url: string; w: number; h: number; nota: string }

/** Genera el PDF en el propio dispositivo: los datos no salen de él. */
export async function crearPdf(doc: Documento, fotos: Foto[]): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const X = 25, W = 160, TOP = 24, BOTTOM = 278;
  let y = TOP;
  const font = (bold = false, size = 11) => { pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(size); };
  const space = (h: number) => { if (y + h > BOTTOM) { pdf.addPage(); y = TOP; } };
  const write = (text: string, o: { bold?: boolean; size?: number; indent?: number; align?: "left" | "center" | "right" } = {}) => {
    const { bold = false, size = 11, indent = 0, align = "left" } = o;
    font(bold, size);
    const lh = size * 0.46;
    for (const line of pdf.splitTextToSize(text, W - indent) as string[]) {
      space(lh);
      font(bold, size);
      pdf.text(line, align === "center" ? X + W / 2 : align === "right" ? X + W : X + indent, y, { align });
      y += lh;
    }
  };

  write(doc.titulo, { bold: true, size: 12.5, align: "center" });
  y += 6;
  write(doc.lugarFecha, { align: "right" });
  y += 5;
  doc.destinatario.forEach((l, i) => write(l, { bold: i < 2 }));
  y += 4;
  write(`Asunto: ${doc.asunto}`, { bold: true });
  y += 4;
  write(doc.saludo);
  y += 3;
  // La firma nunca queda sola en una hoja: pasa junto con la última sección
  const last = doc.secciones[doc.secciones.length - 1];
  const FIRMA = 40;
  font();
  const lastHeight = 8 + (last.parrafos ?? []).reduce((h, p) => h + (pdf.splitTextToSize(p, W) as string[]).length * 5.3 + 1.8, 0);
  for (const s of doc.secciones) {
    space(s === last ? lastHeight + FIRMA : 16);
    write(s.titulo, { bold: true, size: 12 });
    y += 1.2;
    for (const p of s.parrafos ?? []) { write(p); y += 1.8; }
    for (const item of s.lista ?? []) {
      space(6);
      font();
      pdf.text("\u2022", X + 2, y);
      write(item, { indent: 7 });
      y += 1.4;
    }
    y += 2.6;
  }
  space(FIRMA);
  write(doc.firma[0]);
  y += 18;
  doc.firma.slice(2).forEach((l) => write(l));

  if (fotos.length) {
    pdf.addPage();
    y = TOP;
    write("ANEXO: FOTOGRAFÍAS", { bold: true, size: 13, align: "center" });
    y += 5;
    fotos.forEach((f, i) => {
      const k = Math.min(W / f.w, 100 / f.h);
      const w = f.w * k, h = f.h * k;
      space(h + 14);
      pdf.addImage(f.url, "JPEG", X + (W - w) / 2, y, w, h);
      y += h + 5;
      write(`Fotografía ${i + 1}${f.nota.trim() ? `. ${f.nota.trim()}` : ""}`, { size: 10.5, align: "center" });
      y += 6;
    });
  }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { pdf.setPage(i); font(false, 9.5); pdf.text(`Página ${i} de ${pages}`, X + W / 2, 286, { align: "center" }); }
  pdf.setProperties({ title: doc.asunto });
  return pdf.output("blob");
}

/** Reduce la foto para que el PDF no pese demasiado */
export async function leerFoto(file: File): Promise<Foto> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { id: `${Date.now()}-${Math.random()}`, url: c.toDataURL("image/jpeg", 0.8), w: c.width, h: c.height, nota: "" };
  } finally {
    URL.revokeObjectURL(src);
  }
}

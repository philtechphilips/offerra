import type { CvDocument } from "@/app/lib/cv";
import { CV_INK, CV_SOFT, PAGE, TEMPLATES, type CvTemplate, type TemplateId } from "@/app/lib/cvTemplates";

export function fileName(cv: CvDocument, suffix = "CV") {
    const clean = (s: string) => s.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_");
    return [clean(cv.full_name) || "My", clean(suffix)].filter(Boolean).join("_");
}

export function contactLine(cv: CvDocument) {
    return [cv.email, cv.phone, cv.location].filter(Boolean);
}

function save(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const fontCache = new Map<string, Promise<string>>();

/** The fonts cover Latin with every accent and dot (Ṣọlá, Ngọzi, Zoë) plus ₦ and €. */
function fontData(file: string) {
    let pending = fontCache.get(file);
    if (!pending) {
        pending = fetch(`/fonts/cv/${file}.ttf`)
            .then((r) => {
                if (!r.ok) throw new Error("The CV font didn’t load.");
                return r.arrayBuffer();
            })
            .then((buffer) => {
                const bytes = new Uint8Array(buffer);
                let binary = "";
                for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
                return btoa(binary);
            });
        fontCache.set(file, pending);
        pending.catch(() => fontCache.delete(file));
    }
    return pending;
}

async function newPdf(font: "sans" | "serif") {
    const [{ jsPDF }, regular, bold] = await Promise.all([import("jspdf"), fontData(`${font}-400`), fontData(`${font}-600`)]);
    const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
    doc.addFileToVFS("regular.ttf", regular);
    doc.addFont("regular.ttf", "CV", "normal");
    doc.addFileToVFS("bold.ttf", bold);
    doc.addFont("bold.ttf", "CV", "bold");
    doc.setFont("CV", "normal");
    return doc;
}

export async function cvPdf(cv: CvDocument, templateId: TemplateId) {
    const t: CvTemplate = TEMPLATES[templateId];
    const doc = await newPdf(t.font);
    const width = PAGE.width - t.margin * 2;
    const bottom = PAGE.height - t.margin;
    let y = t.margin;

    const style = (size: number, bold = false, color = CV_INK) => {
        doc.setFont("CV", bold ? "bold" : "normal");
        doc.setFontSize(size);
        doc.setTextColor(color);
    };
    const need = (height: number) => {
        if (y + height > bottom) {
            doc.addPage();
            y = t.margin;
        }
    };
    const lines = (text: string, w: number): string[] => doc.splitTextToSize(text, w);

    const paragraph = (text: string, opts: { size?: number; bold?: boolean; color?: string; indent?: number; leading?: number; center?: boolean } = {}) => {
        const { size = t.base, bold = false, color = CV_INK, indent = 0, leading = t.leading, center = false } = opts;
        style(size, bold, color);
        for (const line of lines(text, width - indent)) {
            need(leading);
            style(size, bold, color);
            if (center) doc.text(line, PAGE.width / 2, y + size, { align: "center" });
            else doc.text(line, t.margin + indent, y + size);
            y += leading;
        }
    };

    const heading = (title: string) => {
        y += t.sectionGap;
        need(t.heading + 10 + t.leading * 2);
        style(t.heading, true, t.accent);
        doc.text(title, t.margin, y + t.heading);
        y += t.heading + 5;
        doc.setDrawColor("#C9D2E6");
        doc.setLineWidth(0.6);
        doc.line(t.margin, y, PAGE.width - t.margin, y);
        y += 7;
    };

    const bullet = (text: string) => {
        style(t.base);
        const wrapped = lines(text, width - 13);
        need(Math.min(wrapped.length, 2) * t.leading);
        wrapped.forEach((line, i) => {
            need(t.leading);
            style(t.base);
            if (i === 0) doc.text("•", t.margin + 2, y + t.base);
            doc.text(line, t.margin + 13, y + t.base);
            y += t.leading;
        });
        y += 1.5;
    };

    /** A bold title on the left, dates on the right. */
    const titled = (left: string, right: string, sub?: string) => {
        need(t.leading * 3);
        style(t.base, false, CV_SOFT);
        const rightWidth = right ? doc.getTextWidth(right) + 12 : 0;
        style(t.base + 0.6, true);
        const wrapped = lines(left, width - rightWidth);
        wrapped.forEach((line, i) => {
            style(t.base + 0.6, true);
            doc.text(line, t.margin, y + t.base);
            if (i === 0 && right) {
                style(t.base, false, CV_SOFT);
                doc.text(right, PAGE.width - t.margin, y + t.base, { align: "right" });
            }
            y += t.leading;
        });
        if (sub) paragraph(sub, { color: CV_SOFT });
        y += 2;
    };

    // Header
    paragraph(cv.full_name || "Your name", { size: t.name_size, bold: true, leading: t.name_size * 1.25, center: t.centered });
    if (cv.current_title) paragraph(cv.current_title, { size: t.base + 1.5, color: t.accent, leading: t.leading + 2, center: t.centered });
    const contact = contactLine(cv).join("   ");
    if (contact) paragraph(contact, { color: CV_SOFT, center: t.centered });
    if (cv.links.length) {
        style(t.base, false, CV_SOFT);
        const gap = 14;
        const widths = cv.links.map((l) => doc.getTextWidth(l.value));
        const total = widths.reduce((a, b) => a + b, 0) + gap * (cv.links.length - 1);
        let x = t.centered && total <= width ? (PAGE.width - total) / 2 : t.margin;
        cv.links.forEach((link, i) => {
            if (x + widths[i] > PAGE.width - t.margin && x > t.margin) {
                x = t.margin;
                y += t.leading;
            }
            const href = /^https?:\/\//i.test(link.value) ? link.value : `https://${link.value}`;
            style(t.base, false, CV_SOFT);
            doc.textWithLink(link.value, x, y + t.base, { url: href });
            x += widths[i] + gap;
        });
        y += t.leading;
    }

    if (cv.summary) {
        heading("Summary");
        paragraph(cv.summary);
    }
    if (cv.work_experience.length) {
        heading("Experience");
        cv.work_experience.forEach((role, i) => {
            if (i) y += t.itemGap;
            titled(role.title || role.company, role.duration, role.title ? [role.company, role.location].filter(Boolean).join(", ") : role.location);
            role.bullets.forEach(bullet);
        });
    }
    if (cv.projects.length) {
        heading("Projects");
        cv.projects.forEach((p, i) => {
            if (i) y += t.itemGap * 0.7;
            titled(p.name, p.url);
            if (p.description) paragraph(p.description);
        });
    }
    if (cv.skills.length) {
        heading("Skills");
        paragraph(cv.skills.join(", "));
    }
    if (cv.education.length) {
        heading("Education");
        cv.education.forEach((e, i) => {
            if (i) y += t.itemGap * 0.6;
            titled(e.degree || e.institution, e.year, [e.degree ? e.institution : "", e.gpa ? `Grade: ${e.gpa}` : ""].filter(Boolean).join(", "));
        });
    }
    if (cv.certifications.length) {
        heading("Certifications");
        cv.certifications.forEach(bullet);
    }
    if (cv.languages.length) {
        heading("Languages");
        paragraph(cv.languages.join(", "));
    }
    cv.custom_sections.forEach((section) => {
        if (!section.content.trim()) return;
        heading(section.title || "More");
        sectionLines(section.content).forEach((line) => (line.bullet ? bullet(line.text) : paragraph(line.text)));
    });

    doc.setProperties({ title: `${cv.full_name} CV`, author: cv.full_name });
    return doc.output("blob");
}

export function sectionLines(content: string) {
    return content
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
            const bullet = /^(?:[•●▪\-–*+])\s+/.test(line);
            return { bullet, text: line.replace(/^(?:[•●▪\-–*+])\s+/, "").replace(/\*\*(.+?)\*\*/g, "$1") };
        });
}

export async function downloadCvPdf(cv: CvDocument, template: TemplateId, suffix?: string) {
    save(await cvPdf(cv, template), `${fileName(cv, suffix)}.pdf`);
}

/** A letter or proposal as a clean A4 page. */
export async function downloadLetterPdf(text: string, name: string) {
    const doc = await newPdf("serif");
    const margin = 72;
    const size = 11.5;
    const leading = 18;
    let y = margin;
    doc.setFontSize(size);
    doc.setTextColor(CV_INK);
    for (const paragraph of text.replace(/\r/g, "").split("\n")) {
        const wrapped: string[] = paragraph.trim() ? doc.splitTextToSize(paragraph, PAGE.width - margin * 2) : [""];
        for (const line of wrapped) {
            if (y + leading > PAGE.height - margin) {
                doc.addPage();
                y = margin;
            }
            if (line) doc.text(line, margin, y + size);
            y += line ? leading : leading * 0.6;
        }
    }
    save(doc.output("blob"), `${name}.pdf`);
}

export async function downloadCvWord(cv: CvDocument, templateId: TemplateId, suffix?: string) {
    const t = TEMPLATES[templateId];
    const { AlignmentType, BorderStyle, Document, ExternalHyperlink, LevelFormat, Packer, Paragraph, TabStopType, TextRun } = await import("docx");
    const font = t.font === "serif" ? "Georgia" : "Calibri";
    const half = (pt: number) => Math.round(pt * 2);
    const ink = CV_INK.slice(1);
    const soft = CV_SOFT.slice(1);
    const align = t.centered ? AlignmentType.CENTER : AlignmentType.LEFT;
    const right = Math.round((PAGE.width - t.margin * 2) * 20);

    const text = (value: string, o: { size?: number; bold?: boolean; color?: string } = {}) =>
        new TextRun({ text: value, font, size: half(o.size ?? t.base), bold: o.bold, color: o.color ?? ink });
    const heading = (title: string) =>
        new Paragraph({
            keepNext: true,
            spacing: { before: t.sectionGap * 20, after: 100 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 5, space: 3, color: "C9D2E6" } },
            children: [text(title, { size: t.heading, bold: true, color: t.accent.slice(1) })],
        });
    const bullet = (value: string) => new Paragraph({ numbering: { reference: "cv", level: 0 }, spacing: { after: 30 }, children: [text(value)] });
    const titled = (left: string, rightText: string, sub?: string) => [
        new Paragraph({
            keepNext: true,
            spacing: { before: t.itemGap * 14 },
            tabStops: [{ type: TabStopType.RIGHT, position: right }],
            children: [text(left, { size: t.base + 0.6, bold: true }), ...(rightText ? [text(`\t${rightText}`, { color: soft })] : [])],
        }),
        ...(sub ? [new Paragraph({ keepNext: true, spacing: { after: 40 }, children: [text(sub, { color: soft })] })] : []),
    ];

    const children = [
        new Paragraph({ alignment: align, children: [text(cv.full_name || "Your name", { size: t.name_size, bold: true })] }),
        ...(cv.current_title ? [new Paragraph({ alignment: align, spacing: { before: 40 }, children: [text(cv.current_title, { size: t.base + 1.5, color: t.accent.slice(1) })] })] : []),
        new Paragraph({ alignment: align, spacing: { before: 60 }, children: [text(contactLine(cv).join("   "), { color: soft })] }),
        ...(cv.links.length
            ? [
                  new Paragraph({
                      alignment: align,
                      children: cv.links.flatMap((l, i) => [
                          ...(i ? [text("   ")] : []),
                          new ExternalHyperlink({ link: /^https?:/i.test(l.value) ? l.value : `https://${l.value}`, children: [text(l.value, { color: soft })] }),
                      ]),
                  }),
              ]
            : []),
        ...(cv.summary ? [heading("Summary"), new Paragraph({ children: [text(cv.summary)] })] : []),
        ...(cv.work_experience.length
            ? [
                  heading("Experience"),
                  ...cv.work_experience.flatMap((r) => [
                      ...titled(r.title || r.company, r.duration, r.title ? [r.company, r.location].filter(Boolean).join(", ") : r.location),
                      ...r.bullets.map(bullet),
                  ]),
              ]
            : []),
        ...(cv.projects.length
            ? [heading("Projects"), ...cv.projects.flatMap((p) => [...titled(p.name, p.url), ...(p.description ? [new Paragraph({ children: [text(p.description)] })] : [])])]
            : []),
        ...(cv.skills.length ? [heading("Skills"), new Paragraph({ children: [text(cv.skills.join(", "))] })] : []),
        ...(cv.education.length
            ? [
                  heading("Education"),
                  ...cv.education.flatMap((e) =>
                      titled(e.degree || e.institution, e.year, [e.degree ? e.institution : "", e.gpa ? `Grade: ${e.gpa}` : ""].filter(Boolean).join(", "))
                  ),
              ]
            : []),
        ...(cv.certifications.length ? [heading("Certifications"), ...cv.certifications.map(bullet)] : []),
        ...(cv.languages.length ? [heading("Languages"), new Paragraph({ children: [text(cv.languages.join(", "))] })] : []),
        ...cv.custom_sections
            .filter((s) => s.content.trim())
            .flatMap((s) => [heading(s.title || "More"), ...sectionLines(s.content).map((l) => (l.bullet ? bullet(l.text) : new Paragraph({ children: [text(l.text)] })))]),
    ];

    const margin = Math.round(t.margin * 20);
    const doc = new Document({
        creator: cv.full_name,
        title: `${cv.full_name} CV`,
        numbering: { config: [{ reference: "cv", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 260, hanging: 220 } } } }] }] },
        sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: margin, bottom: margin, left: margin, right: margin } } }, children }],
    });
    save(await Packer.toBlob(doc), `${fileName(cv, suffix)}.docx`);
}

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";

/* Writes a document's fields onto the original PDF. The editor draws the same boxes with the same
   padding, line height and wrapping, so what someone signs is what they saw. */

export type Field = {
    id: string;
    type: "text" | "signature" | "date" | "checkbox" | "initials" | "drawing";
    /** The middle of the field, as a share of the page. */
    x: number;
    y: number;
    value: string;
    page: number;
    /** In PDF points. */
    width: number;
    height: number;
    fontSize: number;
    fontFamily: string;
    color: string;
    isBold: boolean;
    isItalic: boolean;
    owner_type?: "owner" | "guest";
};

export type Watermark = "DRAFT" | "CONFIDENTIAL" | null;

export const TEXT_PADDING = 4;
export const LINE_HEIGHT = 1.25;

type Face = { label: string; css: string; baseline: number; fallback: "sans" | "serif"; files: [string, string, string, string] };

export const FACES: Record<string, Face> = {
    Helvetica: { label: "Sans", css: "Helvetica, Arial, sans-serif", baseline: 0.97, fallback: "sans", files: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique] },
    "Times-Roman": { label: "Serif", css: '"Times New Roman", Times, serif', baseline: 0.96, fallback: "serif", files: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic] },
    Courier: { label: "Typewriter", css: '"Courier New", Courier, monospace', baseline: 0.89, fallback: "sans", files: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique] },
};

/** Letters the built-in PDF fonts can write. Anything else is set in the fallback, on screen and on paper. */
const WESTERN = /^[\x20-\x7e\xa0-\xff\u20ac\u2018-\u201e\u2022\u2026\u2013\u2014\u2122\s]*$/;
export const cssFont = (field: Pick<Field, "fontFamily" | "value">) => {
    const face = faceOf(field.fontFamily);
    return WESTERN.test(field.value) ? face.css : `"CV ${face.fallback === "serif" ? "Serif" : "Sans"}", ${face.css}`;
};

/** Older documents can name a font that's no longer offered. */
export const faceOf = (family?: string) => FACES[family ?? ""] ?? FACES.Helvetica;

/** The same field can be stored twice when an owner and a signer both saved it. */
export function uniqueFields(fields: Field[]) {
    return [...new Map(fields.map((f) => [f.id, f])).values()];
}

const isImage = (f: Field) => f.type === "signature" || f.type === "initials" || f.type === "drawing";
export const isFilled = (f: Field) => Boolean(f.value) && f.value !== "false";

export async function stamp(source: ArrayBuffer, fields: Field[], watermark: Watermark = null) {
    const pdf = await PDFDocument.load(source);
    pdf.registerFontkit(fontkit);
    const pages = pdf.getPages();
    const fonts = new Map<string, Promise<PDFFont>>();
    const embed = (key: string, load: () => Promise<PDFFont>) => {
        if (!fonts.has(key)) fonts.set(key, load());
        return fonts.get(key)!;
    };

    /** The built-in PDF fonts can't write letters like ṣ, ẹ or ₦, so those lines use a font that can. */
    async function fontFor(field: Field) {
        const face = faceOf(field.fontFamily);
        const name = face.files[(field.isBold ? 1 : 0) + (field.isItalic ? 2 : 0)];
        const standard = await embed(name, () => pdf.embedFont(name));
        try {
            standard.encodeText(field.value.replace(/\s+/g, " "));
            return standard;
        } catch {
            const file = `/fonts/cv/${face.fallback}-${field.isBold ? 600 : 400}.ttf`;
            return embed(file, async () => {
                const res = await fetch(file);
                if (!res.ok) throw new Error("A font didn’t load. Check your connection and try again.");
                return pdf.embedFont(await res.arrayBuffer(), { subset: true });
            });
        }
    }

    if (watermark) {
        const font = await embed(StandardFonts.HelveticaBold, () => pdf.embedFont(StandardFonts.HelveticaBold));
        for (const page of pages) {
            const view = viewOf(page);
            const size = (view.width * 0.8) / font.widthOfTextAtSize(watermark, 1);
            const run = font.widthOfTextAtSize(watermark, size) / 2;
            const [x, y] = view.at(view.width / 2 - run * Math.SQRT1_2, view.height / 2 + run * Math.SQRT1_2);
            page.drawText(watermark, { x, y, size, font, color: rgb(0.4, 0.44, 0.54), opacity: 0.16, rotate: degrees(view.angle + 45) });
        }
    }

    for (const field of uniqueFields(fields)) {
        if (!isFilled(field)) continue;
        const page = pages[field.page - 1];
        if (!page) continue;
        const view = viewOf(page);
        const left = field.x * view.width - field.width / 2;
        const top = field.y * view.height - field.height / 2;

        if (isImage(field)) {
            const image = /^data:image\/jpe?g/i.test(field.value) ? await pdf.embedJpg(field.value) : await pdf.embedPng(field.value);
            const fit = Math.min(field.width / image.width, field.height / image.height);
            const [w, h] = [image.width * fit, image.height * fit];
            const [x, y] = view.at(left + (field.width - w) / 2, top + (field.height + h) / 2);
            page.drawImage(image, { x, y, width: w, height: h, rotate: degrees(view.angle) });
        } else if (field.type === "checkbox") {
            const [x, y] = view.at(left, top + field.height);
            page.drawRectangle({ x, y, width: field.width, height: field.height, color: rgb(0.137, 0.314, 0.941), rotate: degrees(view.angle) });
            const tick: [number, number][] = [
                [0.25, 0.52],
                [0.43, 0.7],
                [0.76, 0.32],
            ];
            const side = Math.min(field.width, field.height);
            const points = tick.map(([u, v]) => view.at(left + (field.width - side) / 2 + u * side, top + (field.height - side) / 2 + v * side));
            for (let i = 0; i < 2; i++) {
                page.drawLine({ start: { x: points[i][0], y: points[i][1] }, end: { x: points[i + 1][0], y: points[i + 1][1] }, thickness: side * 0.1, color: rgb(1, 1, 1) });
            }
        } else {
            const font = await fontFor(field);
            const size = field.fontSize || 14;
            wrap(field.value, font, size, field.width - TEXT_PADDING * 2).forEach((line, i) => {
                if (!line) return;
                const [x, y] = view.at(left + TEXT_PADDING, top + TEXT_PADDING + size * (LINE_HEIGHT * i + faceOf(field.fontFamily).baseline));
                page.drawText(line, { x, y, size, font, color: hex(field.color), rotate: degrees(view.angle) });
            });
        }
    }

    return pdf.save();
}

/** Some scans are stored sideways and only turned when shown. `at` takes a point as it's seen, from the top left. */
function viewOf(page: PDFPage) {
    const box = page.getCropBox();
    const angle = ((page.getRotation().angle % 360) + 360) % 360;
    const sideways = angle % 180 !== 0;
    const at = (x: number, y: number): [number, number] => {
        if (angle === 90) return [box.x + y, box.y + x];
        if (angle === 180) return [box.x + box.width - x, box.y + y];
        if (angle === 270) return [box.x + box.width - y, box.y + box.height - x];
        return [box.x + x, box.y + box.height - y];
    };
    return { width: sideways ? box.height : box.width, height: sideways ? box.width : box.height, angle, at };
}

function wrap(text: string, font: PDFFont, size: number, width: number) {
    const fits = (s: string) => font.widthOfTextAtSize(s, size) <= width;
    return text.split(/\r?\n/).flatMap((paragraph) => {
        const lines: string[] = [];
        let line = "";
        for (const word of paragraph.replace(/\t/g, " ").split(" ")) {
            const next = line ? `${line} ${word}` : word;
            if (fits(next)) {
                line = next;
                continue;
            }
            if (line) lines.push(line);
            line = word;
            // A single word wider than the box breaks where it runs out of room.
            while (!fits(line) && line.length > 1) {
                let cut = line.length - 1;
                while (cut > 1 && !fits(line.slice(0, cut))) cut--;
                lines.push(line.slice(0, cut));
                line = line.slice(cut);
            }
        }
        lines.push(line);
        return lines;
    });
}

function hex(value?: string) {
    const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value ?? "");
    return match ? rgb(parseInt(match[1], 16) / 255, parseInt(match[2], 16) / 255, parseInt(match[3], 16) / 255) : rgb(0, 0, 0);
}

export function toBase64(bytes: Uint8Array) {
    let out = "";
    for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(out);
}

/** Cuts the empty space around a signature and turns any image a browser can open into a PNG. */
export async function tidySignature(source: string) {
    const image = new Image();
    image.src = source;
    await image.decode();
    const scale = Math.min(1, 1200 / image.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    let [x0, y0, x1, y1] = [width, height, -1, -1];
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const inked = data[i + 3] > 12 && (data[i] < 246 || data[i + 1] < 246 || data[i + 2] < 246);
            if (inked) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
            }
        }
    }
    if (x1 < 0) return canvas.toDataURL("image/png");
    const pad = 6;
    [x0, y0, x1, y1] = [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(width - 1, x1 + pad), Math.min(height - 1, y1 + pad)];
    const cut = document.createElement("canvas");
    cut.width = x1 - x0 + 1;
    cut.height = y1 - y0 + 1;
    cut.getContext("2d")!.drawImage(canvas, x0, y0, cut.width, cut.height, 0, 0, cut.width, cut.height);
    return cut.toDataURL("image/png");
}

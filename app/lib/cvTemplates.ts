/* One description of each CV template, used by the page on screen, the PDF and the Word file, so
   what people see is what they download. Every template is a single column of real text, because
   hiring systems misread columns, tables and text boxes. Sizes are in points on an A4 page. */

export type TemplateId = "modern" | "classic" | "compact";

export type CvTemplate = {
    id: TemplateId;
    name: string;
    font: "sans" | "serif";
    margin: number;
    base: number;
    leading: number;
    name_size: number;
    heading: number;
    centered: boolean;
    accent: string;
    sectionGap: number;
    itemGap: number;
};

export const TEMPLATES: Record<TemplateId, CvTemplate> = {
    modern: { id: "modern", name: "Modern", font: "sans", margin: 50, base: 10, leading: 15, name_size: 24, heading: 12, centered: false, accent: "#1B3FC7", sectionGap: 18, itemGap: 11 },
    classic: { id: "classic", name: "Classic", font: "serif", margin: 56, base: 11, leading: 15.5, name_size: 24, heading: 13, centered: true, accent: "#0E1A3C", sectionGap: 17, itemGap: 10 },
    compact: { id: "compact", name: "Compact", font: "sans", margin: 42, base: 9.2, leading: 13, name_size: 20, heading: 10.8, centered: false, accent: "#0E1A3C", sectionGap: 13, itemGap: 8 },
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
export const PAGE = { width: 595.28, height: 841.89 };
export const CV_INK = "#0E1A3C";
export const CV_SOFT = "#4A556F";

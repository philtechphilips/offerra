import * as pdfjs from "pdfjs-dist";

// The worker ships with the app, so opening a PDF never depends on another website being up.
pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export { pdfjs };
export type { PDFDocumentProxy } from "pdfjs-dist";

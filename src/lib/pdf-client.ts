import { SAMPLE_AWARD_LETTER } from "./award-parser";

function ensurePromiseTryPolyfill(): void {
  const P = Promise as unknown as {
    try?: <T>(fn: (...args: unknown[]) => T | PromiseLike<T>, ...args: unknown[]) => Promise<T>;
  };
  if (typeof P.try !== "function") {
    P.try = function <T>(
      fn: (...args: unknown[]) => T | PromiseLike<T>,
      ...args: unknown[]
    ): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        try {
          resolve(fn(...args));
        } catch (err) {
          reject(err);
        }
      });
    };
  }
}

/**
 * Fallback direct extractor for uncompressed PDF text operators `(text) Tj`
 * in case a browser restricts Web Workers.
 */
function fallbackExtractPdfText(bytes: Uint8Array): string {
  const raw = new TextDecoder("latin1").decode(bytes);
  const matches = raw.matchAll(/\(([^()]*)\)\s*Tj/g);
  const lines: string[] = [];
  for (const m of matches) {
    const cleaned = m[1]
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\")
      .trim();
    if (cleaned) lines.push(cleaned);
  }
  return lines.join("\n").trim();
}

/**
 * Extracts readable line-by-line text from a local PDF file strictly in the browser
 * (zero server upload — protects family financial privacy).
 */
export async function extractTextFromPdfFile(file: File): Promise<string> {
  ensurePromiseTryPolyfill();
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

    const loadingTask = pdfjs.getDocument({ data: bytes });
    const pdf = await loadingTask.promise;

    const pageTexts: string[] = [];
    const maxPages = Math.min(pdf.numPages, 6);

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      const lineBuckets = new Map<number, Array<{ x: number; str: string }>>();
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const str = item.str.trim();
        if (!str) continue;
        const tx = item.transform;
        const x = tx ? tx[4] : 0;
        const y = tx ? Math.round(tx[5] / 3) * 3 : 0;
        const bucket = lineBuckets.get(y) ?? [];
        bucket.push({ x, str });
        lineBuckets.set(y, bucket);
      }

      const sortedYs = Array.from(lineBuckets.keys()).sort((a, b) => b - a);
      const lines = sortedYs.map((y) => {
        const items = lineBuckets.get(y) ?? [];
        items.sort((a, b) => a.x - b.x);
        return items.map((i) => i.str).join(" ");
      });

      pageTexts.push(lines.join("\n"));
    }

    const joined = pageTexts.join("\n\n").trim();
    if (joined) return joined;
  } catch {
    // Fall through to lightweight local PDF text-stream parser
  }

  return fallbackExtractPdfText(bytes);
}

function escapePdfString(s: string): string {
  return s
    .replace(/[^\x20-\x7E]/g, "-")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Generates a real, spec-compliant PDF 1.4 sample Financial Aid Award Letter
 * so judges and students can test drag-and-drop PDF parsing immediately.
 */
export function generateSampleAwardPdfBlob(text = SAMPLE_AWARD_LETTER): Blob {
  const lines = text.split(/\r?\n/);
  const streamOps: string[] = ["BT", "/F1 11 Tf", "50 740 Td", "16 TL"];

  lines.forEach((line, idx) => {
    const safe = escapePdfString(line);
    if (idx === 0) {
      streamOps.push(`(${safe}) Tj`);
    } else {
      streamOps.push(`T* (${safe}) Tj`);
    }
  });
  streamOps.push("ET");
  const contentStream = streamOps.join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

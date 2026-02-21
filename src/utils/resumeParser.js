import mammoth from "mammoth";

async function parseTextFile(file) {
  return file.text();
}

async function parsePdfFile(file) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const pages = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(" ");
    pages.push(pageText);
  }
  return pages.join("\n");
}

async function parseDocFile(file) {
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value;
}

export async function extractResumeText(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const mime = file.type.toLowerCase();
  let parser = "plain";

  try {
    if (mime.includes("text") || extension === "txt") {
      parser = "text";
      const text = await parseTextFile(file);
      return { text, parser };
    }

    if (mime.includes("pdf") || extension === "pdf") {
      parser = "pdf";
      const text = await parsePdfFile(file);
      return { text, parser };
    }

    if (
      mime.includes("word") ||
      extension === "docx" ||
      extension === "doc"
    ) {
      parser = "word";
      const text = await parseDocFile(file);
      return { text, parser };
    }
  } catch (error) {
    return {
      text: "",
      parser,
      warning:
        "Unable to extract full text from this file. You can still save and manually paste text."
    };
  }

  return {
    text: "",
    parser,
    warning:
      "Unsupported resume format for extraction. Please upload TXT, PDF, DOC, or DOCX."
  };
}

export function inferApplicantProfile(fullName, text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const compact = text.replace(/\s+/g, " ");

  const email = compact.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || "";
  const phone =
    compact.match(
      /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?)\d{3}[\s-]?\d{4}/
    )?.[0] || "";
  const linkedin = compact.match(/https?:\/\/(www\.)?linkedin\.com\/[^\s)]+/i)?.[0] || "";
  const github = compact.match(/https?:\/\/(www\.)?github\.com\/[^\s)]+/i)?.[0] || "";

  const titleCandidates = [
    "software engineer",
    "developer",
    "data analyst",
    "product designer",
    "project manager",
    "qa engineer",
    "devops engineer",
    "technical recruiter"
  ];

  const lowered = compact.toLowerCase();
  const matchedTitle =
    titleCandidates.find((candidate) => lowered.includes(candidate)) || "";

  return {
    fullName: fullName || lines[0] || "",
    title: matchedTitle ? toTitleCase(matchedTitle) : "",
    email,
    phone,
    linkedin,
    github
  };
}

function toTitleCase(value) {
  return value
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

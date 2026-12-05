import { describe, expect, it } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildHtml } from "../src/cli.ts";
import { render } from "../src/index.ts";
import type { ResumeData } from "../src/types.ts";

const SAMPLE_RESUME: ResumeData = {
  basics: {
    name: "Jane Doe",
    label: "Staff Software Engineer",
    email: "jane.doe@example.com",
    phone: "+1 (555) 234-5678",
    summary: "Staff Engineer specializing in scalable backend systems.",
    location: {
      city: "Seattle",
      region: "WA",
    },
    profiles: [
      { network: "LinkedIn", url: "https://linkedin.com/in/janedoe" },
      { network: "GitHub", url: "https://github.com/janedoe" },
    ],
  },
  work: [
    {
      name: "Tech Corp",
      position: "Staff Engineer",
      startDate: "2020",
      endDate: "2026",
      description: "High volume data platform.",
      highlights: ["Led distributed systems architecture", "Mentored engineering teams"],
    },
  ],
  skills: [{ name: "Languages", keywords: ["TypeScript", "Python", "Rust"] }],
  education: [{ studyType: "B.Sc.", area: "Computer Science", institution: "UW" }],
};

describe("JSON Resume Theme Render", () => {
  it("renders web HTML with action links and clean header", () => {
    const html = render(SAMPLE_RESUME);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("Jane Doe - Staff Software Engineer");
    expect(html).toContain("Seattle, WA");
    expect(html).toContain("jane.doe@example.com");
    expect(html).toContain("https://linkedin.com/in/janedoe");
    expect(html).toContain("https://github.com/janedoe");
    expect(html).toContain("jane_doe_resume.pdf");
    expect(html).toContain("Tech Corp");
    expect(html).toContain("Staff Engineer");
    expect(html).toContain("Led distributed systems architecture");
    expect(html).toContain("TypeScript, Python, Rust");
    expect(html).toContain("B.Sc., Computer Science");
  });

  // Verifies that the single unified DOM includes both interactive action-links
  // (for screen view) and print-contact spans (for @media print view).
  it("renders header with phone and linkedin in print-contact class", () => {
    const html = render(SAMPLE_RESUME);

    expect(html).toContain("+1 (555) 234-5678");
    expect(html).toContain("linkedin.com/in/janedoe");
    expect(html).toContain('class="action-links"');
    expect(html).toContain('class="print-contact"');
  });

  it("renders pdf-mode and auto-fit script when is_pdf is enabled", () => {
    const html = render(SAMPLE_RESUME, { is_pdf: true, fitPages: 1 });
    expect(html).toContain('class="pdf-mode"');
    expect(html).toContain("function autoFit()");
    expect(html).toContain('var fitPages = "1"');
  });

  it("renders sample test resume fixture successfully", () => {
    const sampleFixture = JSON.parse(
      readFileSync(join(import.meta.dir, "fixtures", "sample_resume.json"), "utf-8"),
    );
    const htmlSample = render(sampleFixture, { is_pdf: true });
    expect(htmlSample).toContain("Jane Doe");
    expect(htmlSample).toContain("Acme Cloud Infrastructure");
  });

  it("respects asOfYear option for early career partitioning", () => {
    const resumeWithOldJob: ResumeData = {
      ...SAMPLE_RESUME,
      work: [
        {
          name: "Old Corp",
          position: "Developer",
          startDate: "2010",
          endDate: "2014",
        },
      ],
    };
    const html2026 = render(resumeWithOldJob, { asOfYear: 2026 });
    expect(html2026).toContain("Early Career History");
    expect(html2026).toContain("Developer, Old Corp");

    const html2015 = render(resumeWithOldJob, { asOfYear: 2015 });
    expect(html2015).toContain("Professional Experience");
    expect(html2015).not.toContain("Early Career History");
  });

  it("handles empty resume gracefully", () => {
    const html = render({});
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<title>Resume</title>");
  });

  it("builds an HTML file from JSON Resume", () => {
    const tmpDir = mkdtempSync(join(tmpdir(), "theme-test-"));
    const inputPath = join(tmpDir, "resume.json");
    Bun.write(inputPath, JSON.stringify(SAMPLE_RESUME));

    const outputPath = join(tmpDir, "custom.html");
    const result = buildHtml(inputPath, outputPath);
    expect(result).toBe(outputPath);
    expect(existsSync(outputPath)).toBeTrue();

    const content = readFileSync(outputPath, "utf-8");
    expect(content).toContain("Jane Doe");

    // Test default output path derivation
    const defaultResult = buildHtml(inputPath);
    expect(defaultResult).toBe(join(tmpDir, "jane_doe_resume.html"));
    expect(existsSync(defaultResult)).toBeTrue();

    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("throws a descriptive error when input JSON is malformed", () => {
    const tmpDir = mkdtempSync(join(tmpdir(), "theme-test-invalid-"));
    const inputPath = join(tmpDir, "invalid.json");
    Bun.write(inputPath, "{ invalid json ");

    try {
      expect(() => buildHtml(inputPath)).toThrow(/Failed to read or parse JSON Resume file/);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

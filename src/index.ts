// Import the standalone CJS build so bundling does not pull in Node's fs/path from Handlebars' default entry point.
import Handlebars from "handlebars/dist/cjs/handlebars.js";
import { prepareResume, registerHelpers } from "./helpers.ts";
import styleCss from "./style.css" with { type: "text" };
import templateSource from "./template.hbs" with { type: "text" };
import type { ResumeData, ThemeOptions } from "./types.ts";

const hbs = Handlebars.create();
registerHelpers(hbs);

const compiledTemplate = hbs.compile(templateSource);

/**
 * Default Puppeteer PDF rendering options for the resumed CLI.
 */
export const pdfRenderOptions = {
  format: "Letter",
  printBackground: true,
  preferCSSPageSize: true,
} as const;

/**
 * Renders a JSON Resume object to an HTML string.
 */
export function render(resume: ResumeData = {}, options: ThemeOptions = {}): string {
  const prepared = prepareResume(resume, options);
  const metaOptions = (resume.meta?.themeOptions || {}) as ThemeOptions;
  prepared.is_pdf = options.is_pdf ?? metaOptions.is_pdf ?? false;

  return compiledTemplate({
    ...prepared,
    css: styleCss,
  });
}

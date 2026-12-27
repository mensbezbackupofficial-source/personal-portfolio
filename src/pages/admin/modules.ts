import type { Config } from "./ContentManager";
export const projectsConfig: Config = { table: "projects", singular: "project", previewTable: "projects", fields: [
  { key: "title_en", label: "Title (English)", type: "text", required: true }, { key: "title_bn", label: "Title (Bangla)", type: "text" },
  { key: "summary_en", label: "Short description (English)", type: "textarea" }, { key: "summary_bn", label: "Short description (Bangla)", type: "textarea" },
  { key: "description_en", label: "Full description (English)", type: "textarea" }, { key: "description_bn", label: "Full description (Bangla)", type: "textarea" },
  { key: "type", label: "Project type", type: "select", options: ["Website", "Web application", "Desktop application", "Mobile application", "Game"] },
  { key: "status", label: "Status", type: "text", suggestions: ["Complete", "Running", "Planning", "Researching", "On Hold"] },
  { key: "role", label: "Your role", type: "text", suggestions: ["Founder"] },
  { key: "demo_url", label: "Demo URL", type: "url" }, { key: "github_url", label: "GitHub URL", type: "url" }] };

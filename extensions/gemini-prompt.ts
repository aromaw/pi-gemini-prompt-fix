import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const MODEL_ID_PATTERN = /gemini/i;

const OLD_PREAMBLE = "You are a coding assistant running inside pi, a coding agent harness.";
const NEW_PREAMBLE = "You are a coding assistant inside pi.";
const DOCS_DROP_PREFIXES = [
  "- When asked about: extensions (docs/extensions.md",
  "- Before implementing harness changes",
];

function rewriteSystemText(text: string): string {
  return text
    .replaceAll(OLD_PREAMBLE, NEW_PREAMBLE)
    .replace(/<docs>[\s\S]*?<\/docs>/g, (block) =>
      block
        .split("\n")
        .filter((line) => !DOCS_DROP_PREFIXES.some((prefix) => line.startsWith(prefix)))
        .join("\n"),
    );
}

export default function (pi: ExtensionAPI) {
  pi.on("context_with_system", (event, ctx) => {
    if (!MODEL_ID_PATTERN.test(ctx.model?.id ?? "")) return;

    let changed = false;
    const messages = event.messages.map((msg) => {
      if (msg.role !== "system") return msg;

      let msgChanged = false;
      let content = msg.content;
      if (typeof content === "string") {
        const next = rewriteSystemText(content);
        if (next !== content) {
          content = next;
          msgChanged = true;
        }
      } else if (Array.isArray(content)) {
        const nextContent = content.map((part) => {
          if (part.type !== "text") return part;
          const next = rewriteSystemText(part.text);
          if (next === part.text) return part;
          msgChanged = true;
          return { ...part, text: next };
        });
        if (msgChanged) content = nextContent;
      }

      let sections = msg.sections;
      if (sections) {
        let sectionsChanged = false;
        const nextSections = { ...sections };
        for (const key of ["preamble", "docs"] as const) {
          const val = nextSections[key];
          if (typeof val !== "string") continue;
          const next = rewriteSystemText(val);
          if (next !== val) {
            nextSections[key] = next;
            sectionsChanged = true;
          }
        }
        if (sectionsChanged) {
          sections = nextSections;
          msgChanged = true;
        }
      }

      if (!msgChanged) return msg;
      changed = true;
      return { ...msg, content, ...(sections ? { sections } : {}) };
    });

    if (changed) return { messages };
  });
}

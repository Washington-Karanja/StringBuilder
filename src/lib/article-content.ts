const markerColors = new Set(["primary", "emerald", "neutral"]);
const allowedTags = new Set(["p", "br", "strong", "ol", "ul", "li"]);
const blockedTags = new Set(["script", "style", "iframe", "object", "embed", "svg", "math"]);

function escapeText(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeHtmlText(value: string) {
  return value
    .replace(/&(?!#(?:x[\da-f]+|\d+);|(?:amp|lt|gt|quot|apos|nbsp);)/gi, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function sanitizeArticleHtml(html: string) {
  const tokens = html.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-z][^>]*>/gi) || [];
  const output: string[] = [];
  const openTags: string[] = [];
  const blockedStack: string[] = [];
  let cursor = 0;

  const appendText = (text: string) => {
    if (blockedStack.length === 0) output.push(escapeHtmlText(text));
  };

  for (const token of tokens) {
    const position = html.indexOf(token, cursor);
    appendText(html.slice(cursor, position));
    cursor = position + token.length;

    if (token.startsWith("<!--") || token.startsWith("<!")) continue;

    const match = token.match(/^<\s*(\/?)\s*([a-z][\w:-]*)\b([^>]*)>$/i);
    if (!match) {
      appendText(token);
      continue;
    }

    const closing = Boolean(match[1]);
    const originalName = match[2]?.toLowerCase();
    if (!originalName) continue;
    const sourceAttributes = match[3] ?? "";
    const name = originalName === "b" || originalName === "div" ? (originalName === "b" ? "strong" : "p") : originalName;

    if (blockedStack.length > 0) {
      if (blockedTags.has(originalName)) {
        if (closing) {
          const blockedIndex = blockedStack.lastIndexOf(originalName);
          if (blockedIndex >= 0) blockedStack.length = blockedIndex;
        } else if (!sourceAttributes.trimEnd().endsWith("/")) {
          blockedStack.push(originalName);
        }
      }
      continue;
    }

    if (blockedTags.has(originalName)) {
      if (!closing && !sourceAttributes.trimEnd().endsWith("/")) blockedStack.push(originalName);
      continue;
    }

    if (!allowedTags.has(name)) continue;

    if (closing) {
      const openIndex = openTags.lastIndexOf(name);
      if (openIndex < 0) continue;
      for (let index = openTags.length - 1; index >= openIndex; index -= 1) {
        const openTag = openTags[index];
        if (openTag) output.push(`</${openTag}>`);
      }
      openTags.length = openIndex;
      continue;
    }

    if (name === "br") {
      output.push("<br>");
      continue;
    }

    let attributes = "";
    if (name === "ol" || name === "ul") {
      const colorMatch = sourceAttributes.match(
        /\bdata-marker-color\s*=\s*(?:"(primary|emerald|neutral)"|'(primary|emerald|neutral)'|(primary|emerald|neutral)(?=\s|$))/i,
      );
      const color = colorMatch?.[1] || colorMatch?.[2] || colorMatch?.[3];
      if (color && markerColors.has(color.toLowerCase())) {
        attributes = ` data-marker-color="${color.toLowerCase()}"`;
      }
    }

    output.push(`<${name}${attributes}>`);
    openTags.push(name);
  }

  appendText(html.slice(cursor));
  for (let index = openTags.length - 1; index >= 0; index -= 1) {
    const openTag = openTags[index];
    if (openTag) output.push(`</${openTag}>`);
  }

  return output.join("");
}

export function isRichArticleContent(content: string) {
  return /<\/?(?:p|div|strong|b|ol|ul|li|br)\b/i.test(content);
}

export function articleContentToEditorHtml(content: string) {
  if (isRichArticleContent(content)) return sanitizeArticleHtml(content);

  return content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeText(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

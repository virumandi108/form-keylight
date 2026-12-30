// Wraps every word (or letter) of a heading in spans so each one can move on its own.
// The heading keeps its full text in aria-label, and the spans are hidden from screen readers.
export function splitText(el, letters = false) {
  const label = el.innerHTML
    .replace(/<br\s*\/?\s*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  el.setAttribute("aria-label", label);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  const spans = [];
  for (const node of textNodes) {
    const fragment = document.createDocumentFragment();
    const chunks = letters ? [...node.textContent] : node.textContent.split(/(\s+)/);
    for (const text of chunks) {
      if (!text.trim()) {
        fragment.appendChild(document.createTextNode(text));
        continue;
      }
      const span = document.createElement("span");
      span.className = letters ? "motion-letter" : "motion-word";
      span.setAttribute("aria-hidden", "true");
      if (letters) {
        span.textContent = text;
        spans.push(span);
      } else {
        // .motion-word clips, .motion-glyph moves inside it: the classic masked word reveal
        const glyph = document.createElement("span");
        glyph.className = "motion-glyph";
        glyph.textContent = text;
        span.appendChild(glyph);
        spans.push(glyph);
      }
      fragment.appendChild(span);
    }
    node.replaceWith(fragment);
  }
  return spans;
}

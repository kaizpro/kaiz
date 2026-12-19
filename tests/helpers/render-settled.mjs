import { prerenderToNodeStream } from "react-dom/static";

// Assertions here are about the settled content, not React's stream markers.
export async function renderSettled(node) {
  const { prelude } = await prerenderToNodeStream(node);
  prelude.setEncoding("utf8");
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html.replace(/<!--.*?-->/g, "");
}

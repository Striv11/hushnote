import { rake } from "./text/rake";

// Day 1 placeholder: the real UI lands on day 5. Proves the text pipeline runs in the browser.
const app = document.querySelector<HTMLDivElement>("#app");
if (app) {
  app.innerHTML =
    "<h1>hushnote</h1><p>Paste text to preview keyphrases.</p><textarea></textarea><ul></ul>";
  const ta = app.querySelector("textarea")!;
  const ul = app.querySelector("ul")!;
  ta.addEventListener("input", () => {
    ul.replaceChildren(
      ...rake(ta.value).map((k) =>
        Object.assign(document.createElement("li"), { textContent: k.phrase }),
      ),
    );
  });
}

import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [pluginRoot] = process.argv.slice(2);
if (!pluginRoot) {
  throw new Error("Usage: tsx scripts/halo-vite-plugin-parser-adapter.test.mts <plugin-root>");
}

const compilerRoot = path.join(pluginRoot, "src/template-compiler");
const { parseTemplate } = await import(pathToFileURL(path.join(compilerRoot, "parser.ts")).href);
const { generateTemplate } = await import(pathToFileURL(path.join(compilerRoot, "generator.ts")).href);

let passed = 0;

function roundTrip(name: string, source: string, inspect?: (ast: ReturnType<typeof parseTemplate>) => void) {
  const ast = parseTemplate(source);
  const generated = generateTemplate(ast);
  assert.equal(
    Buffer.from(generated, "utf8").compare(Buffer.from(source, "utf8")),
    0,
    name + ": generated output must be byte-identical to the input",
  );
  inspect?.(ast);
  passed += 1;
  console.log("PASS " + name);
}

function firstElement(ast: ReturnType<typeof parseTemplate>, expectedTag: string) {
  const node = ast.children[0];
  assert.equal(node?.type, "element");
  if (node?.type !== "element") throw new Error("Expected an element node");
  assert.equal(node.tagName, expectedTag);
  return node;
}

roundTrip(
  "script raw text with less-than and tag-looking strings",
  '<script>if (left < right) { const value = "<div data-x=\">\">"; }</script>',
  (ast) => {
    const script = firstElement(ast, "script");
    assert.equal(script.children.length, 1);
    assert.equal(script.children[0]?.type, "text");
  },
);

roundTrip(
  "script raw text containing closing tags for other elements",
  '<script>const html = "</div></style>"; const less = a < b;</script>',
  (ast) => {
    const script = firstElement(ast, "script");
    assert.equal(script.children.length, 1);
    assert.equal(script.children[0]?.type, "text");
  },
);

roundTrip(
  "uppercase script tag and whitespace before closing bracket",
  '<SCRIPT type="text/javascript">const x = "<b>";</ScRiPt   >',
  (ast) => {
    const script = firstElement(ast, "script");
    assert.equal(script.tagName, "script");
    assert.equal(script.children[0]?.type, "text");
  },
);

roundTrip(
  "style raw text with CSS selectors and HTML-like values",
  '<style>.card::before { content: "<tag>"; } @media (width < 20rem) { .x { color: red; } }</style>',
  (ast) => {
    const style = firstElement(ast, "style");
    assert.equal(style.children.length, 1);
    assert.equal(style.children[0]?.type, "text");
  },
);

roundTrip(
  "Thymeleaf comment with HTML and expression syntax",
  '<#-- preserve <div th:if="${ok}"> and [[${value}]] -->\n<div>body</div>',
  (ast) => {
    assert.equal(ast.children[0]?.type, "comment");
  },
);

roundTrip(
  "title and textarea RCDATA contents",
  "<title>Joe < Themes &amp; docs</title><textarea><strong>literal text</textarea>",
  (ast) => {
    const title = firstElement(ast, "title");
    const textarea = ast.children[1];
    assert.equal(title.children.length, 1);
    assert.equal(title.children[0]?.type, "text");
    assert.equal(textarea?.type, "element");
    if (textarea?.type === "element") {
      assert.equal(textarea.tagName, "textarea");
      assert.equal(textarea.children.length, 1);
      assert.equal(textarea.children[0]?.type, "text");
    }
  },
);

roundTrip(
  "legacy raw-text elements",
  "<iframe><b>fallback markup</b></iframe><xmp><i>literal</i></xmp><noembed><em>literal</em></noembed><noframes><b>literal</b></noframes><noscript><b>literal</b></noscript>",
  (ast) => {
    assert.equal(ast.children.length, 5);
    for (const node of ast.children) {
      assert.equal(node.type, "element");
      if (node.type === "element") {
        assert.equal(node.children.length, 1);
        assert.equal(node.children[0]?.type, "text");
      }
    }
  },
);

roundTrip(
  "all HTML5 void elements do not capture following siblings",
  '<div><area alt="a"><base href="/"><br><col><embed src="x"><hr><img src="x"><input><link href="x"><meta charset="utf-8"><param name="x"><source src="x"><track src="x"><wbr><p>after</p></div>',
  (ast) => {
    const container = firstElement(ast, "div");
    const expected = [
      "area", "base", "br", "col", "embed", "hr", "img",
      "input", "link", "meta", "param", "source", "track", "wbr", "p",
    ];
    assert.equal(container.children.length, expected.length);
    assert.deepEqual(
      container.children.map((node) => node.type === "element" ? node.tagName : node.type),
      expected,
    );
    for (const node of container.children.slice(0, 14)) {
      assert.equal(node.type, "element");
      if (node.type === "element") {
        assert.equal(node.rawCloseTag, null);
        assert.equal(node.children.length, 0);
      }
    }
  },
);

roundTrip(
  "unterminated Thymeleaf comment at EOF",
  '<#-- comment reaches EOF with <tag> and ${expression}',
  (ast) => {
    assert.equal(ast.children[0]?.type, "comment");
  },
);

roundTrip(
  "XML processing instruction",
  '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  (ast) => {
    assert.equal(ast.children[0]?.type, "text");
    if (ast.children[0]?.type === "text") {
      assert.ok(ast.children[0].value.startsWith("<?xml"));
    }
  },
);

roundTrip(
  "unterminated processing instruction at EOF",
  '<?xml version="1.0" data="unterminated"',
  (ast) => {
    assert.equal(ast.children[0]?.type, "text");
  },
);

roundTrip(
  "unclosed nested elements preserve all EOF children",
  "<div><section><span>unfinished content",
  (ast) => {
    const div = firstElement(ast, "div");
    assert.equal(div.rawCloseTag, null);
    const section = div.children[0];
    assert.equal(section?.type, "element");
    if (section?.type === "element") {
      assert.equal(section.rawCloseTag, null);
      const span = section.children[0];
      assert.equal(span?.type, "element");
      if (span?.type === "element") {
        assert.equal(span.rawCloseTag, null);
        assert.equal(span.children[0]?.type, "text");
      }
    }
  },
);

roundTrip("empty script and style elements", "<script></script><style></style>", (ast) => {
  assert.equal(firstElement(ast, "script").children.length, 0);
  assert.equal(ast.children[1]?.type, "element");
});

roundTrip(
  "ordinary HTML comments, doctype, attributes and self-closing elements",
  '<!doctype html>\n<html lang="zh-CN"><body><!-- normal --><img src="/a.png" /><p class="x">hello</p></body></html>',
);

roundTrip(
  "UTF-8 text and CRLF line endings",
  "<!doctype html>\r\n<div>中文内容</div>\r\n",
);

console.log("Parser adapter compatibility tests passed: " + passed + "/15");

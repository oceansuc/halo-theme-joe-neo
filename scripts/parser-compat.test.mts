import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [pluginRoot] = process.argv.slice(2);
if (!pluginRoot) {
  throw new Error("Usage: tsx scripts/parser-compat.test.mts <plugin-root>");
}

const compilerRoot = path.join(pluginRoot, "src/template-compiler");
const { parseTemplate } = await import(pathToFileURL(path.join(compilerRoot, "parser.ts")).href);
const { generateTemplate } = await import(pathToFileURL(path.join(compilerRoot, "generator.ts")).href);

let passed = 0;

function test(name: string, input: string, inspect?: (ast: ReturnType<typeof parseTemplate>) => void) {
  const ast = parseTemplate(input);
  assert.equal(generateTemplate(ast), input, name + ": parser/generator must preserve the exact source bytes");
  inspect?.(ast);
  passed += 1;
  console.log("PASS " + name);
}

test("script raw text", '<script>if (left < right) { value = "<tag>"; }</script>', (ast) => {
  const script = ast.children[0];
  assert.equal(script?.type, "element");
  if (script?.type === "element") {
    assert.equal(script.tagName, "script");
    assert.equal(script.children[0]?.type, "text");
  }
});

test("style raw text", '<style>.item::before { content: "<tag>"; }</style>', (ast) => {
  const style = ast.children[0];
  assert.equal(style?.type, "element");
  if (style?.type === "element") {
    assert.equal(style.tagName, "style");
    assert.equal(style.children[0]?.type, "text");
  }
});

test("Thymeleaf comment", '<#-- comment with < and > markers -->\n<div>body</div>', (ast) => {
  assert.equal(ast.children[0]?.type, "comment");
});

test("XML processing instruction", '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>', (ast) => {
  assert.equal(ast.children[0]?.type, "text");
  if (ast.children[0]?.type === "text") {
    assert.ok(ast.children[0].value.startsWith("<?xml"));
  }
});

test("nested unclosed elements preserve EOF children", "<div><span>unfinished content", (ast) => {
  const div = ast.children[0];
  assert.equal(div?.type, "element");
  if (div?.type === "element") {
    assert.equal(div.rawCloseTag, null);
    assert.equal(div.children[0]?.type, "element");
    const span = div.children[0];
    if (span?.type === "element") {
      assert.equal(span.rawCloseTag, null);
      assert.equal(span.children[0]?.type, "text");
    }
  }
});

test("ordinary HTML and attributes", '<!doctype html>\n<html lang="zh-CN"><body><img src="/a.png" /><p class="x">hello</p></body></html>');

test("ordinary HTML comments and mixed text", '<div><!-- normal comment --><span>one</span> two</div>');

console.log(`Parser compatibility tests passed: ${passed}/7`);

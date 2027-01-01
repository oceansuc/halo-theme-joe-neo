/**
 * 找出模板中非布尔设置的 ?: 默认值与 settings.yaml 不一致的地方。
 * 未写 ?: 的引用由构建后处理自动补上 settings.yaml 的默认值；这里只报告已显式写出但不一致的默认值。
 * 用法：node --experimental-strip-types scripts/check-value-defaults.ts；单元测试也会调用。
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { VALUE_DEFAULTS } from "../src/config/setting-defaults.ts";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? files(path)
      : /\.(astro|ts)$/.test(name)
        ? [path]
        : [];
  });
}

export interface Finding {
  file: string;
  key: string;
  issue: "missing" | "mismatch";
  found?: string;
}

/** 只检查真正决定页面效果的读取：输出到页面或参与比较的表达式。 */
export function findValueDefaultIssues(root = "src"): Finding[] {
  const issues: Finding[] = [];
  for (const file of files(root)) {
    if (file.endsWith("setting-defaults.ts")) continue;
    const source = readFileSync(file, "utf8");
    for (const [key, defaultValue] of Object.entries(VALUE_DEFAULTS)) {
      const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(
        `theme\\.config\\.${escapedKey}(?![\\w])(\\s*\\?:\\s*([^}\\)\\]|,;]+))?`,
        "g",
      );
      for (const match of source.matchAll(pattern)) {
        if (file.endsWith("theme-config.ts")) continue;
        const fallback = match[2]?.trim();
        if (!fallback) continue;
        const literal =
          /^'([^']*)'|^(-?\\d+(?:\\.\\d+)?)/.exec(fallback)?.slice(1).find((value) => value !== undefined) ??
          fallback;
        if (
          literal !== String(defaultValue) &&
          !/^theme\\.config|^\\(|^#/.test(fallback)
        ) {
          issues.push({ file, key, issue: "mismatch", found: fallback });
        }
      }
    }
  }
  return issues;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const issues = findValueDefaultIssues();
  for (const issue of issues) {
    console.log(
      `${issue.issue.padEnd(8)} ${issue.key.padEnd(30)} ${issue.file}${issue.found ? `  (${issue.found})` : ""}`,
    );
  }
  console.log(issues.length, "issue(s)");
}

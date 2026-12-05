import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const distDir = resolve("dist");

function collectHtmlFiles(dir) {
  const results = [];
  if (!existsSync(dir)) {
    return results;
  }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectHtmlFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      results.push(fullPath);
    }
  }
  return results;
}

if (!existsSync(distDir)) {
  console.error("ERREUR : le répertoire dist/ est introuvable.");
  process.exit(1);
}

const formsSkeleton = join(distDir, "__forms.html");
if (!existsSync(formsSkeleton)) {
  console.error("ERREUR : dist/__forms.html est manquant (Netlify Forms).");
  process.exit(1);
}

const forbiddenAdminDirs = [
  join(distDir, "admin"),
  join(distDir, "api", "admin"),
];
for (const adminDir of forbiddenAdminDirs) {
  const adminHtmlFiles = collectHtmlFiles(adminDir);
  if (adminHtmlFiles.length > 0) {
    console.error(
      `ERREUR : pages administratives pré-rendues détectées : ${adminHtmlFiles.join(", ")}`,
    );
    process.exit(1);
  }
}

const allDistHtml = collectHtmlFiles(distDir);
for (const htmlFile of allDistHtml) {
  if (htmlFile === formsSkeleton) {
    continue;
  }
  const content = readFileSync(htmlFile, "utf8");
  if (/\breact(-dom)?\b/i.test(content)) {
    console.error(`ERREUR : fuite React détectée dans ${htmlFile}`);
    process.exit(1);
  }
}

console.log(
  `verify:build OK — dist/__forms.html présent, 0 HTML statique sous /admin ou /api/admin, 0 fuite React (${allDistHtml.length} fichier(s) HTML vérifié(s)).`,
);

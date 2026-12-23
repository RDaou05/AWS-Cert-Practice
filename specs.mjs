import fs from "node:fs";
import { execFileSync } from "node:child_process";
for (let d of fs.readdirSync(".cache").filter((d) => /\d$/.test(d))) {
  let s = fs.readFileSync(".cache/" + d + "/" + d + ".md", "utf8"),
    url =
      s.match(
        /https:\/\/aws.amazon.com\/certification\/certified-[\w-]+\//,
      )?.[0] ||
      "https://aws.amazon.com/certification/certified-" +
        d
          .replace(/-\d+$/, "")
          .replace("machine-learning-engineer", "machine-learning-engineer") +
        "/";
  let p = ".cache/" + d + ".txt";
  if (!fs.existsSync(p)) {
    let html = execFileSync("curl", ["-Ls", url], { maxBuffer: 5000000 });
    fs.writeFileSync(
      p,
      html
        .toString()
        .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " "),
    );
  }
  console.log(
    d,
    fs
      .readFileSync(p, "utf8")
      .match(/.{0,10}(minutes|questions| USD|2026|2027).{0,12}/gi)
      ?.slice(0, 9)
      .join(" "),
  );
}

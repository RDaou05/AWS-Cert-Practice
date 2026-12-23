import fs from "node:fs";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
const get = async (folder, file) => {
  let p = ".cache/" + folder + "/" + file;
  fs.mkdirSync(".cache/" + folder, { recursive: true });
  if (!fs.existsSync(p))
    await promisify(execFile)("curl", [
      "-fsSL",
      "--retry",
      "2",
      "https://docs.aws.amazon.com/aws-certification/latest/" +
        folder +
        "/" +
        file,
      "-o",
      p,
    ]);
  return fs.readFileSync(p, "utf8");
};
let list = (await get("examguides", "aws-certification-exam-guides.md")).match(
  /(?<=\.\.\/)[a-z-]+\d+(?=\.(md|html))/g,
);
await Promise.all(
  [...new Set(list)].map(async (f) => {
    let m = await get(f, f + ".md");
    console.log(f, m.slice(0, 85));
    for (let [, path] of m.matchAll(/\]\(([\w-]+\.md)\)/g)) await get(f, path);
  }),
);

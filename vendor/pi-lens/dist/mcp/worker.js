#!/usr/bin/env node
import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  analyzeFile
} from "../chunk-ZVQUYCBU.js";
import "../chunk-BKJ6WZKP.js";
import "../chunk-2RQREVGO.js";
import "../chunk-T7KHGEJ5.js";
import "../chunk-7ORBRDFY.js";
import "../chunk-W2YHHNY3.js";
import "../chunk-OG3UCAHV.js";
import "../chunk-FD4LJQ6Y.js";
import "../chunk-HFIFEH46.js";
import "../chunk-QQGZY2BR.js";
import "../chunk-ALTHJUZO.js";
import "../chunk-S247BOH2.js";
import "../chunk-JGCBMCCS.js";
import "../chunk-NNDZ7DOP.js";
import "../chunk-Q32RJDYC.js";
import "../chunk-2YQ5LI7R.js";
import "../chunk-Y2LIOCA7.js";
import "../chunk-IO6P3NBP.js";
import "../chunk-W2JPGW7Q.js";
import "../chunk-3MED75HT.js";
import "../chunk-PKLB2XJL.js";
import "../chunk-EXHSWN3P.js";
import "../chunk-35UJUF27.js";
import "../chunk-XIMYZ3JA.js";
import "../chunk-YIEHUKX2.js";
import "../chunk-J7VNGHLN.js";
import "../chunk-AB26NAHA.js";
import "../chunk-5HVDD7IA.js";
import "../chunk-B2QO7GHY.js";
import "../chunk-5W3R6LFT.js";
import "../chunk-S7KUDW73.js";
import "../chunk-KSQJBGRO.js";
import "../chunk-H6DNTQ4V.js";
import "../chunk-4GLSO2EM.js";
import "../chunk-Z54ZSOBZ.js";
import "../chunk-2DWNYVUN.js";
import "../chunk-6HWVI6MI.js";
import "../chunk-HMXWZUQW.js";
import "../chunk-MET776XM.js";
import "../chunk-BQ72NQQM.js";
import "../chunk-BYIEU4E4.js";
import "../chunk-NAACKIKT.js";
import "../chunk-6MDWNZ7E.js";
import "../chunk-2APSZHHI.js";
import "../chunk-62PIU4TO.js";
import "../chunk-2BEMIWEW.js";
import "../chunk-IJYGIDF4.js";
import "../chunk-YOMLAKU6.js";
import "../chunk-T2D2WWP6.js";
import "../chunk-25CAONWT.js";
import "../chunk-WWZLT6AM.js";
import "../chunk-DKXIUGNA.js";
import "../chunk-LDPY22FS.js";
import "../chunk-HOWHAKXO.js";
import "../chunk-WJ7GY5WJ.js";
import "../chunk-WA6U2URH.js";
import "../chunk-TABDCX35.js";
import "../chunk-TQWRH25U.js";
import "../chunk-UYXV5NIS.js";
import "../chunk-M3QGXGY4.js";
import "../chunk-GIK6VUCY.js";
import "../chunk-QYF5S6P6.js";
import "../chunk-N2U644ZW.js";
import "../chunk-SL4G67AP.js";
import "../chunk-DLGJYQML.js";
import "../chunk-CIA7X2PZ.js";
import {
  setProjectTrustState
} from "../chunk-EKQDQPX6.js";
import {
  logExtension
} from "../chunk-P7EV5ISR.js";
import "../chunk-S26LC76R.js";
import "../chunk-HUWW77QY.js";
import "../chunk-LJDODBBZ.js";
import "../chunk-NHHS5T52.js";
import "../chunk-6MWX2J5H.js";
import "../chunk-NXL4FFQQ.js";

// dist/mcp/worker.js
function arg(name) {
  const prefix = `--${name}=`;
  const found = process.argv.find((value) => value.startsWith(prefix));
  return found ? found.slice(prefix.length) : void 0;
}
async function main() {
  setProjectTrustState("trusted");
  logExtension({
    subsystem: "project-trust",
    level: "debug",
    message: "mcp-worker: workspace trust belongs to the MCP client; pi trust not consulted"
  });
  const file = arg("file");
  const cwd = arg("cwd") ?? process.cwd();
  if (!file) {
    process.stderr.write("worker: --file is required\n");
    process.exit(2);
  }
  let flags;
  const flagsRaw = arg("flags");
  if (flagsRaw) {
    try {
      flags = JSON.parse(flagsRaw);
    } catch {
      process.stderr.write("worker: --flags must be valid JSON\n");
      process.exit(2);
    }
  }
  const result = await analyzeFile(file, cwd, { flags });
  process.stdout.write(JSON.stringify(result), () => process.exit(0));
}
main().catch((err) => {
  process.stderr.write(`worker failed: ${err.message}
`);
  process.exit(1);
});

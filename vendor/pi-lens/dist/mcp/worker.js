#!/usr/bin/env node
import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  analyzeFile
} from "../chunk-HKFYIZ4O.js";
import "../chunk-L6WNUDAZ.js";
import "../chunk-RDAIYEHP.js";
import "../chunk-UTV6BWYE.js";
import "../chunk-HETVFG6I.js";
import "../chunk-EAJWHARK.js";
import "../chunk-IYNYWVMK.js";
import "../chunk-E7TTPNRG.js";
import "../chunk-IJ7FNMFP.js";
import "../chunk-V4C4Q33F.js";
import "../chunk-344B5DVS.js";
import "../chunk-RLTTYWQN.js";
import "../chunk-O7GSB5TT.js";
import "../chunk-SRJUGMA6.js";
import "../chunk-MMR6OKPH.js";
import "../chunk-2PWZ7TYM.js";
import "../chunk-PYFNMDMA.js";
import "../chunk-L2YKUB2B.js";
import "../chunk-3MED75HT.js";
import "../chunk-PKLB2XJL.js";
import "../chunk-EQ5NALIN.js";
import "../chunk-3KE66V2T.js";
import "../chunk-XFZZQLEZ.js";
import "../chunk-XIMYZ3JA.js";
import {
  initLSPConfig
} from "../chunk-OJIZ64FD.js";
import "../chunk-GUV42MXY.js";
import "../chunk-5YQNMUHO.js";
import "../chunk-5W3R6LFT.js";
import "../chunk-I5D3QZCJ.js";
import "../chunk-BHKPQ2ND.js";
import "../chunk-4A2SGAXD.js";
import "../chunk-OTLFVD4R.js";
import "../chunk-Z54ZSOBZ.js";
import "../chunk-JQOW35GN.js";
import "../chunk-6HWVI6MI.js";
import "../chunk-GLIUVMXI.js";
import "../chunk-6JUR6LMP.js";
import "../chunk-AWY7VRWZ.js";
import "../chunk-C35YUZM3.js";
import "../chunk-T4Q2PZN6.js";
import "../chunk-S52RCR54.js";
import "../chunk-2APSZHHI.js";
import "../chunk-JN5MSHJ3.js";
import "../chunk-CIA7X2PZ.js";
import "../chunk-2BEMIWEW.js";
import "../chunk-IJYGIDF4.js";
import "../chunk-4DQA2IHL.js";
import "../chunk-VOLD4JAH.js";
import "../chunk-IORE4LYE.js";
import "../chunk-Z2ENTKOI.js";
import "../chunk-O7DDJSJ7.js";
import "../chunk-2WJRTKUF.js";
import "../chunk-AZ6PKBA7.js";
import "../chunk-27ODEKUK.js";
import "../chunk-X4K37U5L.js";
import "../chunk-UKK4JQ53.js";
import "../chunk-TQWRH25U.js";
import {
  settleRegistryWritesBeforeExit
} from "../chunk-ORZ3NNEW.js";
import "../chunk-JSJFQQEO.js";
import "../chunk-QYF5S6P6.js";
import "../chunk-KIXC64GU.js";
import "../chunk-HZ3ZUZS5.js";
import "../chunk-ZSIX3SVW.js";
import {
  setProjectTrustState
} from "../chunk-ERFG4EMH.js";
import {
  logExtension
} from "../chunk-YTQRWSZF.js";
import "../chunk-S26LC76R.js";
import "../chunk-Y7RZIGUK.js";
import "../chunk-LJDODBBZ.js";
import "../chunk-DZ6JBREH.js";
import "../chunk-MNZQVSCT.js";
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
  try {
    await initLSPConfig(cwd);
  } catch (err) {
    logExtension({
      subsystem: "lsp-config",
      level: "warn",
      message: `mcp-worker: initLSPConfig failed for ${cwd}: ${String(err)}`
    });
  }
  const result = await analyzeFile(file, cwd, { flags });
  if (!await settleRegistryWritesBeforeExit())
    process.stderr.write("worker: registry writes still pending at exit; this worker's instances.json entry may outlive it\n");
  process.stdout.write(JSON.stringify(result), () => process.exit(0));
}
main().catch((err) => {
  process.stderr.write(`worker failed: ${err.message}
`);
  process.exit(1);
});

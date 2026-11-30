const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const rootDir = path.resolve(__dirname, "..");
const localElectron = path.join(rootDir, "alimama-helper", "node_modules", "electron");
const sharedDesktopElectron = path.join(rootDir, "desktop", "node_modules", "electron");
const electronPkg = fs.existsSync(localElectron) ? localElectron : sharedDesktopElectron;
const electronPath = require(electronPkg);

const child = spawn(electronPath, ["alimama-helper", ...process.argv.slice(2)], {
  cwd: rootDir,
  stdio: "inherit"
});

child.on("error", (error) => {
  console.error("Failed to start Alimama Helper:", error.message);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

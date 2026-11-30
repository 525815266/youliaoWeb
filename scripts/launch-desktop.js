const path = require("node:path");
const { spawn } = require("node:child_process");

const rootDir = path.resolve(__dirname, "..");
const electronPath = require(path.join(rootDir, "desktop", "node_modules", "electron"));

const child = spawn(electronPath, ["desktop", ...process.argv.slice(2)], {
  cwd: rootDir,
  stdio: "inherit"
});

child.on("error", (error) => {
  console.error("Failed to start YouChat Desktop:", error.message);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

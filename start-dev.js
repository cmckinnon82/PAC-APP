const { spawn } = require("child_process");

process.env.CI = "1";
process.env.EXPO_PACKAGER_PROXY_URL = `https://${process.env.REPLIT_DEV_DOMAIN}`;
process.env.REACT_NATIVE_PACKAGER_HOSTNAME = process.env.REPLIT_DEV_DOMAIN;

const expo = spawn("npx", ["expo", "start"], {
  stdio: "inherit",
  env: process.env,
});

expo.on("close", (code) => {
  process.exit(code);
});

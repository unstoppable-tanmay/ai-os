// background-service/auto-launch.js
import AutoLaunch from "auto-launch";
import path from "path";

console.log(path.join(__dirname, "./service.ts"));

const serviceAutoLauncher = new AutoLaunch({
  name: "MyBackgroundService",
  path: path.join(__dirname, "./service.ts"),
});

serviceAutoLauncher.enable().then(() => {
  console.log("Background service set to run at login");
});

export {};

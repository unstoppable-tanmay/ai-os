import { Service } from "node-windows";
import path from "path";

console.log(path.join(__dirname, `daemon/h.js`));

// Create a new service object
const svc = new Service({
  name: "Hello World",
  description: "The nodejs.org example web server.",
  script: path.join(__dirname, `daemon/h.js`),
});

// Listen for the "install" event, which indicates the
// process is available as a service.
svc.on("install", function () {
  svc.start();
});

svc.on("uninstall", function () {
  console.log("Uninstall complete.");
  console.log("The service exists: ", svc.uninstall());
});

svc.install();

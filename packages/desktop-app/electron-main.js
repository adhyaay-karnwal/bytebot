const path = require("path");
const { app, BrowserWindow, nativeTheme } = require("electron");
const { spawn } = require("child_process");
const waitOn = require("wait-on");
const treeKill = require("tree-kill");

const services = [];
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

function spawnService(label, args, options = {}) {
  const spawnOptions = {
    cwd: options.cwd,
    env: { ...process.env, ...options.env },
    stdio: "inherit",
    shell: false,
  };

  const child = spawn(npmCommand, args, spawnOptions);

  child.on("exit", (code, signal) => {
    console.log(`[${label}] exited with code ${code} signal ${signal ?? ""}`);
  });

  services.push({ label, child });
  return child;
}

async function bootServices() {
  const packagesRoot = path.resolve(__dirname, "..", "");

  spawnService("bytebotd", ["run", "start:dev"], {
    cwd: path.join(packagesRoot, "bytebotd"),
  });

  spawnService("bytebot-agent", ["run", "start:dev"], {
    cwd: path.join(packagesRoot, "bytebot-agent"),
  });

  spawnService("bytebot-ui", ["run", "dev"], {
    cwd: path.join(packagesRoot, "bytebot-ui"),
    env: {
      BYTEBOT_AGENT_BASE_URL:
        process.env.BYTEBOT_AGENT_BASE_URL || "http://localhost:9991",
      BYTEBOT_DESKTOP_VNC_URL:
        process.env.BYTEBOT_DESKTOP_VNC_URL || "http://localhost:9990",
    },
  });

  await waitOn({
    resources: [process.env.BYTEBOT_UI_WAIT || "tcp:9992"],
    timeout: 120000,
    verbose: true,
  });
}

function createWindow() {
  nativeTheme.themeSource = "dark";

  const windowOptions = {
    width: 1360,
    height: 820,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: "#05040b",
    titleBarStyle: "hiddenInset",
    transparent: process.platform !== "win32",
    frame: process.platform === "win32",
    vibrancy: process.platform === "darwin" ? "under-window" : undefined,
    visualEffectState: process.platform === "darwin" ? "active" : undefined,
    webPreferences: {
      contextIsolation: true,
    },
  };

  const win = new BrowserWindow(windowOptions);

  if (process.platform === "darwin") {
    win.setTrafficLightPosition({ x: 16, y: 16 });
  } else {
    win.setMenuBarVisibility(false);
  }

  const startUrl = process.env.BYTEBOT_UI_URL || "http://localhost:9992";
  win.loadURL(startUrl);
}

function shutdownServices() {
  services.forEach(({ child, label }) => {
    if (!child || child.killed) {
      return;
    }

    try {
      treeKill(child.pid, (error) => {
        if (error) {
          console.error(`Failed to terminate ${label}:`, error);
        }
      });
    } catch (error) {
      console.error(`Failed to terminate ${label}:`, error);
    }
  });
}

app.on("before-quit", () => {
  shutdownServices();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady()
  .then(async () => {
    try {
      await bootServices();
      createWindow();
    } catch (error) {
      console.error("Failed to boot desktop services:", error);
      app.quit();
    }
  })
  .catch((error) => {
    console.error("Bytebot desktop failed to start:", error);
    app.quit();
  });

process.on("SIGINT", () => {
  shutdownServices();
  process.exit(0);
});

process.on("SIGTERM", () => {
  shutdownServices();
  process.exit(0);
});

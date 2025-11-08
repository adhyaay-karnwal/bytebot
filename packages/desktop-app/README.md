# Bytebot Desktop App

This package wraps the Bytebot services in a native Electron shell so you can run agents directly on your macOS or Windows machine. When the app launches it automatically starts the daemon, agent, and UI, then opens a translucent overlay window that points at `http://localhost:9992`.

## Getting started

1. Install dependencies for the core services the first time you clone the repo:
   ```bash
   cd packages/bytebotd && npm install
   cd ../bytebot-agent && npm install
   cd ../bytebot-ui && npm install
   cd ../desktop-app && npm install
   ```
2. Start the desktop overlay:
   ```bash
   npm start
   ```
3. Close the Electron window to stop all background services. The process manager automatically cleans up any spawned child processes.

### Environment variables

The desktop app respects the following optional environment variables:

- `BYTEBOT_UI_URL` – Override the URL loaded in the Electron window (defaults to `http://localhost:9992`).
- `BYTEBOT_UI_WAIT` – Custom `wait-on` resource string (defaults to `tcp:9992`).
- `BYTEBOT_AGENT_BASE_URL` – Proxied URL for API requests from the UI (defaults to `http://localhost:9991`).
- `BYTEBOT_DESKTOP_VNC_URL` – URL for the VNC proxy (defaults to `http://localhost:9990`).

Set them before running `npm start` if you need to customise ports.

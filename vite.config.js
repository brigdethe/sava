import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { liveTunePlugin } from './dev/live-tune-plugin.js';

export default defineConfig({ plugins: [react(), liveTunePlugin()], server: { allowedHosts: [".trycloudflare.com", "sue-unprocessed-morton.ngrok-free.dev"] } });

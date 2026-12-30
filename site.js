import { boot } from "./runtime/index.js";
import * as actions from "./site-actions.js";

const statusEl = document.getElementById("assistant-status");

async function start() {
  try {
    const siteBase = new URL(".", location.href).href.replace(/\/$/, "");

    await boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: `${siteBase}/runtime/sandbox-worker.js`,
      manifestUrl: `${siteBase}/agent-manifest.json`,
      actions: {
        inspect_agent_manifest: actions.inspect_agent_manifest,
        calculate_trust_score: actions.calculate_trust_score,
        get_call_graph: actions.get_call_graph,
        quarantine_agent: actions.quarantine_agent,
      },
    });

    if (statusEl) {
      statusEl.textContent = "Assistant connected. Open AI model settings to enter your API key (Otari, OpenRouter, or OpenAI).";
    }
  } catch (err) {
    console.error("[TrustBridge] Failed to boot runtime:", err);
    if (statusEl) {
      statusEl.textContent = `Could not mount assistant: ${err.message}`;
    }
  }
}

start();
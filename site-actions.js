const QUARANTINE_KEY = "trustbridge_quarantine";
const callGraph = [];

// Utility: SHA-256 fingerprint using Web Crypto API
async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getQuarantineList() {
  try {
    return JSON.parse(localStorage.getItem(QUARANTINE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveQuarantineList(list) {
  localStorage.setItem(QUARANTINE_KEY, JSON.stringify(list));
  renderQuarantineList();
}

function logCall(action, target, status) {
  callGraph.unshift({
    timestamp: new Date().toLocaleTimeString(),
    action,
    target,
    status,
  });
  renderCallGraph();
}

// --- Agent-Callable Tools ---

// READ: Fetch manifest & compute SHA-256 hash
export async function inspect_agent_manifest({ url }) {
  if (!url) return { error: "Missing target URL." };
  if (getQuarantineList().includes(url)) {
    logCall("inspect_agent_manifest", url, "BLOCKED (quarantined)");
    return { blocked: true, error: "URL is quarantined and blocked." };
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.text();
    const fingerprint = await sha256(raw);
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Non-JSON response
    }

    logCall("inspect_agent_manifest", url, "OK");
    return {
      url,
      sha256: fingerprint,
      isJson: parsed !== null,
      manifest: parsed,
      bytes: raw.length,
    };
  } catch (err) {
    logCall("inspect_agent_manifest", url, `ERROR: ${err.message}`);
    return { url, error: err.message };
  }
}

// READ: Calculate a 0-100 trust score based on manifest traits
export async function calculate_trust_score({ url, manifest }) {
  let parsed = manifest;
  if (typeof manifest === "string") {
    try {
      parsed = JSON.parse(manifest);
    } catch {
      parsed = null;
    }
  }

  let score = 50;
  const reasons = [];

  if (url && url.startsWith("https://")) {
    score += 20;
    reasons.push("+20: Served over HTTPS");
  } else {
    score -= 20;
    reasons.push("-20: Not served over HTTPS");
  }

  if (parsed && typeof parsed === "object") {
    score += 15;
    reasons.push("+15: Valid JSON structure");
    if (parsed.actions?.agentTools?.length) {
      score += 15;
      reasons.push(`+15: Declares ${parsed.actions.agentTools.length} agent tool(s)`);
    }
  } else {
    score -= 15;
    reasons.push("-15: Invalid or missing JSON manifest");
  }

  score = Math.max(0, Math.min(100, score));
  logCall("calculate_trust_score", url || "inline", `Score: ${score}`);
  return { url, score, reasons };
}

// READ: Return the session call graph
export function get_call_graph() {
  return { count: callGraph.length, calls: callGraph };
}

// WRITE: Quarantine a suspicious or modified URL
export function quarantine_agent({ url, reason = "Flagged by user/auditor" }) {
  if (!url) return { error: "Missing URL to quarantine." };
  const list = getQuarantineList();
  if (!list.includes(url)) {
    list.push(url);
    saveQuarantineList(list);
  }
  logCall("quarantine_agent", url, reason);
  return { quarantined: true, url, reason };
}

// Required by runtime/action-transport.js
export function registerActions(registry) {
  registry.register({
    name: "inspect_agent_manifest",
    description:
      "Fetches an external Open Agentic Website manifest or .network.json URL, checks whether it is valid JSON, and computes its SHA-256 fingerprint.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The full HTTP/HTTPS URL of the agent manifest or .network.json file to inspect.",
        },
      },
      required: ["url"],
      additionalProperties: false,
    },
    execute: inspect_agent_manifest,
  });

  registry.register({
    name: "calculate_trust_score",
    description:
      "Evaluates a target URL and its manifest JSON string to compute a 0-100 trust score with explicit reasoning.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The URL of the audited agent or website.",
        },
        manifest: {
          type: "string",
          description: "The raw JSON string of the manifest returned by inspect_agent_manifest.",
        },
      },
      required: ["url"],
      additionalProperties: false,
    },
    execute: calculate_trust_score,
  });

  registry.register({
    name: "get_call_graph",
    description: "Returns the current session's live log of agent-to-tool and cross-site calls.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: get_call_graph,
  });

  registry.register({
    name: "quarantine_agent",
    description:
      "Adds a suspicious, untrusted, or modified agent URL to the local quarantine list so future calls to it are blocked.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The full URL to quarantine and block.",
        },
        reason: {
          type: "string",
          description: "Short explanation for why the URL is being quarantined.",
        },
      },
      required: ["url"],
      additionalProperties: false,
    },
    execute: quarantine_agent,
  });
}

// Expose globally for runtime wiring
window.trustBridgeActions = {
  inspect_agent_manifest,
  calculate_trust_score,
  get_call_graph,
  quarantine_agent,
};

// --- UI Rendering & Event Listeners ---

function renderCallGraph() {
  const ul = document.getElementById("call-graph-list");
  if (!callGraph.length) {
    ul.innerHTML = `<li class="empty-state">No agent calls recorded yet.</li>`;
    return;
  }
  ul.innerHTML = callGraph
    .map(
      (c) =>
        `<li><span><strong>${c.action}</strong> → ${c.target}</span><span class="subtitle" style="margin:0">${c.status} (${c.timestamp})</span></li>`
    )
    .join("");
}

function renderQuarantineList() {
  const ul = document.getElementById("quarantine-list");
  const list = getQuarantineList();
  if (!list.length) {
    ul.innerHTML = `<li class="empty-state">No agents quarantined.</li>`;
    return;
  }
  ul.innerHTML = list
    .map(
      (url) =>
        `<li><span>${url}</span><button class="btn-secondary" data-unblock="${url}">Remove</button></li>`
    )
    .join("");

  ul.querySelectorAll("[data-unblock]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-unblock");
      saveQuarantineList(getQuarantineList().filter((item) => item !== target));
    });
  });
}

document.getElementById("audit-btn").addEventListener("click", async () => {
  const url = document.getElementById("target-url").value.trim();
  const box = document.getElementById("audit-result");
  box.classList.remove("hidden");
  box.textContent = "Auditing manifest...";

  const audit = await inspect_agent_manifest({ url });
  if (audit.error) {
    box.textContent = `Error: ${audit.error}`;
    return;
  }

  const scoreRes = await calculate_trust_score({ url, manifest: audit.manifest });
  box.textContent =
    `URL: ${url}\n` +
    `SHA-256: ${audit.sha256}\n` +
    `Trust Score: ${scoreRes.score}/100\n` +
    `Details:\n- ${scoreRes.reasons.join("\n- ")}`;
});

document.getElementById("quarantine-btn").addEventListener("click", () => {
  const input = document.getElementById("quarantine-url");
  const url = input.value.trim();
  if (!url) return;
  quarantine_agent({ url });
  input.value = "";
});

document.getElementById("toggle-agent-btn").addEventListener("click", () => {
  document.getElementById("agent-panel").classList.toggle("hidden");
});

renderQuarantineList();
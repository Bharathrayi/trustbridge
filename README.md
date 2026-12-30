\# TrustBridge — Open Agentic Web Auditor



\*\*Live Site:\*\* https://bharathrayi.github.io/trustbridge/  

\*\*Manifest:\*\* https://bharathrayi.github.io/trustbridge/agent-manifest.json  

\*\*Network File:\*\* https://bharathrayi.github.io/trustbridge/trustbridge.network.json  

\*\*Conformance Status:\*\* `PASS` (Stage 1 — `S1–S2`, `M1–M5`, `L1`, `N1–N12`, `F1`, `R1`, `P1`, `P3`, `P5`, `P6`)



TrustBridge is a browser-based discovery auditor, call-graph inspector, and local quarantine tool built for the \*\*Open Agentic Web\*\*. Everything runs client-side with zero backend servers—visitors inspect external agent manifests, compute trust scores, monitor agent-to-tool calls in real time, and quarantine suspicious URLs directly in the browser.



\---



\## Key Features



1\. \*\*Discovery Auditor\*\*

&#x20;  - Fetches any Open Agentic Website `agent-manifest.json` or `.network.json` URL.

&#x20;  - Validates JSON structure and computes a client-side \*\*SHA-256 fingerprint\*\* using the Web Crypto API.

2\. \*\*Trust Scoring\*\*

&#x20;  - Computes a `0–100` trust score with explicit reasoning based on HTTPS transport, valid JSON schema structure, and declared agent tools.

3\. \*\*Live Call-Graph Inspector\*\*

&#x20;  - Logs every agent-to-tool call (`timestamp`, `action`, `target`, `status`) during the current session.

4\. \*\*Local Quarantine Controls\*\*

&#x20;  - Persists blocked URLs in `localStorage` (`trustbridge\_quarantine`) and prevents subsequent tool calls to quarantined endpoints.

5\. \*\*Embedded Browser Agent Assistant\*\*

&#x20;  - Connects directly to an Open Agentic Web multi-agent network using BYOK (Bring Your Own Key) via \*\*Otari\*\*, \*\*OpenRouter\*\*, \*\*Groq\*\*, \*\*Google AI Studio\*\*, \*\*OpenAI\*\*, or \*\*Anthropic\*\*.

&#x20;  - Visitor API keys stay in the browser and are sent only to the configured model router (`https://api.otari.ai/api/v1` by default).



\---



\## Agent Network Architecture



\- \*\*Front Agent:\*\* `trustbridge\_auditor`

\- \*\*Sub-Agents:\*\* `manifest\_scanner`, `quarantine\_manager`

\- \*\*Website Actions (`site-actions.js`):\*\*

&#x20; - `inspect\_agent\_manifest` — Fetches a target manifest URL, validates JSON, and computes its SHA-256 hash.

&#x20; - `calculate\_trust\_score` — Scores a target URL and manifest JSON string (`0–100`) with reasoning.

&#x20; - `get\_call\_graph` — Returns the session's live call log.

&#x20; - `quarantine\_agent` — Adds a suspicious or modified URL to the local quarantine list.



\---



\## Project Structure



```text

trustbridge/

├── index.html                  # Auditor UI \& browser runtime mount

├── style.css                   # Styling

├── site.js                     # Boots runtime with subpath-safe originUrl \& sandboxWorkerUrl

├── site-actions.js             # ActionRegistry schemas, tool logic \& UI handlers

├── agent-manifest.json         # Published Open Agentic Web manifest

├── trustbridge.network.json    # Resolved 3-agent network definition

├── trustbridge.hocon           # Source HOCON network definition

├── agent-mcp.json              # MCP metadata

├── bridge/                     # Runtime bridge files

├── runtime/                    # Reference browser runtime \& sandbox worker

└── .well-known/                # Well-known discovery files


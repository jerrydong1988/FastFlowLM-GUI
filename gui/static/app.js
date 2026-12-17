const installEl = document.querySelector("#install");
const modelsEl = document.querySelector("#models");
const filterEl = document.querySelector("#filter");
const pullLog = document.querySelector("#pull-log");
const serveLog = document.querySelector("#serve-log");
const psEl = document.querySelector("#ps");
const pullPreview = document.querySelector("#pull-preview");
const servePreview = document.querySelector("#serve-preview");
const pullCancel = document.querySelector("#pull-cancel");
const serveStop = document.querySelector("#serve-stop");

const badgesEl = document.querySelector("#status-badges");
const versionEl = document.querySelector("#status-version");
const pathEl = document.querySelector("#status-path");
const npuEl = document.querySelector("#status-npu");
const serverEl = document.querySelector("#status-server");
const validateButton = document.querySelector("#validate");
const validateOut = document.querySelector("#validate-out");

let installed = false;
let timer = null;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  }[ch]));
}

async function api(path, options) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.error || response.statusText);
    error.payload = payload;
    throw error;
  }
  return payload;
}

function badge(ok, yes, no) {
  return `<span class="badge ${ok ? "ok" : "bad"}">${ok ? yes : no}</span>`;
}

function renderStatus(data) {
  installed = Boolean(data.installed);
  const server = data.server || {};
  const npu = data.npu || {};
  const version = data.version ? `flm ${data.version}` : (installed ? "version unavailable" : "not installed");
  badgesEl.innerHTML = `${badge(installed, "flm installed", "flm not installed")}${badge(server.running, "server running", "server stopped")}<span class="badge wait">NPU workload not assumed</span>`;
  versionEl.textContent = version;
  pathEl.textContent = data.flm_path ? `Executable: ${data.flm_path}` : "No flm executable was found on PATH.";
  npuEl.textContent = npu.detail || "";
  serverEl.textContent = server.running
    ? `This page started ${server.display}`
    : "This page has not left an flm serve process running.";
  validateButton.disabled = !installed;
  installEl.hidden = installed;
  if (!installed && data.install) {
    const steps = (data.install.steps || []).map((step) => `<li>${escapeHtml(step)}</li>`).join("");
    const msi = escapeHtml(data.install.msi_url || "");
    installEl.innerHTML = `
      <h2>Install flm</h2>
      <p>${escapeHtml(data.install.summary || "")}</p>
      <p><a href="${msi}">${msi}</a></p>
      <ol>${steps}</ol>
      <p class="muted">Documented in ${escapeHtml(data.install.doc || "")}. Until flm is installed, this page will not query the NPU.</p>
    `;
  }
  serveStop.disabled = !server.running;
}

function renderModels(data) {
  if (!installed) {
    modelsEl.innerHTML = `<p class="muted">Install flm before listing models.</p>`;
    return;
  }
  if (data.format !== "json") {
    modelsEl.innerHTML = `<p class="error">flm list did not return JSON (exit ${data.exit_code}).</p><pre class="log"></pre>`;
    modelsEl.querySelector("pre").textContent = data.text || "";
    return;
  }
  if (!data.models.length) {
    modelsEl.innerHTML = `<p class="muted">No models for this filter. Pull a tag such as llama3.2:1b. Nothing downloads until you start it.</p>`;
    return;
  }
  const rows = data.models.map((model) => {
    const state = model.installed === true ? "installed" : model.installed === false ? "not installed" : "unknown";
    const extra = Object.entries(model.extra || {}).slice(0, 4).map(([key, value]) => `${key}: ${value}`).join(" · ");
    const remove = model.installed
      ? `<button type="button" data-remove="${escapeHtml(model.name)}">Remove</button>`
      : "";
    return `<tr><td><code>${escapeHtml(model.name)}</code><div class="muted">${escapeHtml(extra)}</div></td><td>${escapeHtml(state)}</td><td>${remove}</td></tr>`;
  }).join("");
  modelsEl.innerHTML = `<table><thead><tr><th>Tag</th><th>State</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
  modelsEl.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => onRemove(button.dataset.remove));
  });
}

function renderJobs(jobs) {
  const pull = jobs.find((job) => job.kind === "pull");
  const serve = jobs.find((job) => job.kind === "serve");
  pullCancel.disabled = !(pull && pull.running);
  if (pull) {
    pullLog.textContent = `${pull.display}\n${pull.running ? "running" : `exit ${pull.returncode}`}\n${pull.output || ""}`;
  }
  if (serve) {
    serveStop.disabled = !serve.running;
    serveLog.textContent = `${serve.display}\n${serve.running ? "running" : `exit ${serve.returncode}`}\n${serve.output || ""}`;
  }
}

async function refresh() {
  try {
    const status = await api("/api/status");
    renderStatus(status);
    if (status.installed) {
      const models = await api(`/api/models?filter=${encodeURIComponent(filterEl.value)}`);
      renderModels(models);
    } else {
      renderModels({ format: "json", models: [] });
    }
    const jobs = await api("/api/jobs");
    renderJobs(jobs.jobs || []);
    const ps = await api("/api/ps");
    psEl.textContent = ps.ps_error
      ? ps.ps_error
      : (typeof ps.ps === "string" ? ps.ps : JSON.stringify(ps.ps, null, 2));
  } catch (error) {
    badgesEl.textContent = error.message;
  }
}

async function onValidate() {
  validateOut.textContent = "Running flm validate --json …";
  try {
    const result = await api("/api/validate", { method: "POST", body: "{}" });
    validateOut.textContent = `${result.npu.detail}\n\n${result.output || ""}`;
  } catch (error) {
    validateOut.textContent = error.message;
  }
}

async function onRemove(tag) {
  if (!window.confirm(`Remove ${tag} from local model storage?`)) return;
  try {
    const result = await api("/api/remove", { method: "POST", body: JSON.stringify({ tag }) });
    pullLog.textContent = `${result.display}\nexit ${result.exit_code}\n${result.output || ""}`;
    await refresh();
  } catch (error) {
    pullLog.textContent = error.message;
  }
}

function previewPull() {
  const tag = document.querySelector("#pull-tag").value.trim() || "<tag>";
  const bits = ["flm pull", tag];
  if (document.querySelector("#pull-force").checked) bits.push("--force");
  if (document.querySelector("#pull-modelscope").checked) bits.push("--modelscope 1");
  pullPreview.textContent = bits.join(" ");
}

function previewServe() {
  const tag = document.querySelector("#serve-tag").value.trim() || "<tag>";
  const port = document.querySelector("#serve-port").value || "52625";
  servePreview.textContent = `flm serve ${tag} --host 127.0.0.1 --port ${port}`;
}

document.querySelector("#pull-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = {
    tag: document.querySelector("#pull-tag").value.trim(),
    force: document.querySelector("#pull-force").checked,
    modelscope: document.querySelector("#pull-modelscope").checked,
  };
  try {
    const result = await api("/api/pull", { method: "POST", body: JSON.stringify(body) });
    pullLog.textContent = `${result.job.display}\nstarted`;
    await refresh();
  } catch (error) {
    pullLog.textContent = error.message;
  }
});

document.querySelector("#serve-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = {
    tag: document.querySelector("#serve-tag").value.trim(),
    port: Number(document.querySelector("#serve-port").value),
    host: "127.0.0.1",
  };
  try {
    const result = await api("/api/serve", { method: "POST", body: JSON.stringify(body) });
    serveLog.textContent = `${result.job.display}\nstarted`;
    await refresh();
  } catch (error) {
    serveLog.textContent = error.message;
  }
});

pullCancel.addEventListener("click", async () => {
  try {
    const result = await api("/api/stop", { method: "POST", body: JSON.stringify({ target: "pull" }) });
    pullLog.textContent = result.detail;
    await refresh();
  } catch (error) {
    pullLog.textContent = error.message;
  }
});

serveStop.addEventListener("click", async () => {
  try {
    const result = await api("/api/stop", { method: "POST", body: JSON.stringify({ target: "serve" }) });
    serveLog.textContent = result.detail;
    await refresh();
  } catch (error) {
    serveLog.textContent = error.message;
  }
});

validateButton.addEventListener("click", onValidate);
document.querySelector("#refresh").addEventListener("click", refresh);
filterEl.addEventListener("change", refresh);
["#pull-tag", "#pull-force", "#pull-modelscope"].forEach((selector) => {
  document.querySelector(selector).addEventListener("input", previewPull);
});
["#serve-tag", "#serve-port"].forEach((selector) => {
  document.querySelector(selector).addEventListener("input", previewServe);
});

previewPull();
previewServe();
refresh();
timer = window.setInterval(refresh, 4000);
window.addEventListener("beforeunload", () => window.clearInterval(timer));

#!/usr/bin/env python3
"""Local management UI for the FastFlowLM flm CLI.

The page only starts flm. It does not link the NPU engine and it does not
download model weights unless you use Pull.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

GUI_DIR = Path(__file__).resolve().parent
STATIC_DIR = GUI_DIR / "static"
DEFAULT_PORT = 52625
GUI_HOST = "127.0.0.1"
GUI_PORT = 8765
OUTPUT_LIMIT = 100_000
BODY_LIMIT = 64_000
TAG_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$")
FILTERS = ("all", "installed", "not-installed")
LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}
MSI_URL = "https://github.com/ROCm/FastFlowLM/releases/latest/download/flm-setup.msi"
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
CREATE_NEW_PROCESS_GROUP = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)


class ApiError(Exception):
    def __init__(self, status: int, message: str, extra: dict[str, Any] | None = None) -> None:
        super().__init__(message)
        self.status = status
        self.message = message
        self.extra = extra or {}


def install_info() -> dict[str, Any]:
    return {
        "summary": "flm is not on PATH. Install the Windows package, then open a new terminal.",
        "msi_url": MSI_URL,
        "doc": "docs/docs/install_win.md",
        "steps": [
            "Download flm-setup.msi from the latest GitHub release.",
            "Run the installer. If SmartScreen appears, choose More info, then Run anyway.",
            "Silent install from the download folder: .\\flm-setup.msi /qn",
            "Install AMD NPU driver 32.0.203.311 or newer (Task Manager → Performance → NPU).",
            "Open a new PowerShell window so flm is on PATH, then refresh this page.",
        ],
    }


def npu_unchecked(detail: str) -> dict[str, Any]:
    return {"checked": False, "running": False, "stack_ok": None, "detail": detail}


def find_flm() -> str | None:
    override = os.environ.get("FLM_BIN", "").strip()
    if override:
        return override if Path(override).is_file() else None
    from shutil import which

    return which("flm")


def command_head(executable: str) -> list[str]:
    lower = executable.lower()
    if lower.endswith((".cmd", ".bat")):
        comspec = os.environ.get("COMSPEC", "cmd.exe")
        return [comspec, "/d", "/c", executable]
    return [executable]


def validate_tag(tag: Any) -> str:
    if not isinstance(tag, str) or TAG_RE.fullmatch(tag) is None:
        raise ApiError(400, "Model tag must look like llama3.2:1b (letters, digits, . _ : -).")
    return tag


def validate_port(value: Any, default: int = DEFAULT_PORT) -> int:
    if value is None:
        return default
    if isinstance(value, bool) or not isinstance(value, int):
        raise ApiError(400, "Port must be an integer from 1 to 65535.")
    if value < 1 or value > 65535:
        raise ApiError(400, "Port must be an integer from 1 to 65535.")
    return value


def validate_host(value: Any) -> str:
    if value is None:
        return "127.0.0.1"
    if not isinstance(value, str) or value not in LOOPBACK_HOSTS:
        raise ApiError(400, "Server host must be 127.0.0.1, localhost, or ::1.")
    return "127.0.0.1" if value == "localhost" else value


def display_command(argv: list[str]) -> str:
    shown = argv[:]
    if len(shown) >= 4 and shown[1:3] == ["/d", "/c"]:
        shown = ["flm", *shown[4:]]
    elif shown:
        shown[0] = "flm"
    return " ".join(shown)


def build_argv(executable: str, args: list[str]) -> list[str]:
    return [*command_head(executable), *args]


def hidden_flags(new_group: bool = False) -> int:
    if os.name != "nt":
        return 0
    flags = CREATE_NO_WINDOW
    if new_group:
        flags |= CREATE_NEW_PROCESS_GROUP
    return flags


def terminate_process(proc: subprocess.Popen[bytes]) -> None:
    if proc.poll() is not None:
        return
    if os.name == "nt":
        # flm serve waits until its process exits. End the process tree this page started.
        subprocess.run(
            ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
            capture_output=True,
            creationflags=CREATE_NO_WINDOW,
            check=False,
        )
    else:
        proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=5)


def run_flm(executable: str, args: list[str], timeout: float, quiet_update: bool) -> tuple[int, str]:
    env = os.environ.copy()
    if quiet_update:
        env["FLM_DISABLE_UPDATE_CHECK"] = "1"
    proc = subprocess.Popen(
        build_argv(executable, args),
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        env=env,
        creationflags=hidden_flags(False),
    )
    try:
        output, _ = proc.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        terminate_process(proc)
        output, _ = proc.communicate()
        text = decode_output(output) + "\n[timed out]\n"
        return 124, text[-OUTPUT_LIMIT:]
    return proc.returncode if proc.returncode is not None else 1, decode_output(output)[-OUTPUT_LIMIT:]


def decode_output(data: bytes | None) -> str:
    return (data or b"").decode("utf-8", errors="replace")


def parse_json_output(text: str) -> Any | None:
    raw = text.strip()
    if not raw:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}")
        if start >= 0 and end > start:
            try:
                return json.loads(raw[start : end + 1])
            except json.JSONDecodeError:
                return None
    return None


def normalize_models(payload: Any) -> list[dict[str, Any]] | None:
    if isinstance(payload, dict) and isinstance(payload.get("models"), list):
        items = payload["models"]
    elif isinstance(payload, list):
        items = payload
    else:
        return None
    models: list[dict[str, Any]] = []
    for item in items:
        if isinstance(item, str):
            models.append({"name": item, "installed": None})
            continue
        if not isinstance(item, dict):
            continue
        name = item.get("name") or item.get("tag") or item.get("model") or ""
        installed = item.get("installed")
        extra = {
            key: value
            for key, value in item.items()
            if key not in {"name", "installed"} and isinstance(value, (str, int, float, bool))
        }
        models.append(
            {
                "name": str(name),
                "installed": installed if isinstance(installed, bool) else None,
                "extra": extra,
            }
        )
    return models


@dataclass
class Job:
    id: str
    kind: str
    display: str
    started: float
    tag: str
    port: int | None = None
    host: str | None = None
    output: str = ""
    returncode: int | None = None
    process: subprocess.Popen[bytes] | None = field(default=None, repr=False)

    def snapshot(self) -> dict[str, Any]:
        running = self.process is not None and self.returncode is None and self.process.poll() is None
        return {
            "id": self.id,
            "kind": self.kind,
            "display": self.display,
            "tag": self.tag,
            "port": self.port,
            "host": self.host,
            "started": self.started,
            "running": running,
            "returncode": self.returncode,
            "output": self.output[-8000:],
        }


class GuiState:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.jobs: dict[str, Job] = {}
        self.pull_id: str | None = None
        self.serve_id: str | None = None
        self._seq = 0

    def require_flm(self) -> str:
        path = find_flm()
        if path is None:
            raise ApiError(
                409,
                "flm is not installed, so this action was not run.",
                {"installed": False, "npu": npu_unchecked("flm is not installed, so the NPU was not queried."), "install": install_info()},
            )
        return path

    def _new_id(self) -> str:
        self._seq += 1
        return f"job-{self._seq}"

    def _active(self, job_id: str | None) -> Job | None:
        if job_id is None:
            return None
        job = self.jobs.get(job_id)
        if job is None or job.returncode is not None:
            return None
        if job.process is not None and job.process.poll() is not None:
            return None
        return job

    def start_job(self, kind: str, executable: str, args: list[str], tag: str, port: int | None, host: str | None) -> Job:
        with self.lock:
            if kind == "pull" and self._active(self.pull_id) is not None:
                raise ApiError(409, "A download is already running.")
            if kind == "serve" and self._active(self.serve_id) is not None:
                raise ApiError(409, "A server started by this page is already running.")
            job_id = self._new_id()
            argv = build_argv(executable, args)
            proc = subprocess.Popen(
                argv,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                creationflags=hidden_flags(new_group=True),
            )
            job = Job(
                id=job_id,
                kind=kind,
                display=display_command(argv),
                started=time.time(),
                tag=tag,
                port=port,
                host=host,
                process=proc,
            )
            self.jobs[job_id] = job
            if kind == "pull":
                self.pull_id = job_id
            elif kind == "serve":
                self.serve_id = job_id
        thread = threading.Thread(target=self._read_job, args=(job,), name=f"flm-{job.id}", daemon=True)
        thread.start()
        return job

    def _read_job(self, job: Job) -> None:
        proc = job.process
        if proc is None or proc.stdout is None:
            return
        while True:
            chunk = proc.stdout.read(4096)
            if chunk == b"":
                break
            text = decode_output(chunk)
            with self.lock:
                job.output = (job.output + text)[-OUTPUT_LIMIT:]
        code = proc.wait()
        with self.lock:
            job.returncode = code
            if self.pull_id == job.id:
                self.pull_id = None
            if self.serve_id == job.id:
                self.serve_id = None

    def job_snapshot(self, job_id: str) -> dict[str, Any] | None:
        with self.lock:
            job = self.jobs.get(job_id)
            return None if job is None else job.snapshot()

    def jobs_snapshot(self) -> list[dict[str, Any]]:
        with self.lock:
            jobs = list(self.jobs.values())
        jobs.sort(key=lambda item: item.started, reverse=True)
        return [job.snapshot() for job in jobs[:20]]

    def serve_snapshot(self) -> dict[str, Any] | None:
        with self.lock:
            job = self._active(self.serve_id)
            if job is None and self.serve_id is not None:
                job = self.jobs.get(self.serve_id)
            return None if job is None else job.snapshot()

    def stop_kind(self, kind: str) -> dict[str, Any]:
        with self.lock:
            job_id = self.serve_id if kind == "serve" else self.pull_id
            job = self.jobs.get(job_id) if job_id else None
            proc = job.process if job else None
        if job is None or proc is None or job.returncode is not None or proc.poll() is not None:
            return {"stopped": False, "detail": f"No {kind} process started by this page is running."}
        terminate_process(proc)
        return {"stopped": True, "id": job.id, "detail": f"Stopped the {kind} process started by this page."}

    def stop_all(self) -> None:
        self.stop_kind("serve")
        self.stop_kind("pull")


def status_payload(state: GuiState) -> dict[str, Any]:
    path = find_flm()
    serve = state.serve_snapshot()
    server = {
        "running": bool(serve and serve["running"]),
        "pid": None,
        "tag": serve["tag"] if serve else None,
        "port": serve["port"] if serve else None,
        "host": serve["host"] if serve else None,
        "display": serve["display"] if serve else None,
        "returncode": serve["returncode"] if serve else None,
    }
    if path is None:
        return {
            "installed": False,
            "flm_path": None,
            "version": None,
            "version_error": None,
            "npu": npu_unchecked("flm is not installed, so the NPU was not queried."),
            "install": install_info(),
            "server": server,
            "note": "This page does not claim the NPU is running.",
        }
    code, output = run_flm(path, ["version", "--json"], timeout=20, quiet_update=True)
    parsed = parse_json_output(output)
    version = None
    if isinstance(parsed, dict):
        version = parsed.get("version")
    return {
        "installed": True,
        "flm_path": path,
        "version": version,
        "version_raw": output.strip()[:2000],
        "version_exit_code": code,
        "version_error": None if code == 0 else "flm version failed.",
        "npu": npu_unchecked("NPU stack has not been checked. Use Check NPU to run flm validate."),
        "install": install_info(),
        "server": server,
        "note": "flm is installed. A server process is running only when this page started flm serve and that process is still alive.",
    }


def list_models(state: GuiState, list_filter: str) -> dict[str, Any]:
    if list_filter not in FILTERS:
        raise ApiError(400, "Filter must be all, installed, or not-installed.")
    path = state.require_flm()
    code, output = run_flm(path, ["list", "--json", "--filter", list_filter], timeout=90, quiet_update=True)
    parsed = parse_json_output(output)
    models = normalize_models(parsed) if parsed is not None else None
    return {
        "ok": code == 0,
        "exit_code": code,
        "filter": list_filter,
        "format": "json" if models is not None else "text",
        "models": models or [],
        "text": output if models is None else "",
    }


def read_ps(state: GuiState) -> dict[str, Any]:
    serve = state.serve_snapshot()
    if not serve or not serve["running"] or not serve["port"] or not serve["host"]:
        return {
            "server_running": False,
            "endpoint": None,
            "ps": None,
            "ps_error": "No flm serve process started by this page is running.",
            "log": (serve or {}).get("output", ""),
            "server": serve,
        }
    host = serve["host"]
    port = serve["port"]
    endpoint = f"http://{host}:{port}/api/ps"
    try:
        with urllib.request.urlopen(endpoint, timeout=2) as response:
            body = response.read(BODY_LIMIT).decode("utf-8", errors="replace")
            status = response.status
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        return {
            "server_running": True,
            "endpoint": endpoint,
            "ps": None,
            "ps_error": f"flm serve is up, but GET /api/ps did not respond ({exc}).",
            "log": serve["output"],
            "server": serve,
        }
    parsed = parse_json_output(body)
    return {
        "server_running": True,
        "endpoint": endpoint,
        "http_status": status,
        "ps": parsed if parsed is not None else body[:8000],
        "ps_error": None,
        "log": serve["output"],
        "server": serve,
    }


def make_handler(state: GuiState) -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt: str, *args: Any) -> None:
            return

        def do_GET(self) -> None:
            self._route("GET")

        def do_POST(self) -> None:
            self._route("POST")

        def _route(self, method: str) -> None:
            parsed = urllib.parse.urlparse(self.path)
            path = parsed.path
            try:
                if method == "GET" and path in {"/", "/index.html"}:
                    self._send_file(STATIC_DIR / "index.html", "text/html; charset=utf-8")
                    return
                if method == "GET" and path.startswith("/static/"):
                    self._send_static(urllib.parse.unquote(path[len("/static/") :]))
                    return
                if method == "GET" and path == "/api/status":
                    self._json(200, status_payload(state))
                    return
                if method == "GET" and path == "/api/models":
                    query = urllib.parse.parse_qs(parsed.query)
                    list_filter = (query.get("filter") or ["installed"])[0]
                    self._json(200, list_models(state, list_filter))
                    return
                if method == "GET" and path == "/api/jobs":
                    self._json(200, {"jobs": state.jobs_snapshot()})
                    return
                if method == "GET" and path.startswith("/api/jobs/"):
                    snapshot = state.job_snapshot(path[len("/api/jobs/") :])
                    if snapshot is None:
                        raise ApiError(404, "Unknown job.")
                    self._json(200, snapshot)
                    return
                if method == "GET" and path == "/api/ps":
                    self._json(200, read_ps(state))
                    return
                if method == "POST" and path == "/api/pull":
                    self._json(202, self._pull())
                    return
                if method == "POST" and path == "/api/serve":
                    self._json(202, self._serve())
                    return
                if method == "POST" and path == "/api/stop":
                    self._json(200, self._stop())
                    return
                if method == "POST" and path == "/api/remove":
                    self._json(200, self._remove())
                    return
                if method == "POST" and path == "/api/validate":
                    self._json(200, self._validate())
                    return
                raise ApiError(404, "Not found.")
            except ApiError as exc:
                self._json(exc.status, {"ok": False, "error": exc.message, **exc.extra})
            except Exception as exc:  # noqa: BLE001 — last-resort HTTP error, no stack to the browser
                self._json(500, {"ok": False, "error": str(exc)})

        def _pull(self) -> dict[str, Any]:
            body = self._body({"tag", "force", "modelscope"})
            tag = validate_tag(body.get("tag"))
            force = body.get("force", False)
            modelscope = body.get("modelscope", False)
            if not isinstance(force, bool) or not isinstance(modelscope, bool):
                raise ApiError(400, "force and modelscope must be booleans.")
            executable = state.require_flm()
            args = ["pull", tag]
            if force:
                args.append("--force")
            if modelscope:
                args.extend(["--modelscope", "1"])
            job = state.start_job("pull", executable, args, tag, None, None)
            return {"ok": True, "job": job.snapshot()}

        def _serve(self) -> dict[str, Any]:
            body = self._body({"tag", "port", "host"})
            tag = validate_tag(body.get("tag"))
            port = validate_port(body.get("port"))
            host = validate_host(body.get("host"))
            executable = state.require_flm()
            args = ["serve", tag, "--host", host, "--port", str(port)]
            job = state.start_job("serve", executable, args, tag, port, host)
            return {"ok": True, "job": job.snapshot()}

        def _stop(self) -> dict[str, Any]:
            body = self._body({"target"})
            target = body.get("target", "serve")
            if target not in {"serve", "pull"}:
                raise ApiError(400, "target must be serve or pull.")
            result = state.stop_kind(target)
            result["ok"] = True
            return result

        def _remove(self) -> dict[str, Any]:
            body = self._body({"tag"})
            tag = validate_tag(body.get("tag"))
            executable = state.require_flm()
            code, output = run_flm(executable, ["remove", tag], timeout=120, quiet_update=False)
            return {
                "ok": code == 0,
                "exit_code": code,
                "display": f"flm remove {tag}",
                "output": output,
            }

        def _validate(self) -> dict[str, Any]:
            executable = state.require_flm()
            code, output = run_flm(executable, ["validate", "--json"], timeout=45, quiet_update=True)
            stack_ok = code == 0
            detail = (
                "flm validate exited 0. That checks the stack. It does not mean a model is running on the NPU."
                if stack_ok
                else "flm validate failed. The NPU is not reported as running."
            )
            return {
                "ok": stack_ok,
                "exit_code": code,
                "display": "flm validate --json",
                "output": output,
                "npu": {"checked": True, "running": False, "stack_ok": stack_ok, "detail": detail},
            }

        def _body(self, allowed: set[str]) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0") or "0")
            if length < 0 or length > BODY_LIMIT:
                raise ApiError(400, "Request body is too large.")
            raw = self.rfile.read(length) if length else b"{}"
            try:
                data = json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                raise ApiError(400, "Body must be JSON.") from exc
            if not isinstance(data, dict):
                raise ApiError(400, "Body must be a JSON object.")
            unknown = set(data) - allowed
            if unknown:
                raise ApiError(400, "Unknown fields: " + ", ".join(sorted(unknown)))
            return data

        def _send_static(self, relative: str) -> None:
            target = (STATIC_DIR / relative).resolve()
            if not target.is_relative_to(STATIC_DIR.resolve()) or not target.is_file():
                raise ApiError(404, "Not found.")
            content_type = "text/plain; charset=utf-8"
            if target.suffix == ".css":
                content_type = "text/css; charset=utf-8"
            elif target.suffix == ".js":
                content_type = "text/javascript; charset=utf-8"
            elif target.suffix == ".html":
                content_type = "text/html; charset=utf-8"
            self._send_file(target, content_type)

        def _send_file(self, path: Path, content_type: str) -> None:
            data = path.read_bytes()
            self._bytes(200, data, content_type)

        def _json(self, status: int, payload: dict[str, Any]) -> None:
            data = json.dumps(payload).encode("utf-8")
            self._bytes(status, data, "application/json; charset=utf-8")

        def _bytes(self, status: int, data: bytes, content_type: str) -> None:
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(data)

    return Handler


def make_httpd(host: str, port: int, state: GuiState) -> ThreadingHTTPServer:
    return ThreadingHTTPServer((host, port), make_handler(state))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Local management UI for the flm CLI")
    parser.add_argument("--host", default=GUI_HOST)
    parser.add_argument("--port", type=int, default=GUI_PORT)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args(argv)
    if args.host not in LOOPBACK_HOSTS:
        parser.error("host must be 127.0.0.1, localhost, or ::1")
    if args.port < 1 or args.port > 65535:
        parser.error("port must be from 1 to 65535")
    host = "127.0.0.1" if args.host == "localhost" else args.host
    state = GuiState()
    try:
        httpd = make_httpd(host, args.port, state)
    except OSError as exc:
        print(f"Could not listen on {host}:{args.port}: {exc}", file=sys.stderr)
        return 1
    url = f"http://{host}:{args.port}/"
    print(f"FastFlowLM manager at {url}")
    print("This UI calls the flm CLI. Closing it stops flm processes it started.")
    if not args.no_browser:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping the manager and any flm process it started.")
    finally:
        state.stop_all()
        httpd.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

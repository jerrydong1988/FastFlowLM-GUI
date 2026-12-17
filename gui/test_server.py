"""Tests for the local flm manager. They use a fake flm, not the NPU."""

from __future__ import annotations

import json
import os
import shutil
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

import server


FAKE = r"""@echo off
if /I "%~1"=="version" (
  echo {"version":"test-1","audio":false}
  exit /b 0
)
if /I "%~1"=="list" (
  echo {"models":[{"name":"llama3.2:1b","installed":true},{"name":"gemma3:4b","installed":false}]}
  exit /b 0
)
if /I "%~1"=="pull" (
  echo pull %~2
  exit /b 0
)
if /I "%~1"=="serve" (
  python -B -u -c "print('serving', flush=True); import time; time.sleep(30)"
  exit /b 0
)
if /I "%~1"=="remove" (
  echo removed %~2
  exit /b 0
)
if /I "%~1"=="validate" (
  echo {"stack":"missing"}
  exit /b 1
)
echo unexpected %*
exit /b 2
"""


class ManagerTest(unittest.TestCase):
    def setUp(self) -> None:
        self._old_bin = os.environ.get("FLM_BIN")
        self.temp = tempfile.mkdtemp(prefix="flm-gui-test-")
        self.fake = str(Path(self.temp) / "flm.cmd")
        Path(self.fake).write_text(FAKE, encoding="utf-8", newline="\r\n")
        os.environ["FLM_BIN"] = self.fake
        self.state = server.GuiState()
        self.httpd = server.make_httpd("127.0.0.1", 0, self.state)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()
        host, port = self.httpd.server_address
        self.base = f"http://{host}:{port}"

    def tearDown(self) -> None:
        self.state.stop_all()
        self.httpd.shutdown()
        self.httpd.server_close()
        if self._old_bin is None:
            os.environ.pop("FLM_BIN", None)
        else:
            os.environ["FLM_BIN"] = self._old_bin
        shutil.rmtree(self.temp, ignore_errors=True)

    def request(self, path: str, method: str = "GET", body: dict | None = None) -> tuple[int, dict]:
        data = None if body is None else json.dumps(body).encode("utf-8")
        req = urllib.request.Request(self.base + path, data=data, method=method)
        if data is not None:
            req.add_header("Content-Type", "application/json")
        with urllib.request.urlopen(req) as response:
            return response.status, json.loads(response.read().decode("utf-8"))

    def test_missing_flm_does_not_claim_npu(self) -> None:
        os.environ["FLM_BIN"] = str(Path(self.temp) / "missing.exe")
        status, payload = self.request("/api/status")
        self.assertEqual(status, 200)
        self.assertFalse(payload["installed"])
        self.assertFalse(payload["npu"]["checked"])
        self.assertFalse(payload["npu"]["running"])
        self.assertIn("flm-setup.msi", payload["install"]["msi_url"])
        self.assertIn("32.0.203.311", " ".join(payload["install"]["steps"]))
        with self.assertRaises(urllib.error.HTTPError) as caught:
            self.request("/api/pull", "POST", {"tag": "llama3.2:1b"})
        self.assertEqual(caught.exception.code, 409)
        detail = json.loads(caught.exception.read().decode("utf-8"))
        self.assertFalse(detail["npu"]["running"])

    def test_version_and_models_use_fake_flm(self) -> None:
        _, status = self.request("/api/status")
        self.assertTrue(status["installed"])
        self.assertEqual(status["version"], "test-1")
        self.assertFalse(status["npu"]["running"])
        self.assertFalse(status["server"]["running"])
        _, models = self.request("/api/models?filter=installed")
        self.assertEqual(models["format"], "json")
        self.assertEqual(models["models"][0]["name"], "llama3.2:1b")
        self.assertTrue(models["models"][0]["installed"])

    def test_rejects_shell_metacharacters(self) -> None:
        with self.assertRaises(urllib.error.HTTPError) as caught:
            self.request("/api/pull", "POST", {"tag": "llama3.2:1b & calc.exe"})
        self.assertEqual(caught.exception.code, 400)
        argv = server.build_argv(self.fake, ["pull", "llama3.2:1b", "--force"])
        self.assertNotIn("&", " ".join(argv))
        self.assertEqual(argv[-3:], ["pull", "llama3.2:1b", "--force"])

    def test_pull_serve_stop_and_remove(self) -> None:
        status, pull = self.request("/api/pull", "POST", {"tag": "llama3.2:1b", "force": True})
        self.assertEqual(status, 202)
        self.assertIn("flm pull llama3.2:1b --force", pull["job"]["display"])
        deadline = time.time() + 10
        snapshot = pull["job"]
        while snapshot["running"] and time.time() < deadline:
            time.sleep(0.1)
            _, snapshot = self.request("/api/jobs/" + pull["job"]["id"])
        self.assertEqual(snapshot["returncode"], 0)
        self.assertIn("llama3.2:1b", snapshot["output"])

        _, serve = self.request("/api/serve", "POST", {"tag": "llama3.2:1b", "port": 52625, "host": "127.0.0.1"})
        self.assertIn("--port 52625", serve["job"]["display"])
        deadline = time.time() + 10
        running = False
        while time.time() < deadline:
            _, ps = self.request("/api/ps")
            if ps["server_running"]:
                running = True
                break
            time.sleep(0.1)
        self.assertTrue(running)
        _, stopped = self.request("/api/stop", "POST", {"target": "serve"})
        self.assertTrue(stopped["stopped"])
        deadline = time.time() + 10
        while time.time() < deadline:
            _, ps = self.request("/api/ps")
            if not ps["server_running"]:
                break
            time.sleep(0.1)
        self.assertFalse(ps["server_running"])

        _, removed = self.request("/api/remove", "POST", {"tag": "gemma3:4b"})
        self.assertTrue(removed["ok"])
        self.assertIn("gemma3:4b", removed["output"])

    def test_validate_failure_does_not_mark_npu_running(self) -> None:
        _, payload = self.request("/api/validate", "POST", {})
        self.assertFalse(payload["ok"])
        self.assertTrue(payload["npu"]["checked"])
        self.assertFalse(payload["npu"]["running"])
        self.assertFalse(payload["npu"]["stack_ok"])

    def test_static_page_and_path_escape(self) -> None:
        with urllib.request.urlopen(self.base + "/") as response:
            html = response.read().decode("utf-8")
        self.assertIn("FastFlowLM", html)
        self.assertIn("flm serve", html)
        self.assertIn("Check NPU stack", html)
        with self.assertRaises(urllib.error.HTTPError) as caught:
            urllib.request.urlopen(self.base + "/static/../server.py")
        self.assertEqual(caught.exception.code, 404)

    def test_public_host_is_rejected(self) -> None:
        with self.assertRaises(urllib.error.HTTPError) as caught:
            self.request("/api/serve", "POST", {"tag": "llama3.2:1b", "host": "0.0.0.0"})
        self.assertEqual(caught.exception.code, 400)


if __name__ == "__main__":
    unittest.main()

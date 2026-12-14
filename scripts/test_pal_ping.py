"""Test MCP stdio handshake and real Gemini ping via pal-mcp-server.

Reads GEMINI_API_KEY from the environment (no hardcoded secrets).
"""
import json
import os
import shutil
import subprocess
import sys
import threading
import time


def resolve_uvx() -> str:
    found = shutil.which("uvx")
    if found:
        return found
    fallback = os.path.join(os.environ.get("USERPROFILE", ""), ".local", "bin", "uvx.exe")
    if os.path.isfile(fallback):
        return fallback
    raise RuntimeError("uvx.exe not found on PATH or in %USERPROFILE%\\.local\\bin")


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY is missing from environment.", file=sys.stderr)
        print("Run in PowerShell: setx GEMINI_API_KEY \"YOUR_KEY\"", file=sys.stderr)
        return 2

    user_profile = os.environ.get("USERPROFILE", "")
    models_cfg = os.environ.get(
        "GEMINI_MODELS_CONFIG_PATH",
        os.path.join(user_profile, ".gemini", "config", "pal_gemini_models.json"),
    )
    model_name = os.environ.get("DEFAULT_MODEL", "gemini-3.5-flash-lite")

    env = os.environ.copy()
    env["GEMINI_API_KEY"] = api_key
    env["DEFAULT_MODEL"] = model_name
    if os.path.isfile(models_cfg):
        env["GEMINI_MODELS_CONFIG_PATH"] = models_cfg
    env["PYTHONIOENCODING"] = "utf-8"

    cmd = [
        resolve_uvx(),
        "--native-tls",
        "--with",
        "mcp<2",
        "--from",
        "git+https://github.com/BeehiveInnovations/pal-mcp-server.git",
        "pal-mcp-server",
    ]

    print("Starting pal-mcp-server via uvx...", flush=True)
    proc = subprocess.Popen(
        cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        env=env,
        text=True,
        encoding="utf-8",
        errors="replace",
        bufsize=1,
    )

    stderr_tail = []

    def drain_stderr() -> None:
        for line in proc.stderr:
            s = line.rstrip()
            stderr_tail.append(s)
            if len(stderr_tail) > 30:
                stderr_tail.pop(0)

    threading.Thread(target=drain_stderr, daemon=True).start()

    def send(obj: dict) -> None:
        proc.stdin.write(json.dumps(obj) + "\n")
        proc.stdin.flush()

    def read_response(expected_id: int, timeout: int = 180) -> dict:
        deadline = time.time() + timeout
        while time.time() < deadline:
            if proc.poll() is not None:
                tail = "\n".join(stderr_tail)
                raise RuntimeError(f"pal exited early ({proc.returncode}):\n{tail}")
            line = proc.stdout.readline()
            if not line:
                time.sleep(0.1)
                continue
            line = line.strip()
            if not line:
                continue
            try:
                msg = json.loads(line)
            except json.JSONDecodeError:
                continue
            if msg.get("id") == expected_id:
                return msg
        raise TimeoutError(f"Timed out waiting for response id={expected_id}")

    try:
        send({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "antigravity-pal-ping", "version": "1.0"},
            },
        })
        init_resp = read_response(1, timeout=240)
        print("initialize OK:", json.dumps(init_resp.get("result", {}).get("serverInfo", {})), flush=True)

        send({"jsonrpc": "2.0", "method": "notifications/initialized"})

        send({"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}})
        tools_resp = read_response(2, timeout=60)
        tools = tools_resp.get("result", {}).get("tools", [])
        names = [t.get("name") for t in tools]
        print(f"tools/list OK ({len(names)} tools):", ", ".join(names), flush=True)

        send({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {
                "name": "chat",
                "arguments": {
                    "prompt": "Reply with exactly: PAL_PING_OK",
                    "working_directory_absolute_path": os.getcwd(),
                    "model": model_name,
                },
            },
        })
        call_resp = read_response(3, timeout=120)
        result = call_resp.get("result", {})
        is_error = bool(result.get("isError", False))
        content_text = "\n".join(c.get("text", "") for c in result.get("content", []))
        print("chat isError:", is_error, flush=True)
        print("chat response:", content_text[:600], flush=True)
        return 1 if is_error else 0
    finally:
        try:
            proc.terminate()
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    sys.exit(main())

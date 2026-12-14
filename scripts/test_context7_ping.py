"""Test Context7 MCP stdio handshake, resolve-library-id, and query-docs."""
import json
import os
import re
import subprocess
import sys
import threading
import time


def main() -> int:
    cmd = ["cmd", "/c", "npx", "-y", "@upstash/context7-mcp@latest"]
    env = os.environ.copy()

    print("Starting context7-mcp via npx...", flush=True)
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
            if len(stderr_tail) > 20:
                stderr_tail.pop(0)

    threading.Thread(target=drain_stderr, daemon=True).start()

    def send(obj: dict) -> None:
        proc.stdin.write(json.dumps(obj) + "\n")
        proc.stdin.flush()

    def read_response(expected_id: int, timeout: int = 120) -> dict:
        deadline = time.time() + timeout
        while time.time() < deadline:
            if proc.poll() is not None:
                tail = "\n".join(stderr_tail)
                raise RuntimeError(f"context7 exited early ({proc.returncode}):\n{tail}")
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
                "clientInfo": {"name": "antigravity-context7-ping", "version": "1.0"},
            },
        })
        init_resp = read_response(1, timeout=90)
        print("initialize OK:", json.dumps(init_resp.get("result", {}).get("serverInfo", {})), flush=True)

        send({"jsonrpc": "2.0", "method": "notifications/initialized"})

        send({"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}})
        tools_resp = read_response(2, timeout=60)
        tools = [t.get("name") for t in tools_resp.get("result", {}).get("tools", [])]
        print("tools/list OK:", ", ".join(tools), flush=True)

        send({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {
                "name": "resolve-library-id",
                "arguments": {"libraryName": "Tailwind CSS", "query": "responsive grid layout"},
            },
        })
        res_resp = read_response(3, timeout=60)
        res_err = bool(res_resp.get("result", {}).get("isError", False))
        res_text = "\n".join(c.get("text", "") for c in res_resp.get("result", {}).get("content", []))
        m = re.search(r"(/[\w.-]+/[\w.-]+)", res_text)
        lib_id = m.group(1) if m else "/tailwindlabs/tailwindcss.com"
        print("resolve-library-id isError:", res_err, "| lib_id:", lib_id, flush=True)
        if res_err:
            return 1

        send({
            "jsonrpc": "2.0",
            "id": 4,
            "method": "tools/call",
            "params": {
                "name": "query-docs",
                "arguments": {"libraryId": lib_id, "query": "responsive grid columns"},
            },
        })
        q_resp = read_response(4, timeout=60)
        q_err = bool(q_resp.get("result", {}).get("isError", False))
        q_text = "\n".join(c.get("text", "") for c in q_resp.get("result", {}).get("content", []))
        print("query-docs isError:", q_err, "| len:", len(q_text), flush=True)
        print("query-docs preview:", q_text[:250].replace("\n", " "), flush=True)
        return 1 if q_err else 0
    finally:
        try:
            proc.terminate()
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    sys.exit(main())

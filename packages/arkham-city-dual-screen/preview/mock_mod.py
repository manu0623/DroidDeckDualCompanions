#!/usr/bin/env python3
"""Mock of the Arkham Dual Screen BmSDK script, so the page can be tried without the game.

    python mock_mod.py --sample > sample.txt        # the lines the browser preview replays
    python mock_mod.py --token SECRET               # stand in for DroidDeck's listener on 127.0.0.1:24720

The default run stands in for DroidDeck's side of the socket, not for the mod: the real mod is a client
that connects to DroidDeck and sends DROIDDECK_COMPANION_TOKEN as its first line. This script listens on
the companion port, checks that first line, prints HELLO and STATE lines from a made-up save, then sends
the page commands "detective" and "refresh" and prints the mod's RESULT lines. The data is made up.
"""
import argparse
import json
import os
import socket
import sys
import time

PORT = 24720
TOKEN = os.environ.get("MOCK_TOKEN", "preview-token")


def make_state():
    return {
        "inGame": True,
        "loading": False,
        "health": 148,
        "maxHealth": 200,
        "level": 7,
        "xp": 2450,
        "xpNext": 3500,
        "upgradePoints": 2,
        "upgradesBought": 8,
        "upgradesAvailable": 2,
        "area": "Park Row",
        "levelName": "OW_A1",
        "primary": "Find a way into the Steel Mill",
        "side": "Scan the crime scene near the church",
        "storyPercent": 27,
        "playTime": 18450,
        "trophies": 14,
        "riddles": 6,
        "riddlerProgress": 22,
        "pickups": 61,
        "reveals": 12,
        "ballistic": 1,
        "melee": 1,
        "difficulty": 1,
        "saveSlot": 0,
        "inCombat": False,
        "gadgets": [
            {"name": "Batarang", "id": 0, "ammo": -1, "maxAmmo": -1, "level": 2, "maxLevel": 3},
            {"name": "Remote Controlled Batarang", "id": 1, "ammo": 3, "maxAmmo": 3, "level": 1, "maxLevel": 3},
            {"name": "Batclaw", "id": 2, "ammo": 1, "maxAmmo": 1, "level": 1, "maxLevel": 1},
            {"name": "Explosive Gel", "id": 3, "ammo": 3, "maxAmmo": 3, "level": 1, "maxLevel": 3},
            {"name": "Cryptographic Sequencer", "id": 4, "ammo": -1, "maxAmmo": -1, "level": 1, "maxLevel": 1},
            {"name": "Line Launcher", "id": 5, "ammo": 2, "maxAmmo": 2, "level": 0, "maxLevel": 2},
        ],
        "note": "",
    }


def sample_lines():
    hello = {"mod": "arkham-dual-screen", "version": "0.1.0"}
    return ["HELLO\t" + json.dumps(hello, separators=(",", ":")),
            "STATE\t" + json.dumps(make_state(), separators=(",", ":"))]


def serve(port, token):
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("127.0.0.1", port))
    server.listen(1)
    print("mock DroidDeck listener on tcp://127.0.0.1:%d (waiting for the mod to connect)" % port, file=sys.stderr)
    conn, addr = server.accept()
    conn.settimeout(1.0)
    buffer = b""
    lines = []

    def read_lines(wait):
        nonlocal buffer
        end = time.time() + wait
        while time.time() < end:
            try:
                chunk = conn.recv(4096)
            except socket.timeout:
                continue
            if not chunk:
                return False
            buffer += chunk
            while b"\n" in buffer:
                raw, buffer = buffer.split(b"\n", 1)
                lines.append(raw.decode("utf-8", "replace").rstrip("\r"))
        return True

    if not read_lines(1.0) or not lines:
        print("no first line from the mod", file=sys.stderr)
        return 1
    first = lines.pop(0)
    if first != token:
        print("bad token line from the mod", file=sys.stderr)
        return 1
    print("<- token ok", file=sys.stderr)

    read_lines(2.0)
    for line in lines:
        print("<-", line, file=sys.stderr)
    if not any(line.startswith("HELLO\t") for line in lines) or not any(line.startswith("STATE\t") for line in lines):
        print("the mod did not send HELLO and STATE lines", file=sys.stderr)
        return 1

    for command in ("detective", "refresh"):
        print("->", command, file=sys.stderr)
        conn.sendall((command + "\n").encode("utf-8"))
        time.sleep(0.6)

    lines.clear()
    read_lines(1.0)
    for line in lines:
        print("<-", line, file=sys.stderr)
    if not any(line.startswith("RESULT\tdetective\t") for line in lines):
        print("the mod did not answer the detective command", file=sys.stderr)
        return 1
    print("ok: token, HELLO, STATE and the detective command all answered", file=sys.stderr)
    conn.close()
    server.close()
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--sample", action="store_true", help="print the lines the browser preview replays")
    parser.add_argument("--port", type=int, default=PORT)
    parser.add_argument("--token", default=TOKEN)
    args = parser.parse_args()
    if args.sample:
        print("\n".join(sample_lines()))
        sys.exit(0)
    sys.exit(serve(args.port, args.token))

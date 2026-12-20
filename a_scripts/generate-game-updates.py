#!/usr/bin/env python3
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAMES_FILE = ROOT / "games.json"
OUTPUT_FILE = ROOT / "game-updates.json"


def git_last_commit_date(path: str):
    result = subprocess.run(
        ["git", "log", "-1", "--format=%cI", "--", path],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    value = result.stdout.strip()
    return value or None


def main():
    if not GAMES_FILE.exists():
        raise SystemExit("找不到根目录下的 games.json")

    games = json.loads(GAMES_FILE.read_text(encoding="utf-8"))
    updates = {}

    for game in games:
        name = game.get("name")
        if not name:
            continue

        date = git_last_commit_date(name)
        if date:
            updates[name] = date
        else:
            print(f"警告：目录或 Git 历史中没有找到游戏 {name!r}")

    OUTPUT_FILE.write_text(
        json.dumps(updates, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"已生成 {OUTPUT_FILE.name}，共 {len(updates)} 个游戏。")


if __name__ == "__main__":
    main()

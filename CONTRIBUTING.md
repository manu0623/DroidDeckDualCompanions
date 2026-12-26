# Adding a companion for another game

Each game gets its own folder in this repository. One game can have one companion, or a companion can cover a base game and its DLC.

1. Start from [DroidDeck-Companion-Template](https://github.com/Droid-Deck/DroidDeck-Companion-Template) or copy the layout of `packages/arkham-city-dual-screen/`.
2. Put the package in `packages/<id>/` with:
   - `companion.json`: manifest with a unique `id`, `name`, `version`, Steam `games`, `page`, link/install steps and only the permissions it uses.
   - `README.md`: what the page shows, how it works, tested device and game version, limits and credits.
   - `page/`: the companion page and its assets.
   - `game/`: mod or game-side files, if needed. Files outside `game/` in `companion.json` install steps are not allowed.
   - `preview/`: optional browser preview and mock data. It is not included in the `.ddcompanion` zip.
3. Test it on a device with `droiddeckctl companion push`.
4. Add `screenshots/<id>.png`: the bottom screen with the game running, ideally top and bottom screens stacked (top above bottom).
5. Add an entry to `companions.json`, sorted by `name`:

   ```json
   {
     "id": "my-game",
     "name": "My Game",
     "version": "1.0.0",
     "author": "manu0623",
     "description": "One sentence: what the page shows.",
     "games": [123456],
     "gameNames": {"123456": "My Game"},
     "permissions": ["commands"],
     "url": "https://github.com/manu0623/DroidDeckDualCompanions/releases/download/my-game-1.0.0/my-game-1.0.0.ddcompanion",
     "sha256": "…",
     "size": 12345,
     "screenshot": "screenshots/my-game.png"
   }
   ```

   `id`, `version`, `games` and `permissions` must match the package's `companion.json`. `sha256` and `size` are those of the zip. `gameNames` maps each Steam app id to its Steam title.
6. Run `python tools/validate.py --download --only <id>`.
7. Publish with `python tools/release.py <id>`. It zips `packages/<id>`, creates the GitHub release `<id>-<version>` on `manu0623/DroidDeckDualCompanions`, and updates the entry in `companions.json`. It needs the GitHub CLI (`gh`) logged in. Never replace a release asset after it is listed: raise `version` and make a new release.

## What to check before release

- The page asks only for the permissions it uses, and the mod only talks to `127.0.0.1`.
- `install.downloads` point at official releases of tools they fetch, pinned by sha256.
- Launch changes (`exe`, `args`, `env`) are explained in the README.
- Credits and licences for any mod or tool the package carries are included.
- The screenshot is from a real device, and the README notes the device and game version tested.

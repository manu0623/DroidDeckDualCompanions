# Cuphead Dual Screen

Live fight data from Cuphead on the bottom screen: boss health and phases, stage progress, top-grade goals (time, HP, parries, Super meter, coins, pacifist), the attempt timer and the save slot. The screen follows the level type: boss fight or Run 'n Gun.

## Screens

<img src="../../screenshots/cuphead-dual-screen.png" width="420" alt="Cuphead on the top screen and the companion boss guide on the bottom screen">

Cagney Carnation on the top screen and the live boss guide on the bottom screen of an AYN Thor (27 Dec 2026).

## What the package installs

- **BepInEx 5.4.23.6 (win x64)** from the official release, pinned by sha256, unzipped into the game folder.
- **CupheadLink 0.1.4**, a BepInEx plugin in `BepInEx/plugins/CupheadLink/CupheadLink.dll`.
- **`WINEDLLOVERRIDES=winhttp=n,b`** in the game's companion environment, so Wine loads BepInEx.

The plugin connects to DroidDeck's listener on `tcp://127.0.0.1:26891`, sends `DROIDDECK_COMPANION_TOKEN` as its first line, then one JSON message per line: `hello`, `save`, `live`, `idle`.

## Notes

- The page was checked in a desktop browser at 413 × 360 CSS px (the Thor lower screen) with real captured states.
- Run 'n Gun stage progress shows a Cuphead cup head as the progress marker and a checkered flag at the goal.
- Tested in the game on an AYN Thor: the lower screen shows the live Run 'n Gun view and the boss fight view.

## Guide tab

One guide per boss (25 bosses: Inkwell Isle I, II, III, Inkwell Hell and the DLC isle IV) and per Run 'n Gun stage (6 stages). Each boss guide has phases, boss HP on Simple / Regular / Expert, the time goal, the parry and Super meter goals, tips and a loadout.

- Boss HP and time goals come from the game code: `LevelProperties.cs` (hp per mode) and `Level.GoalTimes(easy, normal, hard)`. The Root Pack, Dr. Kahl's Robot and Phantom Express list placeholder hp in the code, so their HP totals come from the Cuphead wiki.
- Phase notes, tips and loadouts come from community guides (Cuphead wiki, Steam guides, walkthroughs). The phase lists follow the game's own timelines (`LevelProperties.CreateTimeline` and the timelines that boss levels build at runtime). A timeline event fires when the health left reaches its percentage (the same value as the game state trigger), and the plugin counts the phase the same way, so the phase count and the phase mark match the live game on Regular and Expert. Hilda, Cagney and Wally have a separate Expert list. King Dice's board is one phase.
- When a boss or stage is live on the Play tab, the Guide tab jumps to that guide and marks the phase you are in. A phase is marked only when the game's phase count matches the guide's phase count. If they differ (Simple mode, secret phases), the guide shows the game's phase number and marks no phase, so the mark cannot land on the wrong fight part.

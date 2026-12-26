# DroidDeck Dual Companions

Companion pages (apps) for PC games on the bottom screen of dual-screen handhelds (AYN Thor, Retroid Pocket Duo), running inside [DroidDeck](https://github.com/Droid-Deck/DroidDeck).

This repository holds my collection of DroidDeck companion apps. Each game has its own folder under `packages/`, with its own page, manifest and optional game mod. Arkham City is the first companion; more games can be added in the same way.

## Companions

| Game | Companion | What it does |
| --- | --- | --- |
| Batman: Arkham City | **[Arkham City Dual Screen](packages/arkham-city-dual-screen)** v1.0.0<br>Health, XP, upgrades, Riddler progress, real objective text, gadgets and a live map of Arkham City: street map, indoor drawings and Harley Quinn's Revenge DLC maps, with markers and waypoint marking. Tap to toggle Detective Mode or select a gadget. | [BmSDK AC](https://github.com/Team-BmSDK/BmSDK-AC) by Team-BmSDK (MIT), fetched from its official release, with a C# companion mod in `BmGame/Mods/arkham-dual-screen`. |

<img src="screenshots/arkham-city-dual-screen.png" width="420" alt="Arkham City on the top screen and the companion map on the bottom screen">

Arkham City on the top screen and the companion map on the bottom screen of an AYN Thor, in the Harley Quinn's Revenge DLC.

## Install on a dual-screen handheld

1. Download the companion's `.ddcompanion` package from its GitHub release and install it in DroidDeck, or push a built package with `droiddeckctl companion push`.
2. Start the game and open the bottom screen's **Companion** panel in DroidDeck.
3. DroidDeck fetches and sets up what the game needs (mod files, env) and takes it out again when you turn the package off.

Each companion has a `.ddcompanion` package in a GitHub release. `companions.json` lists the packages, their download links, sha256 and size, and their Steam game ids. The repository uses the same package and catalog format as DroidDeck.

## Repository layout

```
packages/<game-id>/       One companion for one game:
  companion.json          Package manifest (id, name, version, game ids, install steps)
  README.md               What the page shows, how it works, limits and credits
  page/                   The companion web page (HTML, JS, CSS, icons, maps)
  game/                   Mod or game-side files, if the companion needs them
  preview/                Browser preview tools; not packed into the zip
screenshots/<id>.png      Catalog screenshot for each companion
companions.json           Catalog of every companion in this repository
tools/validate.py         Checks the catalog and package manifests
tools/release.py          Zips packages/<id>, creates the GitHub release, updates companions.json
```

## Adding another game

See [CONTRIBUTING.md](CONTRIBUTING.md). Start a new folder `packages/<new-game-id>/` from [DroidDeck-Companion-Template](https://github.com/Droid-Deck/DroidDeck-Companion-Template), add its screenshot and catalog entry, validate it, and release it. Each companion is independent and can target one game or several Steam app ids.

## How a companion talks to DroidDeck

A package's `companion.json` says which page to show, what to install, which permissions it needs and how it links to the game. `companions.json` lets DroidDeck find and verify each `.ddcompanion` download. The format is described in DroidDeck's [`docs/development/bottom-screen-companion-api.md`](https://github.com/Droid-Deck/DroidDeck/blob/main/docs/development/bottom-screen-companion-api.md#companion-packages).

## Support

If you like these companions and want to support my work, visit my [Ko-fi page](https://ko-fi.com/manu0623).

## Credits

- [BmSDK AC](https://github.com/Team-BmSDK/BmSDK-AC) by Team-BmSDK, MIT licence. It is not bundled here; DroidDeck downloads it from its official release.
- Batman: Arkham City is a trademark of DC Comics and Warner Bros. Entertainment. These companions are not affiliated with them or Rocksteady Studios.

// Static Cuphead catalog used by the companion page.
// Level IDs and item IDs are Unity Animator hashes taken from the game's
// assembly (Cuphead Steam build, app 268910). Display names follow the game.
window.CUPHEAD = {
  grades: ["D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+", "S", "P"],
  difficulties: ["Simple", "Regular", "Expert"],

  worlds: [
    {
      id: "isle1",
      name: "Inkwell Isle I",
      note: "Five souls to collect.",
      bosses: [
        { id: 6, boss: "The Root Pack", title: "Botanic Panic!" },
        { id: 1450863107, boss: "Goopy Le Grande", title: "Ruse of an Ooze" },
        { id: 1449745424, boss: "Hilda Berg", title: "Threatenin' Zeppelin" },
        { id: 1450266910, boss: "Cagney Carnation", title: "Floral Fury" },
        { id: 7, boss: "Ribby & Croaks", title: "Clip Joint Calamity" }
      ]
    },
    {
      id: "isle2",
      name: "Inkwell Isle II",
      note: "The carnival gets louder.",
      bosses: [
        { id: 1451300935, boss: "Baroness Von Bon Bon", title: "Sugarland Shimmy" },
        { id: 1456125457, boss: "Beppi the Clown", title: "Carnival Kerfuffle" },
        { id: 1460200177, boss: "Djimmi the Great", title: "Pyramid Peril" },
        { id: 1432722919, boss: "Grim Matchstick", title: "Fiery Frolic" },
        { id: 1428495827, boss: "Wally Warbles", title: "Aviary Action!" }
      ]
    },
    {
      id: "isle3",
      name: "Inkwell Isle III",
      note: "The last seven contracts.",
      bosses: [
        { id: 1429976377, boss: "Rumor Honeybottoms", title: "Honeycomb Herald" },
        { id: 2, boss: "Captain Brineybeard", title: "Shootin' n' Lootin" },
        { id: 1456740288, boss: "Sally Stageplay", title: "Dramatic Fanatic" },
        { id: 1430652919, boss: "Werner Werman", title: "Murine Corps" },
        { id: 1452935394, boss: "Dr. Kahl's Robot", title: "Junkyard Jive!" },
        { id: 1446558823, boss: "Cala Maria", title: "High Seas Hi-Jinx!" },
        { id: 5, boss: "Phantom Express", title: "Railroad Wrath" }
      ]
    },
    {
      id: "hell",
      name: "Inkwell Hell",
      note: "The casino and the Devil.",
      bosses: [
        { id: 1465296077, boss: "King Dice", title: "All Bets Are Off!" },
        { id: 1466688317, boss: "The Devil", title: "One Hell of a Time" }
      ]
    },
    {
      id: "dlc",
      name: "Inkwell Isle IV",
      note: "The Delicious Last Course.",
      bosses: [
        { id: 1511943573, boss: "Esther Winchester", title: "High-Noon Hoopla" },
        { id: 1523429320, boss: "Glumstone the Giant", title: "Gnome Way Out" },
        { id: 1518081307, boss: "The Moonshine Mob", title: "Bootlegger Boogie" },
        { id: 1527591209, boss: "Mortimer Freeze", title: "Snow Cult Scuffle" },
        { id: 1530096313, boss: "The Howling Aces", title: "Dog Gone Dogfight" },
        { id: 1566994171, boss: "Chef Saltbaker", title: "A Dish to Die For" }
      ]
    }
  ],

  platforming: [
    { id: 1464969490, name: "Forest Follies", isle: "Inkwell Isle I" },
    { id: 1464969491, name: "Treetop Trouble", isle: "Inkwell Isle I" },
    { id: 1499704951, name: "Funfair Fever", isle: "Inkwell Isle II" },
    { id: 1496818712, name: "Funhouse Frazzle", isle: "Inkwell Isle II" },
    { id: 1464969492, name: "Rugged Ridge", isle: "Inkwell Isle III" },
    { id: 1464969493, name: "Perilous Piers", isle: "Inkwell Isle III" }
  ],

  weapons: {
    "1456773641": "Peashooter",
    "1456773649": "Spread",
    "1458758183": "Arc",
    "1460621839": "Chaser",
    "1465906052": "Exploder",
    "1466518900": "Roundabout",
    "1466416941": "Charge",
    "1467024095": "Lobber",
    "1487081743": "Converge",
    "1563259543": "Accuracy",
    "1563358771": "Firecracker",
    "1568276855": "Twist-Up",
    "1563526243": "Firecracker B",
    "1568714115": "Pushback",
    "1614768724": "Crackshot",
    "1614768813": "Splitter",
    "1457006169": "Plane Peashooter",
    "1472466748": "Plane Laser",
    "1492758857": "Plane Bomb",
    "1527492226": "Plane 3-Way",
    "1600944454": "Plane Chalice Bomb",
    "1471278573": "Arcade Peashooter",
    "1519641729": "Arcade Rocket"
  },

  supers: {
    "1456815409": "Energy Beam",
    "1495012282": "Invincibility",
    "1467617939": "Giant Ghost",
    "1501504900": "Plane Bomb",
    "1527516502": "Plane Chalice Bomb"
  },

  charms: {
    "1460832742": "Heart",
    "1500641115": "Twin Heart",
    "1460880866": "Coffee",
    "1461001046": "Smoke Bomb",
    "1487051212": "P. Sugar",
    "1500621999": "Whetstone",
    "1568891766": "Heart Ring",
    "1522153206": "Astral Cookie",
    "1569309672": "Cursed Relic"
  },

  // Ownable (shop) items, for the "still to buy" list later.
  shopWeapons: [
    "1456773649", "1460621839", "1467024095", "1466518900", "1466416941",
    "1614768724", "1487081743", "1568276855"
  ],
  shopCharms: [
    "1460832742", "1500641115", "1460880866", "1461001046", "1487051212",
    "1500621999", "1568891766", "1522153206"
  ],
  shopSupers: ["1495012282", "1467617939"]
};

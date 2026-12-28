// Cuphead boss guides for the Guide tab.
//
// Numbers (boss HP and time goal) come from the game code:
// LevelProperties.cs (hp per mode) and Level.GoalTimes(easy, normal, hard).
// Simple = Easy, Regular = Normal, Expert = Hard.
// Root Pack, Dr. Kahl's Robot and Phantom Express list placeholder hp in the
// code, so their HP totals come from the Cuphead wiki.
// Phase notes, tips and loadouts come from community guides (Cuphead wiki,
// Steam guides, walkthroughs).
//
// hp:   [Simple, Regular, Expert]  (null = no such difficulty)
// time: [Simple, Regular, Expert] in seconds, or one text line
// parries / superGoal: top-grade goals. Default = 3 parries, 6 super cards.
// Loadout: weapons[] + super + charm + note. Plane fights have no charm.

window.CUPHEAD_GUIDE = {
  bosses: {
    // ---------------- Inkwell Isle I ----------------

    // The Root Pack - Botanic Panic!
    "6": {
      hp: [900, 1235, 1300],
      time: [120, 120, 120],
      phases: [
        { name: "Sal Spudder", text: "The potato spits dirt balls, then a pink worm. Jump the dirt and parry the worm." },
        { name: "Ollie Bulb", text: "The onion cries tears from above. Some tears are pink. Stay on the ground and shoot up." },
        { name: "Chauncey Chantenay", text: "The carrot fires homing carrots and a beam. Shoot the carrots or dodge them. Move out of the beam." }
      ],
      tips: [
        "Parry Sal's worm to get a quick parry and meter.",
        "Do not jump into Ollie's tears. Shoot from below.",
        "Save your Super for Chauncey. Use EX attacks often to reach 6 cards."
      ],
      loadout: {
        weapons: ["Charge", "Spread"],
        super: "Energy Beam",
        charm: "Coffee",
        note: "Charge hits each vegetable hard. Spread clears tears and carrots. Coffee gives extra meter."
      }
    },

    // Goopy Le Grande - Ruse of an Ooze
    "1450863107": {
      hp: [1000, 1200, 1400],
      time: [120, 120, 120],
      phases: [
        { name: "Little Goopy", text: "He bounces and throws a boxing glove punch. Dash through the bounce and shoot him up close. Parry the three pink question marks when he changes." },
        { name: "Giant Goopy", text: "He grows big and punches farther. Stay on the move and shoot his body." },
        { name: "Tombstone", text: "He becomes a sliding gravestone that slams down. Only the face takes damage." }
      ],
      tips: [
        "Get all 3 parries from the question marks in phase 1.",
        "In phase 3, shoot the face only when it is open. Do not chase the stone.",
        "Dash late when the tombstone slams down."
      ],
      loadout: {
        weapons: ["Charge", "Chaser"],
        super: "Energy Beam",
        charm: "Smoke Bomb",
        note: "Chaser follows the bouncing slime. Charge hits him when he stops. Smoke Bomb lets you dash through hits."
      }
    },

    // Hilda Berg - Threatenin' Zeppelin
    "1449745424": {
      hp: [2200, 2600, 3000],
      time: [120, 120, 120],
      phases: [
        { name: "Zeppelin", text: "From full health to 95% health. Hilda is a blimp and fires spreads and pink zeppelin bullets. Keep moving and parry the pink ones." },
        { name: "Taurus", text: "From 5% damage. She becomes a bull constellation and charges across the screen. Dodge it and shoot after it passes." },
        { name: "Blimp attack", text: "From 23% damage. She is back as the blimp and fires spreads, pink zeppelin bullets and tornadoes. Keep moving and shoot." },
        { name: "Gemini or Sagittarius", text: "From 36% damage. She becomes the Gemini twins with paired shots, or the Sagittarius archer with star arrows. Move out of the lines and shoot between volleys." },
        { name: "Blimp attack, part 2", text: "From 54% damage. She is back as the blimp. Keep moving, parry the pink bullets and use your Super here." },
        { name: "Moon", text: "From 66% damage. Her last form is a moon that fires turning stars and pink stars. Parry the pink stars and shoot the moon." }
      ],
      phasesByMode: {
        Expert: [
          { name: "Zeppelin", text: "From full health to 95% health. Hilda is a blimp and fires spreads and pink zeppelin bullets. Keep moving and parry the pink ones." },
          { name: "Gemini", text: "From 5% damage. She becomes twin constellations with paired shots. Move between the shots." },
          { name: "Blimp attack", text: "From 20% damage. She is back as the blimp and fires spreads, pink zeppelin bullets and tornadoes. Keep moving and shoot." },
          { name: "Sagittarius", text: "From 33% damage. She becomes an archer and fires star arrows. Stay on the move and shoot between volleys." },
          { name: "Blimp attack, part 2", text: "From 49% damage. She is back as the blimp. Keep moving, parry the pink bullets and use your Super here." },
          { name: "Moon", text: "From 61% damage. Her last form is a moon that fires turning stars and pink stars. Parry the pink stars and shoot the moon." }
        ]
      },
      tips: [
        "Parry the pink zeppelin bullets in the blimp parts and the pink stars in the Moon part.",
        "Use bombs and EX attacks often to reach 6 cards.",
        "On Expert the patterns are faster. Dodge first, then shoot."
      ],
      loadout: {
        weapons: ["Chaser", "Spread"],
        super: "",
        charm: "",
        note: "Plane fight: your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply."
      }
    },

    // Cagney Carnation - Floral Fury
    "1450266910": {
      hp: [1000, 1300, 1500],
      time: [120, 120, 120],
      phases: [
        { name: "Cagney", text: "From full health to 89% health. He fires seeds, lunges and drops pink seeds. Only the head takes damage. Parry the pink seeds before they hatch into flyers." },
        { name: "Cagney, part 2", text: "From 11% damage. The same attacks with more seeds and lunges. Stay on the platforms and keep shooting the head." },
        { name: "Cagney, part 3", text: "From 32% damage. Keep parrying the pink seeds, dodge the vines and shoot the head." },
        { name: "Full Bloom", text: "From 54% damage (46% health left). He fills the screen with pollen and thorny vines. Use the platforms, dodge the pollen and keep shooting the head." }
      ],
      phasesByMode: {
        Expert: [
          { name: "Cagney", text: "From full health to 73% health. He fires seeds, lunges and drops pink seeds. Only the head takes damage. Parry the pink seeds before they hatch into flyers." },
          { name: "Cagney, part 2", text: "From 27% damage. The same attacks with more seeds and lunges. Stay on the platforms and keep shooting the head." },
          { name: "Full Bloom", text: "From 54% damage (46% health left). He fills the screen with pollen and thorny vines. Use the platforms, dodge the pollen and keep shooting the head." }
        ]
      },
      tips: [
        "Parry pink seeds at once, before they become flying enemies.",
        "Aim only for the head. Shots on the stem do nothing.",
        "Save your Super for Full Bloom and use EX attacks often."
      ],
      loadout: {
        weapons: ["Charge", "Spread"],
        super: "Energy Beam",
        charm: "P. Sugar",
        note: "Charge hits the head hard. Spread clears seeds and flyers. P. Sugar makes the parry on falling seeds easy."
      }
    },

    // Ribby & Croaks - Clip Joint Calamity
    "7": {
      hp: [1400, 1700, 1900],
      time: [120, 120, 120],
      phases: [
        { name: "Frog tag team", text: "The frogs take turns with punches, bouncing balls and fireflies. Parry the pink punches and shoot them when they rest." },
        { name: "Fan", text: "The frogs join into a spinning fan. Keep your distance during the spin and shoot after it." },
        { name: "Slot machine", text: "The frogs become a slot machine. Parry the lever to open it. Its attack follows the symbol. The lever parry does not count for the parry goal." }
      ],
      tips: [
        "Get your 3 parries from the pink punches in phase 1. The lever does not count.",
        "In phase 2, use Spread after each spin, then back off.",
        "The slot machine eats the clock. Use EX attacks and your Super when it opens."
      ],
      loadout: {
        weapons: ["Charge", "Spread"],
        super: "Energy Beam",
        charm: "Coffee",
        note: "Spread hits the fan and the slot machine up close. Coffee keeps meter flowing."
      }
    },

    // ---------------- Inkwell Isle II ----------------

    // Baroness Von Bon Bon - Sugarland Shimmy
    "1451300935": {
      hp: [400, 430, 530],
      time: [120, 120, 120],
      phases: [
        { name: "First sweet", text: "Fight one of her candy subjects. On Expert, small jelly beans also roll along the floor." },
        { name: "Second sweet", text: "Another subject joins while jelly beans cross the floor. Keep shooting the subject." },
        { name: "Third sweet", text: "A third subject, and the Baroness now throws pink cotton candy. Parry the cotton candy." },
        { name: "Baroness", text: "Her castle chases you while she throws her head and rolls pink peppermints. Only her body takes damage. On Simple the fight ends after the cotton candy." }
      ],
      tips: [
        "Parry the pink cotton candy in phases 3 and 4 to fill your cards.",
        "Smoke Bomb lets you dash through the jawbreaker and the cupcake.",
        "Use the platform in phase 4 to dodge the head throw and line up shots."
      ],
      loadout: {
        weapons: ["Roundabout", "Chaser"],
        super: "Energy Beam",
        charm: "Smoke Bomb",
        note: "Roundabout and Chaser hit the moving subjects and the Baroness. Smoke Bomb gets you past the big sweets."
      }
    },

    // Beppi the Clown - Carnival Kerfuffle
    "1456125457": {
      hp: [1200, 1550, 1850],
      time: [120, 120, 120],
      phases: [
        { name: "Bumper car", text: "Beppi drives a bumper car and charges at you. Jump or dash through him. Shoot the cardboard ducks above." },
        { name: "Balloon", text: "He floats as a balloon and sends out balloon dogs while the coaster car rushes past. Parry the pink nose of the coaster and the pink dogs." },
        { name: "Carousel horses", text: "Yellow horses fire rows of horseshoes and green horses fire wavy ones. Jump the rows and dash under the low ones." },
        { name: "Giant carousel", text: "His carousel head sends penguins that throw baseballs. This is the hardest part. Use Spread and your Super here." }
      ],
      tips: [
        "Do not end the balloon phase too fast. Its pink nose and dogs are easy parries.",
        "Shoot the ducks. A shot duck cannot hurt you.",
        "Keep Spread and your Super for the giant carousel."
      ],
      loadout: {
        weapons: ["Charge", "Spread"],
        super: "Energy Beam",
        charm: "Smoke Bomb",
        note: "Charge handles phases 1 and 3. Spread hits the balloon and the last carousel up close."
      }
    },

    // Djimmi the Great - Pyramid Peril
    "1460200177": {
      hp: [2200, 2600, 3000],
      time: [120, 120, 120],
      phases: [
        { name: "Chest and pillars", text: "From full health to 85% health. The chest fires swords, gems or sarcophagi. Some shots are pink. Parry them and keep moving. Then fly through the pillar corridor and shoot the face in each pillar." },
        { name: "Sarcophagus", text: "From 15% damage. Djimmi bobs up and down with two eye-planets while mummies fly out. Stay at the top and use bombs." },
        { name: "Cuppet", text: "From 40% damage. He holds a puppet that fires lines of bullets, one pink. The turban fires spirals. Shrink and move through the gaps." },
        { name: "Giant genie", text: "From 75% damage (25% health left). A huge Djimmi with three eye pyramids and ring shots. Dodge the crosses and shoot his body." }
      ],
      tips: [
        "Use the small plane form often. It helps in the pillar corridor and against Cuppet.",
        "Stay at the top and drop bombs to hit Djimmi and the mummies in the sarcophagus part.",
        "Shrink during his scan before the Cuppet part to skip Cuppet and face a short secret part instead."
      ],
      loadout: {
        weapons: ["Charge", "Spread"],
        super: "",
        charm: "",
        note: "Plane fight: your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply. Save the big bomb for Cuppet and the giant genie."
      }
    },

    // Grim Matchstick - Fiery Frolic
    "1432722919": {
      hp: [1200, 1700, 1900],
      time: [120, 120, 120],
      phases: [
        { name: "Dragon", text: "From full health to 92% health. Grim sits on the right and fires ring shots, fireballs and a tail jab. The last ring is pink. Parry it." },
        { name: "Dragon, part 2", text: "From 8% damage. The same attacks with more fireballs. Keep moving across the clouds and shoot between volleys." },
        { name: "Fire marchers", text: "From 37% damage. His tongue becomes a path for marching flames. Stay on the high clouds and lob shots down." },
        { name: "Three heads", text: "From 67% damage. Two more heads fire homing cluster fireballs while the middle head charges a flame. Keep moving and shoot between volleys." }
      ],
      tips: [
        "All 3 parries must come from the pink ring in phase 1.",
        "Lobber and Charge arc over the fireballs and hit Grim from the high clouds.",
        "Do not shoot the cluster fireballs. They split into four."
      ],
      loadout: {
        weapons: ["Charge", "Lobber"],
        super: "",
        charm: "",
        note: "Plane fight: your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply."
      }
    },

    // Wally Warbles - Aviary Action!
    "1428495827": {
      hp: [2000, 2400, 2800],
      time: [120, 120, 120],
      phases: [
        { name: "Wally", text: "From full health to 90% health. He coughs an egg that crosses the screen, turns his head into a glove that fires bullets, then blows feathers. Stay on the left and move in small steps." },
        { name: "Wally, part 2", text: "From 10% damage. The same attacks with faster feathers and eggs. Stay on the left and shoot him between attacks." },
        { name: "Willy", text: "From 25% damage. Wally calls his son. Willy follows you inside a ring of spiked eggs and fires pink electric balls. Shrink to slip through the eggs. Parry the balls." },
        { name: "Wally again", text: "From 48% damage. Willy is down. Wally returns with his egg, laser and feather attacks. Shoot him between attacks." },
        { name: "Stretcher", text: "From 71% damage. Wally rides a stretcher while medics throw pills and he fires junk and a heart. Use bombs from below and parry the pink pills." }
      ],
      phasesByMode: {
        Expert: [
          { name: "Wally", text: "From full health to 75% health. He coughs an egg that crosses the screen, turns his head into a glove that fires bullets, then blows feathers. Stay on the left and move in small steps." },
          { name: "Willy", text: "From 25% damage. Wally calls his son. Willy follows you inside a ring of spiked eggs and fires pink electric balls. Shrink to slip through the eggs. Parry the balls." },
          { name: "Wally again", text: "From 50% damage. Willy is down. Wally returns with his egg, laser and feather attacks. Shoot him between attacks." },
          { name: "Stretcher", text: "From 69% damage. Wally rides a stretcher while medics throw pills and he fires junk and a heart. Use bombs from below and parry the pink pills." }
        ]
      },
      tips: [
        "The Willy part is the best place for parries. Every electric ball is pink.",
        "Do not use your big bomb on Willy. He moves fast and it will miss.",
        "In the stretcher part, stay right under it and use bombs."
      ],
      loadout: {
        weapons: ["Peashooter", "Spread"],
        super: "",
        charm: "",
        note: "Plane fight: your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply."
      }
    },

    // ---------------- Inkwell Isle III ----------------

    // Rumor Honeybottoms - Honeycomb Herald
    "1429976377": {
      hp: [1000, 1200, 1400],
      time: [120, 120, 120],
      phases: [
        { name: "Security bee", text: "Dodge the bee bombs and parry the pink spikes. Climb the moving platforms. Do not let the honey catch you." },
        { name: "Rumor's spells", text: "Shoot her when she lowers her head. Dodge the spells and bee missiles. Parry the pink triangles and sphere." },
        { name: "Plane", text: "She flies a plane with homing fists and a saw. Shoot up with Lobber and stay away from the saw." }
      ],
      tips: [
        "Stay at mid-height with small hops so the rising honey never traps you.",
        "Get your 3 parries from the bee spikes and her pink shapes.",
        "Save a strong Lobber or Charge shot for the plane. Watch for its saw lean."
      ],
      loadout: {
        weapons: ["Lobber", "Charge"],
        super: "Energy Beam",
        charm: "Smoke Bomb",
        note: "Lobber reaches the plane. Charge bursts her. Smoke Bomb gets you out of platform traps."
      }
    },

    // Captain Brineybeard - Shootin' n' Lootin'
    "2": {
      hp: [1000, 1200, 1400],
      time: [120, 120, 120],
      phases: [
        { name: "Dock", text: "From full health to 87% health. He fires pink octopus globs, a barrel, cannons and sends a squid and a shark. Parry the globs and kill the squid fast." },
        { name: "Dock, part 2", text: "From 13% damage. The same attacks with more shots. Keep parrying the globs and watch for the shark fin." },
        { name: "Dock, part 3", text: "From 49% damage. Stay clear of the barrel and the cannonballs and shoot him when he pauses." },
        { name: "The ship", text: "From 78% damage. Shoot the uvula inside the ship. Duck the giant pink laser, dodge the fireballs and the barrel." }
      ],
      tips: [
        "Parry the pink globs early. On Expert each volley also has 2 shots that cannot be parried.",
        "Kill the squid fast and watch for the shark fin.",
        "Shoot the uvula and duck the laser. Do not try to parry it every time."
      ],
      loadout: {
        weapons: ["Charge", "Roundabout"],
        super: "Energy Beam",
        charm: "Smoke Bomb",
        note: "Roundabout hits Brineybeard at dock level. Smoke Bomb covers a missed jump over the barrel."
      }
    },

    // Sally Stageplay - Dramatic Fanatic
    "1456740288": {
      hp: [1100, 1400, 1700],
      time: [120, 120, 120],
      phases: [
        { name: "Wedding", text: "Dodge the corkscrew, fans and parasol. Parry the flying kiss." },
        { name: "Home", text: "More fans and corkscrew, plus baby bottles from the windows and wind-up mice. Keep moving." },
        { name: "Heaven cutout", text: "Shoot the meteor to find a pink star. Parry the star to jump the big wave. This parry does not count." },
        { name: "Curtain call", text: "Sally floats across as an angel. Dodge the parasol and parry the pink roses while you shoot her." }
      ],
      tips: [
        "Get your 3 parries from the flying kiss in phase 1. The star parry does not count.",
        "Use the star parry to clear the big wave, but do not count it.",
        "Read the attack sign above the cutout and keep moving."
      ],
      loadout: {
        weapons: ["Charge", "Roundabout"],
        super: "Energy Beam",
        charm: "Smoke Bomb",
        note: "Roundabout clears the early scenes. Charge hits short phases 3 and 4. Smoke Bomb can dash through the big wave."
      }
    },

    // Werner Werman - Murine Corps
    "1430652919": {
      hp: [1500, 2000, 2100],
      time: [120, 120, 120],
      phases: [
        { name: "Tin can tank", text: "Dodge cherry bombs, ground fire and the charge. Parry the pink gum from the catapult. Use the springboard to jump the charge." },
        { name: "Broken can", text: "Werner is open in the middle. Watch the flame and the bottle-cap saws." },
        { name: "Katzenwagen", text: "The cat swallows Werner. Dodge the paw and falling boards. Shoot the cat and parry the ghost orbs." }
      ],
      tips: [
        "Parry the pink gum from the catapult. The springboard parry does not count for the goal.",
        "Jump right after a cherry bomb lands to clear the ground fire.",
        "Use Spread on Werner while he is open. P. Sugar helps with the parries."
      ],
      loadout: {
        weapons: ["Spread", "Lobber"],
        super: "Energy Beam",
        charm: "P. Sugar",
        note: "Spread melts Werner up close. Lobber hits over the can. P. Sugar widens the parry window."
      }
    },

    // Dr. Kahl's Robot - Junkyard Jive!
    "1452935394": {
      hp: [1250, 2075, 2640],
      time: [120, 120, 120],
      phases: [
        { name: "Robot parts", text: "Shoot the head, chest and belly while you dodge the laser. Parry the pink bots to stop their vertical laser. Then shoot the heart." },
        { name: "Flying head", text: "The robot head flies back and forth and drops homing bombs. Keep shooting it." },
        { name: "Dr. Kahl", text: "Kahl fires gem bursts while electric walls close in from top and bottom. Use the small plane to slip through the gaps." }
      ],
      tips: [
        "Get your 3 parries from the pink bots before you destroy the chest. They go away with it.",
        "Pick a part order and stick to it. The belly first removes the homing bombs.",
        "Save your big bomb for phase 3 and stay near the middle so you can move up or down."
      ],
      loadout: {
        weapons: ["Peashooter", "Spread"],
        super: "",
        charm: "",
        note: "Plane fight: your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply."
      }
    },

    // Cala Maria - High Seas Hi-Jinx!
    "1446558823": {
      hp: [1900, 2500, 3000],
      time: [120, 120, 120],
      phases: [
        { name: "Mermaid", text: "She fires fire-fish volleys, pink pufferfish and ghost pirates. Parry the pink pufferfish for your parries." },
        { name: "Gorgon", text: "She becomes a Gorgon with a stone gaze. Look away or shrink when her eyes flash. Dodge the skull bubbles." },
        { name: "Cavern", text: "The screen scrolls through spikes and coral while skull bubbles drift. Focus on staying safe and finish her." }
      ],
      tips: [
        "Get your 3 parries from pink pufferfish in phase 1. Wait for more if you need them.",
        "Do not shoot at the stone gaze. Move or shrink until it ends.",
        "Use your big bomb for the ghost pirates or the cavern."
      ],
      loadout: {
        weapons: ["Peashooter", "Charge"],
        super: "",
        charm: "",
        note: "Plane fight: your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply."
      }
    },

    // Phantom Express - Railroad Wrath
    "5": {
      hp: [1080, 1350, 1350],
      time: [120, 120, 120],
      phases: [
        { name: "Blind Specter", text: "The specter bangs the ground and sends bouncing eyeballs. Shoot the eyeballs and parry the pink latches to move the cart." },
        { name: "Conductor", text: "A skeleton conductor attacks from the second car. Keep shooting and parry the pink objects." },
        { name: "Lollipop ghouls", text: "Two skeletons lean out of the third car. Burn them down and dodge their attacks." },
        { name: "Train head", text: "The ghost train head appears and the train speeds up. Parry its tail and use Invincibility to finish." }
      ],
      tips: [
        "P. Sugar parries the cart latches for you. That moves the cart and builds meter.",
        "Parry the pink ingots. They are your main meter source for EX attacks.",
        "Stay off the platform edges. In phase 4, parry the train tail when you can."
      ],
      loadout: {
        weapons: ["Crackshot", "Spread"],
        super: "Invincibility",
        charm: "P. Sugar",
        note: "Crackshot follows the cars. Spread burns the ghouls. P. Sugar keeps the cart moving."
      }
    },

    // ---------------- Inkwell Hell ----------------

    // King Dice - All Bets Are Off!
    "1465296077": {
      hp: [null, 600, 750],
      time: "1:00 for King Dice + 1:00 for each mini-boss (4:00 with 3 mini-bosses)",
      phases: [
        { name: "Dice board and King Dice", text: "Parry the die to move 1 to 3 squares. Fights are on squares 1 to 9. Heart squares give 1 HP back and SAFE skips a fight. Fight at least one mini-boss from each group: 1, 2, 3; 4, 5, 6; 7, 8, 9. Then in the King Dice fight, parry through the line of cards (4 pink hearts) or hide behind the hand, and shoot King Dice." }
      ],
      tips: [
        "Take the short route: 2 Chips Bettigan, 4 Pip and Dot and 8 Mangosteen.",
        "Land on heart squares so you reach King Dice with 3 HP or more.",
        "Save Invincibility for the card line. Then hit King Dice with Lobber and Roundabout."
      ],
      loadout: {
        weapons: ["Lobber", "Roundabout"],
        super: "Invincibility",
        charm: "Smoke Bomb",
        note: "Smoke Bomb dodges the mini-boss attacks and the card line."
      }
    },

    // The Devil - One Hell of a Time
    "1466688317": {
      hp: [null, 1900, 2100],
      time: [120, 180, 180],
      phases: [
        { name: "Throne room", text: "He throws pitchforks and turns into animals. Shoot him. Parry the pink projectile and jump-dash the arm squeeze. Clear the imps." },
        { name: "Giant head", text: "The head floats over five platforms and drops poker chips. The eye that wells up shows where the bomb goes. Shoot the eyes." },
        { name: "Demon summons", text: "Two platforms drop. Fat demons spit skulls and imps dive. Kill the adds fast and keep shooting the Devil." },
        { name: "Crying", text: "One platform is left. He cries pink tears while chips fall. Parry the pink tears and finish him." }
      ],
      tips: [
        "Kill the imps first. They kill more runs than the Devil does.",
        "In phase 2, watch the eye to see which side the bomb comes from and stand on the other side.",
        "Save your Super for the last two phases. Parry the pink tears to stay in the air."
      ],
      loadout: {
        weapons: ["Roundabout", "Spread"],
        super: "Invincibility",
        charm: "Smoke Bomb",
        note: "Roundabout hits at odd angles. Spread melts him when he sits still. Invincibility and Smoke Bomb cover the late phases."
      }
    },

    // ---------------- Inkwell Isle IV (DLC) ----------------

    // Esther Winchester - High-Noon Hoopla
    "1511943573": {
      hp: [2250, 2850, 3200],
      time: [120, 120, 120],
      phases: [
        { name: "Saloon", text: "She fires oil pellets that turn into snakes, drops a giant cactus on half the screen and her vulture drops dynamite. Kill the vulture and move to the free half." },
        { name: "Vacuum", text: "She pulls you in and fires safes that burst into cash. Back away, parry the pink pieces and shoot her when she is low." },
        { name: "Steak spit", text: "She spits steaks on loops while bean cans block the way. Slip through in the small plane. Parry pink steaks." },
        { name: "Hot-dog can", text: "Two chains of sausages move up and down while the can spits jalapeños, one pink. Slip through the gaps and parry the pink one." }
      ],
      tips: [
        "Use the small plane in phases 1 to 3. Its hitbox is smaller.",
        "Kill the vulture before it drops its dynamite.",
        "Parry pink jalapeños in phase 4 to refill your cards."
      ],
      loadout: {
        weapons: ["Peashooter", "Chaser"],
        super: "",
        charm: "",
        note: "Plane fight: bombs hit her when she is low. Your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply."
      }
    },

    // Glumstone the Giant - Gnome Way Out
    "1523429320": {
      hp: [1150, 1500, 1700],
      time: [120, 120, 120],
      phases: [
        { name: "Mountain top", text: "Rock pillars rise and fall while geese, gas clouds and gnomes attack. Duck for the geese and parry the pink gas." },
        { name: "Puppets", text: "Pillars flatten and two hand puppets throw a coin bag. Only the puppets take damage. Parry the pink gnomes." },
        { name: "Inside his stomach", text: "You ride skull platforms over acid and shoot the ulcer. Parry the cowbell to raise sunken platforms. On Simple the fight ends at the puppets." }
      ],
      tips: [
        "Use Heart Ring. This fight has many easy parries that heal you.",
        "In phase 1, stay on the pillars and duck when the geese sign shows.",
        "In phase 3, check which skull is sunk before you jump. Parry the cowbell to bring it back."
      ],
      loadout: {
        weapons: ["Peashooter", "Spread"],
        super: "Energy Beam",
        charm: "Heart Ring",
        note: "Peashooter and Spread give steady damage. Heart Ring turns the pink objects into HP."
      }
    },

    // The Moonshine Mob - Bootlegger Boogie
    "1518081307": {
      hp: [975, 1255, 1455],
      time: [120, 120, 120],
      phases: [
        { name: "Spider mobster", text: "From full health to 66% health. The spider fights from a barrel while fly goons and moonshine barrels attack. Parry the pink barrels and shoot the spider." },
        { name: "Light bug", text: "From 34% damage. The firefly sprays gas and sound waves. Parry the pink ones and shoot it down." },
        { name: "Anteater", text: "From 68% damage. He lunges with a pink tongue and slams his body. Parry the tongue, jump the lunge and shoot between attacks. Finish the snail announcer with EX attacks." }
      ],
      tips: [
        "Moonshine barrels and gas clouds are your parry objects. Bank 3 parries there.",
        "This is one of the easier DLC bosses for an S rank.",
        "Kill the fly goons and the light bug. Do not take small hits."
      ],
      loadout: {
        weapons: ["Peashooter", "Chaser"],
        super: "Energy Beam",
        charm: "Heart Ring",
        note: "Chaser hits the fly goons. Heart Ring turns the many pink barrels into HP."
      }
    },

    // Mortimer Freeze - Snow Cult Scuffle
    "1527591209": {
      hp: [1350, 1650, 1850],
      time: [120, 120, 120],
      phases: [
        { name: "Ice palace", text: "He floats side to side with icicles, a whale slam and homing tarot cards. Shoot up and parry the pink cards." },
        { name: "Snow monster", text: "First a fridge spits ice cubes and popsicles, then a rolling body bounces around. Shoot the cubes' core and parry pink popsicles." },
        { name: "Snowflake", text: "Five platforms turn around him while he fires lasers, buckets and ice cream cones. Parry the pink bucket and shoot him." }
      ],
      tips: [
        "Pink tarot cards in phase 1 and the pink bucket in phase 3 are your safest parries.",
        "In phase 2, beat the fridge part first. The rolling part is a dodge test.",
        "Move early on the turning platforms so you are ready for the laser."
      ],
      loadout: {
        weapons: ["Peashooter", "Chaser"],
        super: "Energy Beam",
        charm: "Heart Ring",
        note: "Chaser keeps damage on him while you dodge. Heart Ring heals on pink parries."
      }
    },

    // The Howling Aces - Dog Gone Dogfight
    "1530096313": {
      hp: [1100, 1400, 1600],
      time: [120, 120, 120],
      phases: [
        { name: "Bulldog", text: "You fight Bulldog's plane from the wings of your own. Only Bulldog takes damage. Parry pink bone tattoos and shoot down hydrant missiles." },
        { name: "Yankee Yippers", text: "Four jetpack puppies orbit you, each with its own HP. Shoot them down and parry the pink letters." },
        { name: "Chinook", text: "The dog plane sweeps lasers, then the screen turns 90 degrees and bowls fall. Shoot the lasers and parry the pink laser." }
      ],
      tips: [
        "Pink bones in phase 1 and pink letters in phase 2 are your parries.",
        "In phase 3, shoot the lasers. They count as boss damage.",
        "When the screen turns, move with the turn, not against it."
      ],
      loadout: {
        weapons: ["Chaser", "Peashooter"],
        super: "",
        charm: "",
        note: "Plane fight: your meter buys bombs (1 card) and a big bomb (5 cards). Charms do not apply."
      }
    },

    // Chef Saltbaker - A Dish to Die For
    "1566994171": {
      hp: [1400, 1500, 1700],
      time: [180, 180, 180],
      phases: [
        { name: "Kitchen table", text: "He uses the ingredients: sugar cubes, lime slices, animal cookies and berries while a flame hops around. Parry pink cubes and shoot the cookies." },
        { name: "Giant Saltbaker", text: "He holds you in his palm. Pepper shakers sneeze peppercorn. Destroy a shaker and launch it at him for big damage. Parry pink peppercorn." },
        { name: "Salt clones", text: "Two bouncing salt clones and floor saws. Shoot the clones. They share his health and time out after 24 bounces." },
        { name: "Heart", text: "Salt tornadoes close in while platforms fall. Shoot his bouncing heart. When it turns pink, parry it and keep shooting." }
      ],
      tips: [
        "In phase 2, destroy the pepper shakers and launch them at Saltbaker. That is your main damage.",
        "In phase 4, keep shooting the heart, not the tornadoes.",
        "Save your Super for phase 3 or the heart in phase 4."
      ],
      loadout: {
        weapons: ["Peashooter", "Chaser"],
        super: "Invincibility",
        charm: "Heart Ring",
        note: "Chaser keeps damage on the moving heart. Heart Ring heals on the many pink objects."
      }
    }
  },

  // ---------------- Run 'n Gun ----------------
  // Coins take the place of the Super meter goal. No shots fired earns P.
  runs: {
    // Forest Follies
    "1464969490": {
      coins: [
        "Above a floating platform just after the first tree stump.",
        "Above the second fallen log, which works as a bridge.",
        "Above the pink spiked ball on a fallen log. Parry the ball to reach it.",
        "On the high platform after the long gap. Jump and dash to it.",
        "On the small platforms after the Acorn Maker."
      ],
      tips: [
        "Take Smoke Bomb. It lets you dash past enemies.",
        "At the Acorn Maker, use Invincibility or parry a pink spore and dash over the machine.",
        "Parry pink butterflies if you need meter. Do not shoot."
      ],
      note: "The Acorn Maker is the mid-boss. The exit has no boss."
    },

    // Treetop Trouble
    "1464969491": {
      coins: [
        "Up high about halfway through the first area. Parry the pink bug or jump-dash from the slope.",
        "At the far right of the first area, behind the mushrooms.",
        "Half hidden behind a leaf on the right side of the tree climb.",
        "Just above the top exit. Jump from a mosquito leaf and grab it fast.",
        "On a low platform under the leaf platforms, halfway through the open section."
      ],
      tips: [
        "Smoke Bomb helps you skip the enemies.",
        "At the Dragonfly, stand on the top mosquito leaf, jump high and dash past it.",
        "Parry pink beetles or butterflies for meter. Avoid the rest."
      ],
      note: "The Dragonfly is the end mid-boss."
    },

    // Funfair Fever
    "1499704951": {
      coins: [
        "Up high in the middle of the trampoline tent. Use the trampoline.",
        "Above a box after the first tent, where clowns roll on balls.",
        "On a low platform in the second set of target platforms in the second tent.",
        "Near a ball-rolling clown below the first box after the second tent.",
        "Above the '&' platform in the moving letters sequence."
      ],
      tips: [
        "Pink balloons can be parried again and again for meter.",
        "At the Cannon Wall, parry a pink cannonball on the top platform and dash past.",
        "At the Hot Dog, wait for the platform to rise, then jump and dash past."
      ],
      note: "Three mid-bosses: Cannon Wall, Shooting Range and Hot Dog."
    },

    // Funhouse Frazzle
    "1496818712": {
      coins: [
        "About halfway along the first two-floor corridor.",
        "In the cannon-star hallway.",
        "Also in the cannon-star hallway, on the other floor.",
        "Just before the first giant tuba.",
        "Just in front of the last tuba."
      ],
      tips: [
        "Smoke Bomb lets you dash through the giant toy ducks. You can also duck under them.",
        "At each Two-Mouthed Wall, wait for the mouth to open and dash over the cars.",
        "Parry the pink cards to switch gravity and dash through the open mouth."
      ],
      note: "The Two-Mouthed Wall and the Tuba each show up twice. The last wall is the end."
    },

    // Rugged Ridge
    "1464969492": {
      coins: [
        "On the gold hanging platform right after the second spinning flame.",
        "Below and to the right of the goat's pillar after the stone cat. Ride the scale down and jump-dash to it.",
        "In the elevator. Grab it as you go down.",
        "Under a stone arch just after the first gate.",
        "On a low platform near a spinning flame, halfway through the Cyclops chase."
      ],
      tips: [
        "Bait a goat's pickaxe throw, then jump and dash over the goat.",
        "At a stone lion, stay close during the roar, then jump and dash over its head.",
        "The Cyclops cannot be hurt. Stay ahead of it and keep moving."
      ],
      note: "The last part is a chase with the Cyclops. There is no boss to beat."
    },

    // Perilous Piers
    "1464969493": {
      coins: [
        "Above the first low platform near the start of the drop. Dash or parry to reach it.",
        "Above the second giant crab on the beach.",
        "Above the pink-topped buoy you parry on the pier.",
        "Inside the boat cabin at the far end of the pier.",
        "Above the water halfway through the octopus ride. Parry the pink crystal or a shrimp to reach it."
      ],
      tips: [
        "Parry the pink gem in the octopus's anchor to make it smash the rocks. Keep parrying or it sinks.",
        "Save HP for the pier. Smoke Bomb helps with the enemies at the start.",
        "Do not shoot. Parry pink fish, starfish and shrimp to refill your cards."
      ],
      note: "The last part is an octopus ride. There is no boss at the end."
    }
  }
};

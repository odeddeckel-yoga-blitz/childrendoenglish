/* Simon Says — actions and level-3 pairs (shared by game.js, e2e/simon-says.spec.js and scripts/simon-says-audio.py).
   Pictures: our own drawings (scripts/art/games.mjs), /games/simon-says/img/<id>.webp: the whole action is in the picture. SIMILAR actions never share a round.
   Clips (Piper, whisper-checked, /games/simon-says/audio/<slug>.mp3): "Simon says, clap your hands!" and the trap
   "Clap your hands!" for every action, and level 3's fixed pairs: SAYS_PAIRS with "Simon says", TRAP_PAIRS without. */
window.SIMON_DATA={
  ACTIONS:{
   "clap": {
    "say": "clap your hands"
   },
   "wave": {
    "say": "wave"
   },
   "run": {
    "say": "run"
   },
   "walk": {
    "say": "walk"
   },
   "swim": {
    "say": "swim"
   },
   "dance": {
    "say": "dance"
   },
   "climb": {
    "say": "climb"
   },
   "sleep": {
    "say": "sleep"
   },
   "laugh": {
    "say": "laugh"
   },
   "cry": {
    "say": "cry"
   },
   "yawn": {
    "say": "yawn"
   },
   "wink": {
    "say": "wink"
   },
   "sneeze": {
    "say": "sneeze"
   },
   "hug": {
    "say": "hug"
   },
   "write": {
    "say": "write your name"
   },
   "ride": {
    "say": "ride a bike"
   }
  },
  SIMILAR:[["run", "walk"], ["laugh", "cry"], ["yawn", "sleep"]],
  SAYS_PAIRS:[["clap", "ride"], ["clap", "wave"], ["climb", "cry"], ["climb", "laugh"], ["climb", "run"], ["climb", "sneeze"], ["climb", "swim"], ["cry", "climb"], ["cry", "hug"], ["cry", "walk"], ["dance", "clap"], ["dance", "laugh"], ["dance", "ride"], ["dance", "run"], ["dance", "sleep"], ["laugh", "swim"], ["laugh", "wink"], ["laugh", "yawn"], ["ride", "climb"], ["run", "laugh"], ["run", "sleep"], ["run", "swim"], ["run", "wave"], ["run", "wink"], ["run", "write"], ["sleep", "clap"], ["sleep", "sneeze"], ["sneeze", "swim"], ["swim", "dance"], ["swim", "wave"]],
  TRAP_PAIRS:[["walk", "climb"], ["wave", "cry"], ["wave", "sneeze"], ["wave", "yawn"], ["cry", "wink"], ["dance", "wink"], ["ride", "wink"], ["run", "wink"], ["walk", "wink"], ["write", "climb"], ["write", "sneeze"], ["write", "wink"], ["yawn", "climb"], ["yawn", "hug"], ["yawn", "wave"]]
};

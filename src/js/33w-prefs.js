/* ---------- decision preferences: how much players lean towards each choice ----------
   Every number that shapes a player's choices lives here, under its own name, with what it means.
   Two entries with the same value are still separate knobs: change one and the other stays.
   Only the "how much" is here; where things happen (distances, times, zones) stays in the code that uses it.
   Habit bonuses are added to an option's value (an option is worth roughly 0 to 0.3).
   Factors (×) scale an option's value through tilt(): above 1 more attractive, below 1 less. */
const PREF = {
  form: {
    bold: 0.012, // in form or lifted: + per point of form on shots, dribbles, through balls and crosses
    safe: 0.006 // ... and − per point on plain passes
  },
  /* the value of a shot: its chance of going in × these factors */
  shotValue: {
    scale: 3, // × chance of scoring
    close: 1.2, // × inside 17 m
    far: 0.72, // × beyond 24 m
    farRocket: 1.5, // × beyond 24 m, Long-range rocket
    rocket: 1.4, // × beyond 20 m, Long-range rocket (on top of the above)
    egoBase: 0.8, // × (this + egoAdd × ego)
    egoAdd: 0.45,
    style: 0.7, // Shoot on sight: × (1 + this × familiarity)
    ment: 0.1 // × (1 + this × mentality)
  },
  shoot: {
    ego: 0.03, // per point of ego above or below average
    cutIn: 0.04, // just cut inside with room to shoot (× how much room he has)
    cutInSho: 0.16, // ... plus this much times (shooting + technique) / 200
    cutInWeak: 0.4, // ... × this when the ball has ended up on his weaker foot
    rocket: 0.015, // Long-range rocket, from distance
    close: 0.01, // close to goal
    style: 0.008 // the team plays Shoot on sight
  },
  drib: {
    show: 0.012, // Showboat
    ego: 0.01, // per point of ego above or below average
    space: 0.014, // time and space with grass ahead
    spaceDrb: 0.012, // ... plus this much times dribbling / 100
    spaceCnf: 0.008, // ... plus this much times confidence
    spaceDef: -0.006, // ... a defender is less keen
    step: 0.006, // stepping forward with the ball in his own half
    stepCmp: 0.012, // ... plus this much times composure
    stepEgo: 0.006, // ... plus this much times ego
    stepWideBack: 0.008, // ... a full-back more so
    stepNervy: 0.01, // pressed and not composed: this much times (1 − composure) against carrying it
    line: 0.012, // a wide man running down the line
    lineCrosser: 0.01, // ... a Crosser more so
    lineWing: 0.008, // ... the team plays Wing play
    lineInside: 0.01, // ... less for a player who Cuts inside
    lineFootIn: 0.006, // ... less when his strong foot is on the inside
    cutInside: 0.015, // cutting in, for a player who Cuts inside
    cutFoot: 0.008, // cutting in onto his strong foot
    cutFootSho: 0.01, // ... plus this much times shooting / 100
    cutFootEgo: 0.008, // ... plus this much times ego
    recut: 0.4 // cutting in again straight after a cut: the dribble is worth × this for each cut he has already made
  },
  clear: {
    panic: 0.02 // pressed: this much times (1 − composure) towards just clearing it
  },
  cross: {
    deep: 0.028, // near the byline (scaled by how deep he is)
    wing: 0.01, // the team plays Wing play
    crosser: 0.012, // Crosser
    inside: 0.008, // less for a player who Cuts inside
    byline: 1, // × a ball in from near the byline (no change)
    earlyDeep: 0.55, // × an early ball in from deep
    earlyDeepKeen: 0.8 // × ... for a Crosser or a Wing play team
  },
  cutback: 0.008, // pulling it back from the byline
  layoff: {
    base: 0.05, // the planned first-time lay-off to the man the passer had in mind
    aw: 0.03 // ... plus this much times awareness
  },
  downLine: {
    base: 0.012, // a ball down the line to the winger
    wing: 0.014, // ... the team plays Wing play
    play: 0.004 // ... Playmaker
  },
  switchPlay: {
    base: 0.008, // a switch to the free side when the ball side is crowded
    aw: 0.012, // ... plus this much times awareness
    pasDiv: 4000 // ... plus (passing − 50) / this
  },
  wideMan: {
    wing: 0.014, // a pass to the man out wide in their half, Wing play team
    other: 0.006 // ... any other team
  },
  throughPlay: 0.012, // a through ball, Playmaker
  pass: {
    shortClose: 0.3, // Tiki-taka: × (1 + this × familiarity) for passes under 18 m
    shortLong: 0.3, // Tiki-taka: × (1 − this × familiarity) for passes over 28 m
    direct: 0.45, // Direct: × (1 + this × familiarity) for passes gaining 12 m+
    counterFwd: 1.35, // on a counter: × forward passes
    counterBack: 0.6, // on a counter: × backward passes
    counterBreak: 0.3, // Counter style, on a counter: × (1 + this × familiarity) forward
    counterOutlet: 0.35, // Counter style, no counter: × (1 + this × familiarity) to the out-ball
    cutback: 1.25, // × a pass that is a cutback
    wing: 0.35, // Wing play: × (1 + this × familiarity) to a wide man
    backToKeeper: 0.5, // × a pass back to his keeper when pressed
    keeperLongDirect: 1.6, // keeper with the ball in his hands: × long, Direct or Shoot on sight
    keeperLongShort: 0.6, // ... Tiki-taka
    keeperLongCounter: 1.3, // ... Counter
    keeperLongOther: 1.1, // ... any other style
    egoBase: 1.12, // × (this − egoCut × ego): egoists look past team-mates
    egoCut: 0.25
  },
  through: {
    counter: 1.6, // × on a counter
    direct: 0.5, // Direct: × (1 + this × familiarity)
    counterStyle: 0.4, // Counter style, on a counter: × (1 + this × familiarity)
    ment: 0.15, // × (1 + this × mentality), from −1 defensive to +1 attacking
    play: 1.6 // × Playmaker
  },
  /* how loosely he picks among his options: higher = more often not the best one */
  choose: {
    base: 0.008,
    conf: 0.12, // − this times confidence in the moment
    aw: 0.03, // + this times (1 − awareness)
    fam: 0.015, // + this times (1 − familiarity with the plan)
    nerves: 0.012, // pressed: + this times (1 − composure)
    wobble: 0.01, // the team has just conceded
    form: 0.012 // + this per point of bad form or mood
  },
  /* the game plan's dials, one step from normal */
  plan: {
    lineOff: 8, // metres the back line moves without the ball
    lineOn: 4, // and with it
    pressZone: 18, // metres the pressing zone grows or shrinks
    pressLegs: 0.6, // how much faster pressing high tires them (and sitting off spares them)
    manGap: 1.3, // metres a man-marker stands off his man
    manCushion: 16, // + this times how much quicker his man is (0 to 0.6)
    dblBack: 8, // metres deeper a doubling midfielder stays when we have the ball
    pressMan: 5 // metres further (or less far) a second man goes to help press
  },
  /* keepers and one-on-ones (33-shooting.js, gkDuel in 35a-duels.js) */
  keeper: {
    cover: 0.012, // metres of goal he fills per point of reach over 20, before he has moved
    block: 0.35, // extra metres when he's right on top of the shooter, half of it from reflexes
    blockAt: 7, // metres from the shooter where that starts
    atHim: 0.5, // how often a hopeless finisher hits it towards the keeper up close (less with shooting)
    atHimD: 18, // only inside this distance
    duel: 0.5, // even chance when the dribbler and the keeper are equally good
    duelStep: 90, // rating points between them for the whole way from even to certain
    shootOut: 0.8 // how much sooner a man who can't dribble shoots with only the keeper to beat
  },
  /* a save that isn't enough: he gets a hand to it and it goes in anyway (squirms, 33-shooting.js) */
  squirm: {
    base: 0.03,
    pace: 0.008, // + this for every m/s over 17
    hands: 0.0025, // + this for every point of handling under 60 (and − above it)
    tip: 0.04, // fingertips only
    max: 0.25
  },
  /* tired legs (33v-legs.js) */
  legs: {
    start: 60, // energy at kick-off for somebody with no freshness at all; 100 when fully fresh
    use: 3, // how fast a match empties the legs
    late: 0.8, // this much faster by the 90th minute, growing from the 55th
    stale: 120, // a player at 60 freshness tires (100 − 60) / this faster
    from: 70, // below this it starts to show
    pace: 0.2, // pace lost with nothing left
    pass: 0.07, // extra passing error with nothing left
    shot: 1.4, // extra spread on a shot
    duel: 0.13, // off his chance in a duel
    touch: 0.12, // extra chance of a heavy first touch
    mark: 2.5, // metres further off his man
    react: 0.6, // this much slower to react off the ball
    weekBase: 6, // what a full match takes out of anyone's week
    week: 0.14, // + this share of the energy he used
    super: 0.05 // what a supersub gains
  },
  /* how the other manager reacts during a match (38d-managers.js); a stubborn one never does */
  mgr: {
    known: { sharp: 3, steady: 6 }, // season goals that earn our man a marker from kick-off
    rate: 0.8, // and at least this many a match
    seen: { sharp: 3, steady: 4 }, // what our man has done today (goal 2, chance 1) before he acts
    wait: { sharp: 3, steady: 12 }, // minutes before he does
    deep: { sharp: 6, steady: 8 }, // still hurting them while marked: the line drops too
    late: { sharp: 65, steady: 75 }, // from this minute the score decides his mentality
    gap: 6 // minutes between two changes
  },
  /* player instructions (33y-instructions.js): each is scaled by how closely he follows it (0.2 to 1) */
  ins: {
    followBase: 0.6, // how closely an average player follows an instruction
    followPro: 0.45, // + this times professionalism
    followEgo: 0.4, // − this times ego
    followTrait: 0.2, // ± when a trait suits it or goes against it
    shoot: 0.8, // Shoot when he can: a shot inside 30 m is worth × (1 + this)
    shootLess: 0.5, // Work it closer: a shot is worth × (1 − this) beyond 16 m, less so closer in
    passBold: 0.03, // Look for the killer ball: + on through balls, long balls and balls down the line
    passSafe: 0.012, // ... and − on a plain short pass (Keep it simple flips both)
    drib: 0.03, // Take his man on: + on a dribble
    cutIn: 0.04, // Cut inside: + on cutting in
    line: 0.02, // ... − on carrying it down the line
    cross: 0.025, // ... − on a cross (Stay wide and cross flips all three)
    fbCarry: 0.012, // Overlap: + on a full-back carrying it forward
    runBehind: 1, // Run in behind: × (1 + this) on runs and on the shoulder of the last man
    dropDeep: 0.9, // Drop deep: × (1 + this) on coming short (Run in behind lowers it)
    overlap: 1, // Overlap: × (1 + this) on overlapping runs (Stay back lowers it)
    stepTight: 0.35, // Step out to his man: marks this much tighter and further from the line
    holdGap: 8, // Hold the line: at most this many m in front of the line (shrinks as he follows it)
    sayChance: 0.35 // chance the commentator mentions an instructed moment, when he's allowed to
  },
  /* headers in open play: when a player who wins a high ball heads it on instead of bringing it down */
  head: {
    contested: 0.75, // chance he heads it rather than controls it, with an opponent right on him
    tooHigh: 0.45, // ... with nobody on him but the ball above chest height
    easy: 0.12, // ... when he could just as well bring it down
    aerialUp: 0.25, // + for the aerial trait or being tall: he likes going with his head
    knockDown: 0.55, // in the box from a cross: chance he heads it back across when the angle is poor and a team-mate is better placed
    defMate: 0.6, // a calm defender with time: chance he heads a cross to a team-mate, × his composure and awareness
    forward: 0.06, // value bonus per 10 m a header moves the ball towards goal
    free: 0.25, // value bonus for a receiver with nobody near him
    runner: 0.2 // value bonus for flicking it on into a team-mate's run
  },
  /* running with the ball: factors (×) on a carry's value, unless marked + */
  carry: {
    wideInside: 1.35, // a wide man coming inside, Cuts inside
    wideInsideCrosser: 0.8, // ... Crosser (he'd rather go down the line)
    invertIn: 1.2, // inverted winger (strong foot on the inside) coming in: this + invertInSho × shooting / 100
    invertInSho: 0.3,
    classicIn: 0.9, // a classic winger coming inside
    lineCrosser: 1.3, // down the line, Crosser
    lineStyle: 0.3, // down the line, Wing play: × (1 + this × familiarity)
    lineInvert: 0.92, // down the line, inverted winger
    lineClassic: 1.08, // down the line, classic winger
    acrossLook: 1.4, // cutting across his marker: the better look at goal is worth this + acrossEgo × ego
    acrossEgo: 0.6,
    egoBase: 0.9, // × (this + egoAdd × ego)
    egoAdd: 0.25,
    show: 1.3, // Showboat
    short: 0.1, // Tiki-taka: × (1 − this × familiarity)
    counter: 1.3, // on a counter, heading forward
    ment: 0.1, // × (1 + this × mentality)
    keepGoing: 0.03 // + for carrying on the way he set off
  },
  /* a moment of magic: + on the option the inspiration fits */
  spark: {
    burstRun: 0.06, // burst: a long run forward
    passKiller: 0.035, // vision: a through ball or a ball to a runner
    shot: 0.08, // the shooter wants a go
    burstShot: 0.05, // burst: shoot when in range
    burstRecycle: -0.03 // burst: don't play it back
  },
  /* a clearance near his own goal: its value is (val × these) − the rest */
  clearValue: {
    gain: 0.2, // × the value where it lands
    loss: 0.6, // × the danger if they win it there
    here: 0.12, // × the danger of losing it where he stands (taken off: he'd rather get rid of it)
    calm: 0.035, // − × (composure + passing / 100 − 0.9): calm players play out
    short: 0.02, // − × familiarity, Tiki-taka
    pressed: 0.02 // − when not under real pressure
  },
  /* headers to a team-mate and throw-ins: their own worth (0 to about 1) × this, to sit beside open-play options */
  side: { scale: 0.3 },
  /* goal kicks: the chance of going long, before familiarity and pressing are counted */
  goalKick: { short: 0.12, wing: 0.4, direct: 0.7, shoot: 0.5, other: 0.35, pressed: 0.2 },
  /* fouls on a missed tackle: how clean a beat by a better dribbler is, and when the referee plays advantage */
  foul: {
    cleanBeat: 2.5, // per point of skill gap, the foul chance shrinks by this much...
    cleanMin: 0.3, // ...down to this share
    hothead: 0.7, // temper above this still lunges
    advFrom: 0.62, // advantage from this far up the pitch (share of its length)
    redThrough: 0.4, // a foul that puts down a man through on goal: chance of a straight red...
    redReckless: 0.15, // ...and for a slide from behind that puts him down
    redTemper: 0.8 // a hothead's chance grows with his temper by up to this share
  }
};

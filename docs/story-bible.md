# Sunline City — Story Bible

## The campaign: *The Harbor Line* (0.17)

### Premise (three sentences a player can repeat)

Jules Vale comes home to Sunline City broke, just as developer Victor Crane
shuts down the family ferry and takes its bell. Jules takes courier work to
get by, then learns Crane hired them to deliver the forged paperwork that
closed the ferry. Jules and their friends steal the bell back, expose Crane
before the council vote, and the player chooses whether the bell rings again
or is sold to save the harbor with money instead.

### Why the old story was replaced

The previous campaign ("Third Bell" plus Chapter 4, "Low Water") never told
the player who they were, why they were helping, or what the bell meant
until long after it asked for emotional investment. Dialogue was written as
poetry first and information second: characters spoke in images, skipped
names and motives, and the player character never spoke at all. Andie's
verdict, 24 December 2026: "They're saying words, but it isn't coherent."

Rules for the rewrite, applied to every line:

1. Every scene answers, in plain words: **who is talking, what they want,
   what just changed, and what Jules does next.**
2. Jules speaks. A silent protagonist cannot ask the questions the player
   is asking.
3. No metaphor is allowed to carry plot information. Color is fine;
   confusion is not.
4. Every mission objective on the HUD is a sentence the intro cutscene
   already said out loud.
5. Names are used constantly, because players meet people minutes apart.

### Protagonist

**Jules Vale, 29.** Grew up in Sunline City, grandchild of Rosa Vale, the
ferry captain who started the "third bell" tradition: two bells meant the
ferry was leaving, a third meant *run, we'll wait for you* — rung for night
shift workers sprinting down the pier. Jules left at 23 to drive delivery
routes on the mainland, lost that job when the depot closed, and is behind
on rent with no savings. Aunt Inez called: the ferry is being shut down.
Jules comes home with one bag, no car, and no plan — which is why courier
work, and then Dana's money, is tempting.

Voice: dry, direct, asks plain questions. Loyal before clever. The arc is
not "become a hero"; it is "stop running errands for whoever pays and pick
a side."

### Antagonist

**Victor Crane, 58**, founder of Meridian Shores, a resort developer. He
wants the Bayview marina and pier for a private resort and hotel. The ferry
route and its bell are the public symbol standing in his way: as long as
the town loves the ferry, the council won't approve his marina buyout. So
he forged a safety report to get the ferry shut down, bought the route
cheap, and plans to melt the bell down quietly so there is nothing left to
rally around. He is polite, patient, and genuinely believes money is the
same thing as help. He never shouts; he makes offers.

His fixer is **Dana Cross, 34**, who hires local couriers so Meridian's
name never appears on the paperwork. Dana is not evil — she is professional,
funny, and loyal to the paycheck. Her betrayal of Jules is not personal,
which is exactly what makes it sting. She defects at the end when Crane
orders her to destroy evidence, because that crosses from "business" into
"crime she can be blamed for."

### Supporting cast

| Character | Role | Wants | Voice |
| --- | --- | --- | --- |
| **Inez Mora** | Jules's aunt, ferry captain, Rosa's daughter | The ferry running and her mother's bell back where it belongs | Blunt, warm, nautical without being cryptic |
| **Sol Venn** | Jules's childhood best friend; radio repair, pirate radio | To help Jules and to be useful to the night shift that raised him | Fast, funny, explains things in plain words because he fixes things |
| **Rey Venn** | Sol's cousin, minds the radio shop | A quiet life and Sol not getting arrested | Deadpan |
| **Mina** | Palm Grocery owner | Her shop and her street to survive the resort | Practical, generous, keeps receipts |
| **Juno** | Harborlight Diner cook | The night crew fed; the diner not bought out | Warm, no-nonsense |
| **Wren** | Eastport General Store owner | Eastport left alone by developers | Dry, suspicious of city money |
| **Kit** | Sunline Field mechanic/pilot | Her airstrip and plane left alone; respect for flying | Precise, teasing |
| **Tomas** | Retired deckhand, safehouse keeper | To look after the people who run at night | Gentle, plain-spoken |

### The bell

Rosa Vale's brass ferry bell. For forty years it rang the third bell for
late runners. Crane had it removed the day the route was sold and stored
at the east depot warehouse, with a museum buyer lined up to melt it into
a plaque. It is the physical thing every faction wants, so the player
always knows what the story is about: **get the bell, decide its fate.**

### Chapters and cause → effect

**Chapter 1 — Homecoming.** Jules arrives; Inez explains the shutdown and
the missing bell in plain terms. Sol gives Jules a first paid delivery so
the player learns driving and earning. A polished stranger, Dana, offers
better money for a sealed package to the east depot. *Effect:* Jules is
employed, and already working for the wrong side without knowing it.

**Chapter 2 — Working for the Wrong Side.** Dana's jobs escalate: a boat
run to Eastport (survey markers for the marina demolition), then equipment
to Larkspur Farm, where Meridian's crew tries to take Jules's keys and the
player fights them off. Sol intercepts a Meridian radio call and proves the
ferry's safety report was forged — and that Jules delivered it. *Effect:*
Jules quits, Crane knows Jules knows, and the bell becomes evidence as
well as a symbol.

**Chapter 3 — The Plan.** Jules, Sol and Inez plan to steal the bell back
before the council vote on Friday and broadcast the forgery proof from
Sunspire Tower. Jules cases the depot on a bike, learns the escape route
from Kit (fly the proof out if the roads are watched), and recruits the
market, diner and safehouse crews to spread the word. *Effect:* a crew, a
route, and a deadline.

**Chapter 4 — The Harbor Job.** The set-piece: break into the depot yard,
fight Crane's security crew, load the bell, and run it across the island
under patrol pressure to a boat at the marina, then out to the lighthouse
where Wren hides it. Crane responds the only way he knows how: he offers
Jules $600 and a clean slate to walk away. *Effect:* Jules has the bell,
the proof, and a price on both.

**Chapter 5 — Last Bell.** Festival night at Northline court. The whole
night shift is listening. The player chooses:

- **Ring it (broadcast ending):** Sol broadcasts the forged-report proof,
  Inez rings the third bell over the court, the patrol comes for the
  pirate broadcast, and Jules escapes to the safehouse. The council kills
  Crane's buyout; the ferry route is restored; Dana hands over her files.
- **Sell it (museum ending):** Jules takes Crane's money and the bell goes
  to the maritime museum, unmelted, with Rosa's name on the plaque. The
  money repairs the harbor and funds the night-shift crews, but the ferry
  stays shut and Inez has to live with a silent bell.

Both endings are recorded; replaying the chapter can earn the other.

### Themes

- Home is the people who wait for you (the third bell, said plainly).
- Money offered politely can still be a leash.
- A town's night shift — bakers, nurses, cleaners, deckhands — is the
  city, even when nobody is watching.

Tone stays cozy: fights are shoving matches with security crews, nobody is
seriously hurt, and the worst weapon in the game is a forged form.

### Save migration

Old saves keep everything (cash, standing, postcards, interiors, records).
The old story fields (`story`, `chapter4`) are read once and mapped:

- `tape` / `crowd` / `rally` endings → the new **broadcast** ending heard.
- `museum` ending → the new **museum** ending heard.
- Anyone who finished any old ending is a **veteran**: all five chapters
  are unlocked in the journal's chapter select, and the journal shows the
  endings they already earned.
- The new campaign itself starts at Chapter 1 for everyone, because it is
  a new story with a new protagonist; mission rewards are paid once per
  mission per save, so veterans still earn the new campaign's pay.

# Heist in Reverse

**You are the museum. Design the security, then watch a thief try to beat it.**

![A thief caught beside a decoy painting](screenshot.png)

Most heist games let you play the thief. This one asks the harder question: with a limited budget, where do you put the locks, cameras, lasers, guard and decoy? Then the lights go out, and you only see what your own cameras and flashlights see.

## The idea behind it

Physical and digital security share one simple test, often called time based security. A defense works when **detecting and responding take less time than the attack**. Locks buy time but notice nothing. Cameras notice but stop nobody. You need both, plus someone to respond.

| Night | Attacker | What it teaches |
|---|---|---|
| 1 | Opportunist | Basic controls in the right place |
| 2 | Smash and grab | Detect at the edge |
| 3 | Patient expert | Attackers find the gap you left |
| 4 | Insider | Trusted people pass every lock |
| 5 | Hacker | Avoid a single point of failure |
| 6 | Organized crew | Prepare for more than one emergency |

## How the thieves think

Each thief plans with Dijkstra's algorithm. Every tile costs time, and also fear if a camera or guard they know about covers it. What they know depends on who they are. They change plans when they spot a new camera, when a door is sealed, or when the alarm sounds, and then decide whether to run or finish the job.

## How I know it is fair

* An empty museum is robbed every night, and every night has a saved three star solution
* Random layouts show that locks, cameras, lasers or decoys alone almost never win
* The third star needs three kinds of tools that really did something, so it rewards defense in depth
* The same plan always gives the same night, which is what makes replays exact

```bash
node --test tests/engine.test.js
node tests/balance.js
```

There are no frameworks and no build step. Play with a mouse, touch or only a keyboard. Made with AI assisted development.

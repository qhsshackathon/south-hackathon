# SPRINGBACK: 3-minute presentation script

By **Abir Nath, Shayaan Khan, Caleb Castillo and Sehaj Singh**. Runs about **2:55**, inside the hack pack's 2–3 minute limit. Swap parts if someone knows a topic better.

## Before you go up
- Open `slides.html` in Chrome, press **F** for full screen, turn the volume up.
- Press **T** when you start. The bottom-right clock counts down from 3:00.
- **Notes** (or **P**) opens a notes window. Use it only if your screen is *not* mirrored to the projector. Otherwise print this page.
- Rehearse the demo twice. It runs about a minute, and the time is tight.

## The script

| Time | Slide | Who | Say | Do |
|---|---|---|---|---|
| 0:00 | 1 · Title | Abir | "Hi judges! This is **SPRINGBACK**. In it you *will* get knocked down, and the whole game is how you get back up." | |
| 0:09 | 2 · Team | All | "I'm Abir." "I'm Shayaan." "I'm Caleb." "I'm Sehaj." | → |
| 0:18 | 3 · Problem | Shayaan | "Everybody gets knocked down: a team you don't make, a flood, a fire. Many games answer a mistake with GAME OVER. Real life has no restart button, and 1 in 3 US high school students report persistent sadness or hopelessness. So we asked: **can a game let you practise getting back up?**" | → |
| 0:36 | 4 · Idea | Caleb | "'Resilience' comes from the Latin for 'leap back'. So we have **no health bar**. Your resilience *is* your bounce. Alone you flatten out. With support you come back higher." | → |
| 0:50 | 5 · **Demo** | Abir plays, Sehaj talks | See the demo steps below. | |
| 1:54 | 6 · Design | Shayaan | "We built around all five principles. **Space**: three climbs and a finale. **Components**: Pip, choice cards, supporters. **Mechanics**: steer and bounce. **Rule**: you can't dodge the hit. **Goal**: come back higher, then help someone else." *Then add one true thing you did: "We tested it on ___ and changed ___."* | → |
| 2:08 | 7 · Code | Caleb | "It's plain JavaScript with no libraries. Pip is a ring of twenty springs. Each support raises the bounce, each friend shortens the fall, and every launch is aimed above where you fell. A bot playtests it in two hundred worlds." | → |
| 2:27 | 8 · Why resilience | Sehaj | "Harvard's child development center describes resilience as protective experiences and skills counterbalancing adversity. That is our game: a hit you can't avoid, relationships and skills you choose, and a higher bounce. You leave with your own Bounce Plan." | → |
| 2:44 | 9 · Close | Abir | "Most games punish you for falling. Ours teaches you to come back higher, then help someone else up. Thank you!" | |

## Demo steps (about 60 seconds)

Abir clicks the game and presses **B**. It plays by itself; Sehaj talks over it.

| What is on screen | Sehaj says |
|---|---|
| Pip climbs | "Pip is heading to tryouts. Land on the beat and you climb." |
| **The list is up** and the colour drains | "Then this. Not on the list. You can't dodge it." |
| Pip is flat, two cards | "To get up you have to choose." |
| The bot picks "scroll till 3 AM" | "A bad choice doesn't end the game. It just doesn't lift you." |
| Third support, Pip launches | "Friend, rest, a plan: **higher than before**." |
| Flood, Sam's safety net | "Now Sam catches Pip. Support built earlier means a shorter fall." |
| **THE FIRE** title appears | *Abir presses **4** to skip to the finale.* |
| Jay is flat | "Last, someone else is down, and you help them up." |
| Chart and Bounce Plan | "Down, then higher, every time. And you leave with a real plan." |
| | *Abir presses **N**.* |

**If time is short:** press **4** as soon as Pip first launches.

**To play it yourself:** press **Enter** instead of **B**. ← → steer, **Space** as you land. **F** brings on the hit without climbing all the way.

**Clicker tip:** while the game has focus, arrow keys steer Pip. If your clicker sends arrows, use **N**, **Page Down** or the ▶ button to leave the demo.

## Judge questions: be ready for these

**How is this about resilience and not just jumping?** Every chapter has a hit you can't avoid, a low point, and a comeback that depends on what you choose. Support raises your bounce, people you gained earlier catch you next time, and the last step is helping someone else. Harvard's Center on the Developing Child describes protective experiences and adaptive skills counterbalancing adversity (their research is about children).

**Why can't you dodge the hit?** Resilience isn't avoiding hard things. It's what happens after.

**What if a player picks wrong?** Nothing is taken away. That card disappears, the game says why it didn't help, and they try again.

**How does the bounce work?** Flat on the ground, Pip's take-off speed depends on how many supports they have: 190, 260, then 340. With three, the game computes a launch that clears the next floor, which is above where they fell. *(`js/core.js`, `pick` and `launch`)*

**How is Pip squishy?** Twenty points around a centre. Each is pulled back to its resting spot and tugs its neighbours, and the average is kept at zero so the body keeps its size. *(`js/jelly.js`)*

**How does sharing work with no server?** The three plan choices go after the `#` in the link as small numbers. Messages are picked from a fixed list, so nobody can send something hurtful.

**How did you test it?** An automated bot plays 200 worlds in each of four styles. Add who has really played it and what you changed.

**Is this therapy?** No. It's a conversation starter, and it shows the 988 line for anyone having a hard time.

**Did you use AI?** Answer truthfully: yes, Claude wrote code and helped design it. Say what your team decided, changed and tested.

**What's next?** Playtest with more students, compare before-and-after ratings, and add stories written by the people who play it.

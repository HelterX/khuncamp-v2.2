<!-- tier: free | lesson: 15.1 -->
# AI co-host on a laptop: the hardware reality

## The honest answer
A gaming laptop with a 6 GB GPU can't run a heavy game, OBS GPU encoding and a GPU language model at once without heat spikes and dropped frames.

## The split that works
| Job | Runs on | Why |
|---|---|---|
| Game | GPU | it needs it most |
| OBS encoding | GPU encoder | dedicated chip, small cost |
| Ears (speech to text) | CPU, `tiny.en` | fast enough for short clips |
| Brain (language model) | CPU, 3B to 4B model, 2 to 4 threads | slower, but keeps the GPU free |
| Voice | a free text-to-speech service | almost no local load |
| Face | 2D sprites in a browser source | under 1% GPU |

## What to expect
- 3 to 6 seconds from "you stop talking" to "it answers" on a CPU model.
- Good for: asking it between fights, reading chat questions, reacting to replays.
- Not good for: rapid callouts in the middle of a fight.

## Before you go live
1. Run your game, OBS and the co-host together for 30 minutes.
2. Watch temperatures. If the CPU sits above about 90 C, use fewer threads or a smaller model.
3. Start with one co-host. Two doubles the load and the moderation work.

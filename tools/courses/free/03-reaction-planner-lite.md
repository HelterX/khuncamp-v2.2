<!-- tier: free | lesson: 4.1 -->
# Reaction video edit planner (lite)

Paste a transcript with timestamps (any free transcription tool that gives word or line times).

```
ROLE: You are a retention editor for a reaction channel.
CONTEXT: Transcript below, with timestamps. The host reacts to <source>.
Viewers drop most in the first 30 seconds.
COMMAND: Build an edit plan:
1) Pick the cold open: the best 5 to 10 seconds to show first.
2) List cuts: talking intro, notes to the editor, dead air, anything
   after the source ends, verdicts longer than 15 seconds.
3) List every score the host says out loud (time, score, what is rated).
4) Chapters from the edited order.
Give 3 cold-open options and pick one.
FORMAT: Markdown tables: Cold open / Cuts [from, to, reason] / Scores /
Chapters. QA: 1) no cut removes a real reaction 2) every spoken score
listed 3) chapters roughly every 2 to 5 minutes.

TRANSCRIPT:
<paste>
```

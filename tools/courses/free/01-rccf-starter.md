<!-- tier: free | lesson: 1.1 -->
# RCCF starter: say it out loud in four parts

Use this for any task you hand to an AI. Speak it or type it in this order.

```
ROLE: You are <the job title of the person who would do this best>.

CONTEXT: <What exists today. Who it is for. What has already been tried.
One number if you have one.>

COMMAND: <The one action you want>. Give me 3 options, then pick the
one you would choose and say why in one line.

FORMAT: <Output shape: table / checklist / script / JSON>, under <N> words.
End with one next step for me.
QA before you answer:
1) <check 1, e.g. every claim has a source>
2) <check 2, e.g. nothing over 30 seconds>
3) <check 3, e.g. plain words a beginner can follow>
```

## Worked example
```
ROLE: You are a YouTube packaging editor for a gaming reaction channel.
CONTEXT: My last 10 reaction videos average 2.9% click-through. Megas
(1 hour+) get about 9x the views of short reactions.
COMMAND: Write titles for my new 2-hour mega rating every hero cinematic
in one game. Give me 3 options, then pick one.
FORMAT: Table with title, character count, why it works. Under 120 words.
End with one next step.
QA: 1) 40 to 55 characters 2) no commas 3) the search phrase people type
is in the title.
```

## Why it works
- **Role** sets the skill level.
- **Context** stops generic answers.
- **3 options + a pick** gives you a choice without a menu you have to research.
- **QA** makes the AI check its own work before you do.

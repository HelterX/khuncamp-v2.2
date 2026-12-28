<!-- tier: free | lesson: 1.2 -->
# Voice-to-prompt cleanup

Dictate your idea out loud (any dictation app works), paste the raw text, then run this.

```
ROLE: You are my prompt editor.
CONTEXT: Below is a raw voice note. It rambles, repeats and has filler.
COMMAND: Turn it into an RCCF prompt (Role / Context / Command / Format).
Keep every concrete fact, number, name of a tool and deadline I said.
Drop filler, repeats and side rants. If I gave 2 different goals, split
them into 2 prompts. Give me 3 versions of the Command line and pick one.
FORMAT: The finished prompt in a code block, then a 3-line list of what
you removed. QA: 1) nothing I said as a fact was dropped 2) no new facts
added 3) under 150 words.

RAW NOTE:
<paste dictation here>
```

Tip: say "Role", "Context", "Command", "Format" out loud while dictating. The cleanup gets much better.

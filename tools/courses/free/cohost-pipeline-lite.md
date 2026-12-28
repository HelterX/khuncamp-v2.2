<!-- tier: free | lessons: 14.1, 14.2 -->
# AI co-host: what it is and the 5-piece pipeline

An AI co-host is a character that sits on your stream or recording, hears you, reads chat, and answers out loud with a face on screen.
It is not a replacement for you. It fills quiet moments, asks you questions, and catches details you miss. You stay the host.

## What it is not
- Not a chatbot with your accounts. It can only talk. It never posts, moderates, deletes or logs in.
- Not always on. You decide when it listens (push-to-talk) and when it reads chat.
- Not unsupervised. Every line passes a filter, and you keep a mute button in reach.

## The 5 pieces
```
 your mic (hold to talk)        chat (read-only)
          |                            |
   1. EARS: speech to text      chat queue: filter, dedupe, best question first
          \____________________________/
                        |
              3. FILTER: blocklist, no personal info, no prompt tricks
                        |
              2. BRAIN: a language model + a persona + a small memory
                        |
              3. FILTER again on what it wants to say
                        |
              4. VOICE: text to speech
                        |
              5. FACE: a PNGTuber in OBS that changes expression and moves its mouth
```

| Piece | Free option to start | What to watch |
|---|---|---|
| Ears | faster-whisper `tiny.en` on CPU | Push-to-talk beats always-listening at first |
| Brain | a small local model (3B to 4B) through llama.cpp | Short replies, one emotion tag per line |
| Filter | a blocklist + simple patterns | Check chat on the way in and the model on the way out |
| Voice | edge-tts | Pick one voice and keep it. It is the character |
| Face | an OBS Browser Source with 4 sprites | idle, talking, shocked, hype |

## Your first exercise
Draw this pipeline for your own channel on paper. Next to each box, write the tool you already have. The empty boxes are your shopping list, and most of them have a free option.

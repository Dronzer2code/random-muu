# SUBMISSION.md

Texts for LARPATHON on Devpost (https://larpathon1.devpost.com/). Target 17:20 IST, hard deadline 18:00 IST, Dec 22 2026. The user submits.

## LINKS

| Field | Value |
|---|---|
| Play | https://dronzer2code.github.io/random-muu/ |
| Repository | https://github.com/Dronzer2code/random-muu |
| Video | [[VIDEO URL]] |

## THE TWO SENTENCES

> My family and I get contacts like "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it", and they sound just like the real calls we are waiting for. In WHO'S ASKING? every caller really talks to you, and you practise the habit that stops scams: stay calm, ask questions, compare each answer with your own papers, and only then decide if it is real support or a scammer.

Tagline: The phone rings. Is it really your bank?

## LONGER SECTIONS (OPTIONAL)

**Inspiration**
My family and I get contacts like "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it". Both are callers on Day 1, next to a real courier and a real power company. The turn-based question-and-check play is inspired by "That's Not My Neighbor".

**What it does**
Callers come one at a time by phone, video, message or mail. You ask what your order ID is, which branch you are with, which card you have, what they need from you. You compare the answers with your passbook, card, ID and laptop, and you can check with the official number twice a day. Then you press IT'S REAL or SCAMMER ALERT. Scammers push and rush you, and some call from a number that looks right. Real customer support is in the game too, so refusing everybody does not work. If you get fooled, you dial 1930. There are 16 scams to find, and one of them is the game itself.

**How we built it**
TypeScript, Vite, HTML and Canvas 2D, no game engine. The art is drawn in code. The voices are computer-generated with the open model Kokoro-82M and stored as small files, so the game calls no AI service while you play. There is no text field, no account and no tracking. Automated tests check that a real caller never has a wrong detail and that a scammer always has at least one you can find. AI coding agents wrote most of the code and drafted texts.

**Challenges**
Our first version had a 70-second timer and several callers at once. We rebuilt it during the day as calm one-to-one conversations, because asking questions is the habit we want to teach.

**What's next**
Indian languages, more scams and more kinds of real support.

**Built with:** typescript, vite, canvas, web-audio-api, kokoro-tts, vitest, github-pages

The user confirms these texts before publishing. Use "I" or "we" to match the real team.

## FINAL CHECKS

- [ ] Game link works in an incognito window, with sound
- [ ] Works on a real phone in landscape
- [ ] Repository opens in an incognito window
- [ ] Video under 90 seconds, plays while signed out
- [ ] Exactly two sentences in the required field
- [ ] Rules about AI tools read on the Devpost page and followed
- [ ] Devpost status is "submitted", not draft

## LIKELY QUESTIONS

**Aren't there already scam awareness games?** Yes, several. Ours is about a spoken conversation and comparing details with your own papers, with real customer support mixed in.

**Is it guessing?** No. A scammer always has at least one wrong detail or no answer to a question. A real caller never does. A test checks this.

**Does 1930 always get the money back?** No. In the game you get part of it back. In real life recovery is not guaranteed, and speed helps.

**Could it teach scammers?** The lines are short and show only what you need to recognise the trick. There are no real brands, no working links, only masked numbers, and no call-forwarding codes.

**Did you use AI?** Yes, for most of the code, for drafting texts and for the voices. Nothing in the game calls an AI service.

**Does it make people safer?** We have not measured that.

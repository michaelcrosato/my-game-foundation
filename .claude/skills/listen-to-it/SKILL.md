---
name: listen-to-it
description: Judges how a game on this foundation sounds, from pictures and numbers, by someone who can't hear. Use it once the sounds are in, and again before calling the game done.
---

# Listen to it

1. `node tools/hear.mjs <id>`: every sound by itself, with the values it gets in play, on `out/<id>/sounds.png`. Then `--mix`: half a minute as a player hears it, on `out/<id>/mix.png`. `--mix <view>` for a busy moment. **Open both pictures.**
2. Fix every FAIL. Read every LOOK: it gives the number and what to do about it.
3. Go along the sheet. A good sound has:
   - **A quick start.** The wave stands at its height within a few milliseconds. Only wind, doors and swells may climb slowly. What a press does starts at once.
   - **A body.** A dark patch or a few dark lines that say what was struck and how big it is: low and wide is big, high and thin is small. One bare line is a test tone, one even column is static. A tick of noise at the front with lines behind it is a real thing being hit.
   - **A tail that fits the material.** The upper lines die first. Mud and cloth are gone in a tenth of a second, wood in two tenths, tin rattles on, glass rings thin for half a second, a bell for seconds.
   - **Something different each time.** Two or three examples are shown when they differ. One picture for a sound that plays fifty times means it is the same fifty times: move the pitch a semitone or two and the gain a few dB.
4. Go along the mix. The row of a sound you need to play by should have no hollow red marks. Loud moments should stand up out of the grey and quiet ones lie low: a flat top from end to end tires. Effects sit 5 to 12 dB over the music. The spectrogram has something low, something in the middle and something high, and white between them.
5. Change one thing, run it again, and compare the numbers.

Look for, first: a sound for the main move that's lost or late; one hiss over everything; the hit, the landing and the pick-up built from the same knock.

It can't tell you whether a sound is pleasant, funny, or right for the place, or whether the tune is any good. If a person is there, play them the .wav files in `out/<id>/sound/`. If not, say that nobody has heard it.

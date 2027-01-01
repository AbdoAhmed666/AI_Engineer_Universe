# The guide's voice

Recordings are in `public/city/voice/`. One for each line of `src/components/system/city/script.ts`:

- `en/<id>.mp3`, English
- `ar/<id>.mp3`, Egyptian Arabic
- `<id>-way.mp3` in either folder, for what he says on the way there
- `chat-NN-<who>.mp3`, one for each turn of his talk with Am Sayed

Put a file in and it is used; there is nothing to change in the code. A line
with no recording is shown for as long as it takes to read. If its words change,
measure where its sentences start again, in `cues.ts`.

In Arabic, `chat-10-sayed.mp3` starts with a pause: the day it named has changed,
so "January 3" is read there, not heard. It is not used once the storehouse opens.

The English voices are synthetic: Kokoro-82M, speakers `bm_lewis` (the guide) and
`bm_george` (Am Sayed), Apache 2.0
(https://huggingface.co/hexgrad/Kokoro-82M).

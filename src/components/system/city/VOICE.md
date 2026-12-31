# The guide's voice

Recordings are in `public/city/voice/`. One for each line of `src/components/system/city/script.ts`:

- `en/<id>.mp3`, English
- `ar/<id>.mp3`, Egyptian Arabic
- `<id>-way.mp3` in either folder, for what he says on the way there
- `chat-NN-<who>.mp3`, one for each turn of his talk with Am Sayed

Put a file in and it is used; there is nothing to change in the code. A line
with no recording is shown for as long as it takes to read. If its words change,
measure where its sentences start again, in `cues.ts`.

The talk with Am Sayed has no Egyptian recordings yet, so in Arabic it is read,
not heard. It takes all eleven turns: one voice alone would answer itself.

The English voices are synthetic: Kokoro-82M, speakers `bm_lewis` (the guide) and
`bm_george` (Am Sayed), Apache 2.0
(https://huggingface.co/hexgrad/Kokoro-82M).

# The guide's voice

Recordings are in `public/city/voice/`. One for each line of `src/components/system/city/script.ts`:

- `en/<id>.mp3`, English
- `ar/<id>.mp3`, Egyptian Arabic
- `<id>-way.mp3` in either folder, for what he says on the way there

Put a file in and it is used; there is nothing to change in the code. A line
with no recording is shown for as long as it takes to read.

The English voice is synthetic: Kokoro-82M, speaker `bm_lewis`, Apache 2.0
(https://huggingface.co/hexgrad/Kokoro-82M).

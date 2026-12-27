# The tutor's natural voice

The AI tutor can read its answers with a natural voice that runs in the learner's browser, not on a server:
no cost per word, and nothing that is said leaves the computer. This folder builds and serves it.

- Model: [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) by Supertone, the 8-bit export of the
  sherpa-onnx project. 31 languages (Persian is not one of them), ten voices. Licence: BigScience Open RAIL-M, with
  use restrictions that also bind our users, see `licenses/`. The Pro terms link to them.
- Runtime: ONNX Runtime Web on WebAssembly.
- Served at `https://devmastery.org/voice/v1/` by its own assets-only Worker (`wrangler.jsonc`), so it costs nothing
  per request. Deployed by the `voice` job in `.github/workflows/deploy-hub.yml`.

```bash
node voice/build.mjs    # downloads the pinned files once (.cache/), writes dist/
node voice/serve.mjs    # http://localhost:4790/voice/v1/, then start an app with
                        # NEXT_PUBLIC_VOICE_URL=http://localhost:4790/voice/v1/ npm run dev -w python-mastery
```

## How it works

The apps embed `src/index.html` as an invisible frame and talk to it by message (`src/host.js`;
the app side is `packages/account/src/voice/naturalVoice.ts`). Only after the learner says yes (the tutor asks before the first conversation), the page downloads
160 MB, checks every part's hash and keeps it in Cache Storage. `src/engine.js` is the worker that makes the sound.

- The header `Document-Isolation-Policy` gives the frame shared memory, and with it several processor cores, without
  changing anything for the app around it. Chrome and Edge know it; other browsers use one core.
- The first start measures the computer and picks 5, 4 or 3 steps per sentence. A computer that would need longer than
  the sentence takes to say is told so, and the app stays with the browser's own voice.
- After five minutes without a word the model is unloaded.
- Every sentence carries a quiet watermark (38 dB under the speech) that says it was made by AI (Art. 50(2) EU AI Act), put in by
  `src/watermark.js`. `node voice/detect.mjs <file>` finds it again, also after MP3 or Opus compression. The recorded
  samples on /pro carry it too, plus ID3 tags; samples recorded from the voice have the mark already, add the tags.
- To change the model, change the pins in `build.mjs`. Parts are named after their content, so browsers fetch only what
  changed. If the messages change so that old apps would not understand them, serve a `v2` next to `v1`.

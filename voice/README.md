# Speech in the AI tutor

Pro learners can install speech models in **Voice and language** on a capable desktop. Each download requires a click and has its own progress, retry and delete controls. The models run in the browser.

| Model | Download | Use |
| --- | ---: | --- |
| [Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) | 688 MB | Dictation and Talk in 25 European languages, including German and English. The model accepts speech in any of the 25 without a language hint. |
| [Kokoro 82M v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) | 193 MB | English and Mandarin, three speaker choices per language. |
| [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) | 160 MB | 31 languages including German, ten voices. |

The download sizes include the runtime for that model. Parakeet can use more than 1.5 GB of memory during startup. Phones and low-memory devices keep the built-in options. Supertonic checks the speed of the device on first use.

When Kokoro is selected, other languages use the installed Supertonic model where supported. The device voice is the fallback for unsupported languages or synthesis errors. Device voices marked online may send text to their provider.

Parakeet keeps microphone audio on the device. Talk sends the transcript to the tutor. In chat the learner can edit the text first. Failure of local recognition never retries by uploading the recording. Outside Parakeet's languages the standard microphone options apply. Browser recognition can use an online provider. Automatic cloud transcription in Talk sends each recorded turn to the authenticated Worker using Whisper. Hands-free interruption needs desktop Chromium 141+ with full microphone echo cancellation. Tapping the voice control works on other browsers.

## Local development

Run these commands from the repository root with Node 22+, tar and bzip2. The first build fetches pinned archives from GitHub Releases and npm. Allow several GB of temporary space. The repository excludes both the downloaded weights and generated output.

```bash
node voice/build.mjs
node voice/serve.mjs
# In another terminal
NEXT_PUBLIC_VOICE_URL=http://localhost:4790/voice/v1/ npm run dev -w git-mastery
```

With workspace dependencies installed and the voice server running, run the browser smoke test.

```bash
CHROMIUM=/usr/bin/chromium node voice/smoke.mjs
```

This installs each model in a temporary Chromium profile, checks generated audio, transcribes four recordings from the pinned Parakeet distribution, transcribes Kokoro and Supertonic output, then deletes the cached models. It uses a fixed Supertonic quality level for reproducibility. Set MODEL to parakeet, kokoro or supertonic to exercise one model.

## Serving and maintenance

- The voice job in .github/workflows/deploy-hub.yml serves the static output at https://devmastery.org/voice/v1/ via an assets-only Cloudflare Worker. Each file stays below the 25 MiB limit. The installer checks the SHA-256 digest of each part before putting it into Cache Storage.
- The apps embed src/index.html. The client in packages/account/src/voice/naturalVoice.ts and src/host.js check the message source, origin, model and protocol. Each model gets its own frame, cache and worker. The original URL and manifest.json still serve Supertonic. The other frames select a model by query parameter. Keep protocol v1 backward compatible.
- Supertonic runs on ONNX Runtime Web. The document isolation policy allows shared memory where supported. Kokoro and Parakeet run through the pinned sherpa-onnx WebAssembly distribution. The build replaces its Node filesystem override with the bundled memory filesystem and supplies a browser implementation of POSIX paths. Verify the adapter and run the smoke test when updating the pins.
- Each worker unloads after five idle minutes. Generated speech is marked at 44.1 kHz by src/watermark.js. Run node voice/detect.mjs on an audio file to check for the mark.
- See licenses/NOTICE.txt for credits and licence links. The Supertonic use restrictions in licenses/MODEL-LICENSE.txt apply to its users. The build also copies the Apache 2.0 and path-browserify licences to the deployed notices.

# Tippwerk Web

The German and English pages use the same local GGUF models and primary dictionaries
as the iOS app. The dictionary worker runs the compiled LatinIME core, with touch
coordinates and previous-word context. German uses an additional dictionary after
the first input. The worker loads a WebAssembly build of Tippwerk’s Swift suggestion
and gesture code. It uses Swift for candidate ranking, word validity, letter
weights, previous-word extraction and gesture decoding. Browser pointer handling,
text edits and the suggestion strip run in JavaScript. Repeatedly confirmed words
are remembered in memory for the current page only. Clear or reload to reset them.

Near the demo, the page fetches only a compact swipe index. The first key press
or the load button starts the dictionary and language model. With data saving
enabled, the load button is required. The progress bar tracks the GGUF file,
then the keyboard reports model initialization separately.
The first swipe starts a separate download of the neural encoder and its weights.
While it loads, the keyboard uses elastic matching or geometric matching. For
precise traces with a clear dictionary match, a geometry check can reorder
the decoded results. Recognition and editing do not send typed text to a server.

The browser provides a limited set of context probabilities and uses character
tokens for corrections rather than the app’s mixed touch embeddings. The UI can
prefer a confident completion over an unrelated suggestion. Predictions can
therefore differ from a native installation.

## Components and attribution

- [AOSP LatinIME](https://android.googlesource.com/platform/packages/inputmethods/LatinIME/), including the German and English main dictionaries, Apache 2.0. See AOSP-NOTICE and APACHE-LICENSE. The modified WebAssembly build includes a Tippwerk bridge, a Latin case adapter and in-memory file access.
- [Helium314 German dictionary](https://codeberg.org/Helium314/aosp-dictionaries), based on Leipzig Corpora, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unchanged.
- [DistilGPT2](https://huggingface.co/distilbert/distilgpt2), Apache 2.0, [Q4_0 quantization by RichardErkhov](https://huggingface.co/RichardErkhov/distilbert_-_distilgpt2-gguf).
- Swift runtime from Swift 6.4.4, Apache 2.0 with Runtime Library Exception, see SWIFT-LICENSE.
- Tippwerk swipe encoder with SIMD WebAssembly inference. [Training data](https://huggingface.co/datasets/futo-org/swipe.futo.org) (MIT).
- Emoji list and English names from [gemoji](https://github.com/github/gemoji) (MIT, see GEMOJI-LICENSE), search keywords from Unicode CLDR annotations (see UNICODE-LICENSE). Rebuild with tests/build-emoji.mjs.
- Tippwerk German model, GGUF Q4_0 with Q8 embeddings.

## German training data

- [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2) (ODC-By 1.0)
- [Wikipedia](https://huggingface.co/datasets/wikimedia/wikipedia) (CC BY-SA 4.0)
- [OPUS-100](https://huggingface.co/datasets/Helsinki-NLP/opus-100)
- [OpenAssistant OASST2](https://huggingface.co/datasets/OpenAssistant/oasst2) (Apache 2.0)

## Laufzeit

[Wllama 2.3.7](https://github.com/ngxson/wllama) und llama.cpp laufen lokal per
WebAssembly. Die MIT-Lizenztexte stehen in WLLAMA-LICENSE und LLAMA-LICENSE.
runtime.js ist der mit esbuild gebündelte Wllama-Export, wllama.wasm die
Single-Thread-Version aus dem npm-Paket @wllama/wllama.

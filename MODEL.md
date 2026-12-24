# Tippwerk Web

The German and English pages use the same local GGUF models and primary dictionaries
as the iOS app. The dictionary worker runs the compiled LatinIME core, with touch
coordinates and previous-word context. German uses an additional dictionary after
the first input. Web ranking combines dictionary scores with transformer probabilities
and checks short token continuations. The web port uses simplified correction and
swipe ranking and has no personal history or native neural swipe decoder.

## Components and attribution

- [AOSP LatinIME](https://android.googlesource.com/platform/packages/inputmethods/LatinIME/), including the German and English main dictionaries, Apache 2.0. See AOSP-NOTICE and APACHE-LICENSE. The modified WebAssembly build includes a Tippwerk bridge, a Latin case adapter and in-memory file access.
- [Helium314 German dictionary](https://codeberg.org/Helium314/aosp-dictionaries), based on Leipzig Corpora, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unchanged.
- [DistilGPT2](https://huggingface.co/distilbert/distilgpt2), Apache 2.0, [Q4_0 quantization by RichardErkhov](https://huggingface.co/RichardErkhov/distilbert_-_distilgpt2-gguf).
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

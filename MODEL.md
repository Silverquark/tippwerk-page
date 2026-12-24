# Tippwerk Deutsch

Die Demo nutzt das deutsche Tippwerk-Modell (GGUF, Q4_0 mit Q8-Embeddings).
Die Webversion wertet die wahrscheinlichsten einzelnen Wort-Tokens aus. Sie kombiniert
das Modell mit einer vereinfachten Vorschlagslogik. Wischgesten nutzen ein separates
kleines Vokabular. Die native iOS-Engine enthält weitere Logik für Wortteile,
Tastenpositionen, gelernte Wörter und Korrekturen.

## Trainingsdaten

- [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2) (ODC-By 1.0)
- [Wikipedia](https://huggingface.co/datasets/wikimedia/wikipedia) (CC BY-SA 4.0)
- [OPUS-100](https://huggingface.co/datasets/Helsinki-NLP/opus-100)
- [OpenAssistant OASST2](https://huggingface.co/datasets/OpenAssistant/oasst2) (Apache 2.0)

## Laufzeit

[Wllama 2.3.7](https://github.com/ngxson/wllama) und llama.cpp laufen lokal per
WebAssembly. Die MIT-Lizenztexte stehen in WLLAMA-LICENSE und LLAMA-LICENSE.
runtime.js ist der mit esbuild gebündelte Wllama-Export, wllama.wasm die
Single-Thread-Version aus dem npm-Paket @wllama/wllama.

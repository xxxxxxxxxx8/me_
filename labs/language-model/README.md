# A language model from scratch

A small model of the GPT kind, written with NumPy only: tokenizer, model, backward pass and training loop. It learns from CVE descriptions of the National Vulnerability Database. The page `/projects/language-model` runs the exported model in the browser, and `/projects/from-2016-to-chatgpt` uses it to show attention.

You need Python 3 and NumPy. The data takes about 200 MB of disk, training about 300 MB of memory.

```sh
python check_gradients.py             # the hand-written backward pass against the slow way
python download.py data 2021 2026     # the NVD feeds, one description per line
CVE_DATA=data python prepare.py out   # tokenizer and tokens; Nov and Dec 2026 are kept apart for the test
python train.py out 4000              # saves out/model.npz and out/log.json every 250 steps
python sample.py out "SQL injection"  # three made-up descriptions
python export.py out ../../public/models
```

| File | What it does |
| --- | --- |
| `data.py` | Reads the descriptions and names the bug class from the CWE numbers |
| `tokenizer.py` | Byte pair encoding with 1,024 tokens |
| `model.py` | The model: rotary positions, RMSNorm, SwiGLU, one table for both ends, and the backward pass |
| `check_gradients.py` | Changes each number a tiny bit and compares with the backward pass |
| `train.py` | AdamW, warm-up and cosine schedule, clipping, a test every 250 steps |
| `export.py` | One byte per weight, the test loss of both versions, two simple models to compare with, and `check.json` |
| `check.json` | Scores from NumPy that `tests/language-model.test.ts` compares with the TypeScript engine |
| `pictures/` | The two charts on the pages |

Everything the model writes is made up, including product names and version numbers.

---json
{
  "slug": "language-model",
  "name": "A language model from scratch",
  "group": "ai",
  "summary": "A small model of the GPT kind that I wrote in NumPy, backward pass included, and trained on 200,000 real CVE descriptions. It runs in this page and shows how it makes every choice.",
  "stack": ["Python", "NumPy", "TypeScript"],
  "url": "",
  "status": "published",
  "sort": 10
}
---
```demo
language-model
```

## What it is

A language model reads text and guesses what comes next. Write the guess down, read again, guess again, and it writes whole texts. ChatGPT works the same way at its core. It is much bigger, and it was trained further to answer questions.

This one learned from vulnerability descriptions: every CVE that the [National Vulnerability Database](https://nvd.nist.gov/) published between January 2021 and September 2026, close to 200,000 texts. So it writes things that sound like CVE descriptions. They are made up, and so are the product names and version numbers in them.

I wrote every part myself, in Python with NumPy: the tokenizer, the model, the backward pass that works out how to change each number, and the training loop. No machine learning library. The demo above runs the same model in TypeScript, in your browser.

## Tokens

The model doesn't see letters or words. It sees tokens, pieces of text from a fixed list of 1,024. I made the list with byte pair encoding (BPE): start with the 95 printable characters, a line break and an end mark, then glue together the pair that comes most often, again and again, until the list is full. A common word like " vulnerability" becomes one token. A rare word is built from pieces. On average a token is 3.06 characters long.

## The model

| Part | Size |
| --- | --- |
| Tokens it knows | 1,024 |
| Numbers for each token | 128 |
| Layers | 4 |
| Heads in each layer | 4, each with 32 numbers |
| Hidden size in each layer | 344 |
| Tokens it can read at once | 128 |
| Numbers it learned | 922,752 |

Each layer does two things. First attention: every token looks back at the tokens before it and takes what it needs from them. Each head does this in its own way, so one can follow the last word while another keeps an eye on the bug class in the first line. Then a small network works on each token alone.

I used the parts that open models use today instead of the ones from GPT-2:

- Rotary positions (RoPE). The place of a token turns its numbers by an angle, so attention can tell how far apart two tokens are.
- RMSNorm. Before each step the numbers are scaled back to a steady size.
- SwiGLU. The small network has a gate that decides how much of each value gets through.
- One table for both ends. The same table turns tokens into numbers at the start and numbers back into token scores at the end.

## Training

Training means: show the model real text, measure how surprised it is by each next token, and change all 922,752 numbers a little so that it is less surprised next time. The surprise is called the loss. Working out which way to change each number is the backward pass. I wrote it by hand, and before training I checked it the slow way: change one number by a tiny amount and measure what happens to the loss. Across 2,088 numbers the largest difference was 0.0000000036.

Each step reads 16 pieces of 128 tokens. The optimizer is AdamW. The learning rate climbs to 0.003 in the first 200 steps and then slowly falls to 5% of that. When one batch asks for an unusually big change, the change is first scaled down to a fixed size, so that one strange batch can't undo the work. 4,000 steps read 8.2 million tokens, less than half of the 19.9 million I prepared. It took 1 hour and 21 minutes on one core of a laptop processor.

![A line chart of the loss over 4,000 training steps. Both lines fall steeply in the first 300 steps and then slowly. The test loss ends at 2.40, the loss on the training text a little lower. Two dashed lines mark the simple models at 6.09 and 3.68.](/shots/projects/lm-training.webp#1600x820 "Blue: the text it trains on, averaged over 250 steps. Red: test text it never sees, measured every 250 steps on 128 pieces.")

## Is it any good?

The test is 4,000 CVE descriptions from November and December 2026, which the model never saw. I left October out, so that no batch of near-identical CVEs lands on both sides. Each number below is measured on the same 192 pieces of 128 tokens, spread evenly through them.

Perplexity turns the loss into a count. A perplexity of 20 means the model is as unsure as if it had to pick between 20 equally likely tokens every time.

| Model | Test loss | Perplexity |
| --- | ---: | ---: |
| Knows only how often each token comes | 6.094 | 443.1 |
| Knows which token follows which | 3.683 | 39.8 |
| This model | 2.424 | 11.3 |
| This model, one byte per number | 2.424 | 11.3 |

## One byte per number

So that it loads fast, every number is stored in one byte instead of four. Each row of a table keeps its largest value as a scale, and every number in the row becomes a whole number between -127 and 127 times that scale. The file shrinks from 3.7 MB to 0.95 MB, and the test loss changes by less than 0.001.

A test in the site checks that the TypeScript version cuts the text into the same tokens as Python, and gives the same scores to within 0.002.

## Next to the big ones

| Model | Year | Layers | Numbers for each token | Heads | Tokens it can read | Numbers it learned |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| This one | 2026 | 4 | 128 | 4 | 128 | 0.92 million |
| GPT | 2018 | 12 | 768 | 12 | 512 | 117 million |
| GPT-2, largest | 2019 | 48 | 1,600 | 25 | 1,024 | 1.5 billion |
| GPT-3, largest | 2020 | 96 | 12,288 | 96 | 2,048 | 175 billion |
| gpt-oss-120b | 2025 | 36 | 2,880 | 64 | 131,072 | 117 billion, 5.1 billion for each token |

The sizes come from the [GPT](https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf), [GPT-2](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) and [GPT-3](https://arxiv.org/abs/2005.14165) papers and the [gpt-oss model card](https://huggingface.co/openai/gpt-oss-120b). gpt-oss-120b has 128 small networks in each layer and uses only 4 of them for each token, which is why so few of its numbers work at a time. For GPT-4 and the later models behind ChatGPT, OpenAI has not published how they are built.

## What it can't do

- It knows what CVE descriptions sound like, not what is true. A product it names may not exist, and a real product may get a bug it never had.
- It continues text. It doesn't answer questions. Ask it something and it writes a CVE. Turning a model like this into an assistant takes more training on written conversations.
- The bug class at the top only nudges it. Now and then it writes about a different kind of bug.
- 128 tokens are about 390 characters. Anything before that is gone.

## Run it yourself

You need Python 3 and NumPy, nothing else. The data takes about 200 MB of disk, and training needs about 300 MB of memory.

```sh
cd labs/language-model
python check_gradients.py             # the backward pass against the slow way
python download.py data 2021 2026     # the NVD feeds, one description per line
CVE_DATA=data python prepare.py out   # tokens for training and for the test
python train.py out 4000              # saves out/model.npz every 250 steps
python sample.py out "SQL injection"  # three made-up descriptions
python export.py out ../../public/models
```

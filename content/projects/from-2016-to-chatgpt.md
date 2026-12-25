---json
{
  "slug": "from-2016-to-chatgpt",
  "name": "From 2016 to ChatGPT",
  "group": "ai",
  "summary": "How language models went from reading one word at a time to ChatGPT: what changed in 2017, what grew after that, and the three steps that turn a text predictor into an assistant. Shown with my own small model.",
  "stack": ["TypeScript", "NumPy"],
  "url": "",
  "status": "published",
  "sort": 11
}
---
```demo
llm-history
```

## 2016: one memory, passed along

In 2016 the best language systems were recurrent networks. Google's translation system from September 2016, [GNMT](https://arxiv.org/abs/1609.08144), had 8 layers to read a sentence and 8 more to write the translation, all of them LSTMs. An LSTM is a recurrent network that learns what to keep in its memory and what to drop.

A recurrent network reads one token, mixes it into its memory and hands the memory to the next step. That has two costs, and the left half of the demo shows both:

- Whatever the network needs from the start of a long text has to survive every step in between, in one memory of fixed size.
- It can't read the tenth token before it has read the ninth. A text can't be spread over thousands of processors at once, so training on a lot of text takes a long time.

GNMT already used attention in one place: while writing, it could look back at every word of the original sentence. The next step was to use nothing else.

## 2017: attention is all you need

In June 2017 researchers at Google published the [Transformer](https://arxiv.org/abs/1706.03762), in a paper called "Attention Is All You Need". It drops the memory that is passed along. Every token looks straight at every other token and takes what it needs, however far back it is. The right half of the demo is real attention, measured in my model, and you can switch between its 16 heads.

Because no token waits for the one before it, a whole text goes through a layer in one step. That suits graphics cards, which do thousands of small calculations at the same time. Only writing still goes one token after the other, because a token has to exist before the next one can look at it.

## 2018 to 2020: the same block, much bigger

[GPT](https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf) (June 2018) kept only the writing half of the Transformer, 12 layers of it, and trained it on one task: guess the next token. It read over 7,000 unpublished books. After that, a short extra training on examples taught it each task, such as telling whether a sentence from a film review is positive or negative.

[GPT-2](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) (February 2019) was the same idea with 1.5 billion numbers, trained on 8 million web pages, 40 GB of text. [GPT-3](https://arxiv.org/abs/2005.14165) (May 2020) had 175 billion. It could often do a new task after seeing a few examples in the prompt, without any extra training.

![A chart on a log scale of how many numbers each model learned. GPT, 2018: 117 million. GPT-2, 2019: 1.5 billion. GPT-3, 2020: 175 billion. GPT-4 and later, from 2023: not published. gpt-oss-120b, 2025: 117 billion in all, of which 5.1 billion work on each token. My model, 2026: 0.92 million.](/shots/projects/model-sizes.webp#1600x649 "Each line of the grid is ten times the one before it.")

## 2022: from guessing text to answering

A model trained only to guess the next token continues text. My model shows it: ask it a question, and it writes a CVE. A much bigger model does the same, only better, and it can be "untruthful, toxic, or simply not helpful", in the words of [OpenAI's paper on InstructGPT](https://arxiv.org/abs/2203.02155) from March 2022. That paper, and [ChatGPT](https://openai.com/index/chatgpt/) on 30 November 2022, added three steps after the first training:

1. People wrote the answers they wanted, and the model was trained on them. For ChatGPT, trainers wrote whole conversations and played both sides, the user and the assistant.
2. The model wrote several answers to the same prompt, and people ranked them from best to worst. A second model, the reward model, learned to predict those rankings.
3. The model wrote answers, the reward model scored them, and a method called PPO changed the model towards higher scores. This is reinforcement learning from human feedback, RLHF.

The extra training mattered more than size. In OpenAI's tests, people preferred the answers of a 1.3 billion InstructGPT to those of the 175 billion GPT-3. ChatGPT itself was trained further from a GPT-3.5 model that had finished training in early 2022.

## Inside ChatGPT today

For [GPT-4](https://arxiv.org/abs/2303.08774) in March 2023, OpenAI published no details about the architecture or the size, and it hasn't for the later models behind ChatGPT either. The closest public look is gpt-oss, which OpenAI released with open weights in August 2025. Its [configuration](https://huggingface.co/openai/gpt-oss-120b) shows that gpt-oss-120b is still a stack of Transformer blocks, 36 of them. The changes since GPT-3 are in the details:

- In each layer, 128 small networks wait, and a router picks 4 of them for each token. So of its 117 billion numbers, only 5.1 billion work on any one token.
- Every other layer looks back only 128 tokens. The layers in between look at everything, up to 131,072 tokens.
- Its 64 heads share 8 sets of keys and values. That saves memory when it writes a long answer.
- Positions are rotary, like in my model, and stretched to the long length with a method called YaRN.
- It knows 201,088 tokens instead of the 1,024 of my model.

## What hasn't changed since 2018

Every GPT, including the ones behind ChatGPT as far as anyone outside OpenAI can tell, does one thing over and over: give every possible next token a chance, pick one, add it to the text, repeat. My [language model](/projects/language-model) does exactly that with 4 layers, and it shows every one of those steps.

---json
{
  "slug": "bug-classifier",
  "name": "Bug class from a description",
  "group": "ai",
  "summary": "A model I wrote in NumPy reads a CVE description and names its bug class. It learned from 2016 to 2025 and got 88% of 2026 right, a year it never saw. It runs in this page.",
  "stack": ["Python", "NumPy", "SciPy", "TypeScript"],
  "url": "",
  "status": "published",
  "sort": 12
}
---
```demo
bug-class
```

## What it does

Every CVE in the National Vulnerability Database (NVD) has a description, and most have CWE numbers from a list of weakness types: CWE-79 is cross-site scripting, CWE-89 is SQL injection. This model reads the description and names one of 21 bug classes, each a group of CWE numbers, with a chance for each.

I kept the CVEs whose CWE numbers point to exactly one class: 230,430 of the 355,148 in NVD's yearly files for 2016 to 2026, published up to December 24, 2026. It is classic machine learning, in NumPy, without a machine learning library.

## How words become numbers

The text is cut into words: runs of letters and digits that start with a letter, in lower case. `heap-buffer-overflow in v2.0.1` gives heap, buffer, overflow, in and v2. Pairs of neighbouring words count too, because "use after" says more than "use" and "after". The 230,430 texts hold 165,020 different words and 1,592,346 different pairs. I kept the 8,000 found in the most training texts, 2,889 words and 5,111 pairs. These are the features.

Each text becomes 8,000 numbers, one per feature. Most are 0, so SciPy keeps only the others and does the multiplications with them. Everything else is NumPy. The number is TF-IDF, term frequency times inverse document frequency. Term frequency is 1 plus the log of the feature's count in the text, so the fifth "buffer" adds less than the first. Inverse document frequency, `ln((1 + N) / (1 + df)) + 1` for N texts of which df hold the feature, makes rare features count more: "in" is in 81.5% of the texts and gets 1.21, "deserialization" is in 1.0% and gets 5.65. Last, the list is scaled to length 1, so a long text weighs no more than a short one.

## What it learns

The model is softmax regression. It has one weight for each feature and class, 168,000 in all, and one starting score per class, the bias. For each class it adds up the feature values times their weights, plus the bias. Softmax turns the 21 scores into chances that add up to 100%: e to the power of each score, divided by the sum.

The biggest weights are words a person would pick: "ssrf" weighs 16.8 for server-side request forgery, "deserialization" 16.4, "csrf" 16.0. Negative weights push away: "integer" weighs -7.0 for buffer overflow.

It also learns habits: "ibm" weighs about 2.8 for information leak, because 22% of the IBM CVEs from 2016 to 2025 were information leaks, against 5.2% of all.

## Training

Training looks for the weights that give the right class the highest chance. Cross-entropy measures how wrong the model is about one text: minus the log of the chance it gives the right class. The gradient says how the cross-entropy changes when each weight moves a little, and gradient descent moves every weight a small step against it, over and over. Each step looks at 1,024 texts, and Adam, a common method, sizes each weight's step from its recent gradients. Weights start at 0 and biases at the log of each class's share, so at step 0 the model always names the most common class.

L2 regularization pulls every weight towards 0, so the model can't lean hard on a feature that few texts have. I chose its strength and the number of steps on a validation slice, data held back to compare settings. I trained on 2016 to September 2025 and scored every 250 steps on the 7,762 CVEs of October to December 2025. The best macro-F1, a score explained below, came with 0.000003 and 4,250 steps, and 91.0% of the slice right. With 0.0000001 the loss, the average cross-entropy, was lowest on the slice at step 1,500 and then rose: the model began to learn its training texts by heart. The final model learned from all 150,893 CVEs of 2016 to 2025 in 33 to 43 seconds.

## Why split by date

The usual test holds back a random part of the data. With CVEs that cheats, because many come in batches of near-identical texts published on one day. On December 8, 2026 alone, NVD published 1,778 CVEs with one class. Split at random, one CVE of a batch is learned and its twin is tested.

I measured it. I trained the model twice on 2016 to 2025 plus 22,983 CVEs of 2026, and tested on the other 56,554: once split by date, January to June learned and July to December tested, and once at random. In the random split, 9,266 tested CVEs (16%) had a near copy learned from the same day, a text whose TF-IDF list points the same way to at least 0.9 (cosine similarity). The model got 93.0% of those right. Without them the random split scores 89.4%, like the split by date, and with them 90.0%.

So the real test is 2026, run once, at the end.

## Results

Two baselines, simple models, show what a score is worth. Naive Bayes multiplies how often each feature comes in each class, as if words were independent. Its smoothing, a small count added so that no chance is 0, came from the validation slice.

| Model, on the 79,537 CVEs of 2026 | Accuracy | Macro-F1 |
| --- | ---: | ---: |
| Always the most common class, cross-site scripting | 13.36% | 1.12% |
| Naive Bayes | 76.39% | 73.79% |
| Softmax regression | 88.37% | 87.00% |
| The same with one byte per weight, as in this page | 88.35% | 86.98% |

Accuracy is the share of CVEs where the class with the highest chance is the one in NVD. It hides small classes, so I also give macro-F1. For one class, precision is the share of the model's answers for it that are right, and recall is the share of its CVEs that the model finds. Race condition has a precision of 93.5% and a recall of 70.8%: when the model says race it is mostly right, but it misses many. F1 combines the two, and macro-F1 averages it over the 21 classes. F1 ranges from 97.7% for cross-site scripting to 67.7% for information leak; the lab's README lists all 21.

The page stores each weight in one byte, a whole number from -127 to 127 with one scale per class: 168,168 bytes instead of 672,084. That changes 164 of the 79,537 answers.

## Where it goes wrong

![A 21 by 21 grid, rows the class in NVD and columns the model's answer. The diagonal is light, 63 to 99 percent. Off it, the brightest squares are information leak and broken sign-in taken for broken access control.](/shots/projects/bug-class-confusion.webp#1000x1000 "The confusion matrix on the 79,537 CVEs of 2026, shaded by the square root of the share so that small cells stay visible.")

In this confusion matrix, rows are NVD's classes, columns the model's answers, and each cell is the share of its row. Most mistakes sit in a few cells: 23% of information leaks and 16% of broken sign-in are taken for broken access control, 13% of integer overflows for buffer overflow, and 12% of code injections for command injection. These pairs share many words.

Three of the 9,248 mistakes:

CVE-2026-3346, IBM Langflow Desktop. The text says stored cross-site scripting, NVD lists CWE-89, SQL injection, and the model says cross-site scripting at 99.9%. The label is wrong, and my scores count it against the model.

CVE-2026-91947, FreeRDP. A client races a channel close against the parsing of that channel's data, and the parser uses the channel after it is freed. NVD lists CWE-362, race condition, and the model says use after free at 100%. Both are true. "race" adds 2.51 to the race condition score, but "free", "after", "use after", "after free" and "freed" add 1.6 to 2.3 each to use after free.

CVE-2026-58123, Hermes WebUI. Its terminal API needs no sign-in, so anyone can run shell commands. NVD lists CWE-306, missing authentication, which is broken sign-in. The model says command injection at 89% and broken sign-in at 5.6%: "shell" and "commands" add 1.31 and 1.25, "unauthenticated" and "credentials" only 0.80 and 0.52. The text spends more words on what an attacker can do than on what is missing, and the model counts words.

## What it can't do

It reads words, not sentences: "This version is not vulnerable to SQL injection." gets SQL injection at 100%.

It names one class, even for one bug in two classes like the FreeRDP one, and it knows only 21. I left out 124,718 CVEs whose CWE numbers don't point to exactly one of them.

Along with the bugs, it learns the writers' habits and the labels' mistakes.

The mix moves. Broken access control was 8.4% of the training CVEs and 21.6% of 2026, and the model scores 88.4% on 2026 against 91.0% on the validation slice.

It reads only the letters A to Z, so "naïve" becomes "na" and "ve".

## Run it yourself

The scripts are in `labs/bug-classifier`, with the time and memory of each step in its README. You need Python 3, NumPy, SciPy and about 310 MB of disk.

```sh
cd labs/bug-classifier
python ../language-model/download.py data 2016 2026
python prepare.py data out
python train.py out
python test.py out
python export.py data out ../../public/models
```

The classes come from `labs/language-model/data.py`. `npm test` checks that the TypeScript code finds the same words, features and scores as NumPy, to 8 decimal places.

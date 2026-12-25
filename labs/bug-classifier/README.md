# Bug class from a description

A softmax regression, written with NumPy, that reads a CVE description and names one of 21 bug classes. The write-up is `content/projects/bug-classifier.md`, and `src/demos/bug-class/engine.ts` runs the same model in the browser.

You need Python 3 with NumPy and SciPy. SciPy stores the sparse matrices and multiplies with them (a description uses about 60 of the 8,000 features, so the zeros are not kept). The rest of the learning is NumPy. The NVD files take 175 MB of disk and the prepared data 138 MB. `prepare.py` needs the most memory, 985 MB.

```sh
cd labs/bug-classifier
python ../language-model/download.py data 2016 2026  # the NVD feeds, one CVE per line
python prepare.py data out                            # the CVEs with one class, their words and pairs, counted
python train.py out                                   # both baselines, the L2 strength and the steps on Oct-Dec 2025, then the final model
python test.py out                                    # the one look at 2026
python export.py data out ../../public/models         # one byte per weight for the browser, and check.json
python shuffle.py out                                 # the same model, tested once split by date and once at random
python picture.py out confusion.svg                   # the confusion matrix
```

The labels come from `../language-model/data.py`: `KINDS` groups CWE numbers into 21 classes, and `kind()` gives the one class that all CWE numbers of a CVE agree on. A CVE without such a class is left out. `prepare.py` and `export.py` import it from that folder themselves.

| Step | Time here | Memory | What it writes |
| --- | --- | --- | --- |
| `prepare.py` | 76 to 177 s | 985 MB | `out/tune.npz` and `out/final.npz`: counts for each description and feature. `out/*.json`: the features, how many training descriptions hold each one, and their IDF |
| `train.py` | 245 to 346 s | 687 MB | `out/model.npz` and `out/train.json`, with every validation score of every setting it tried |
| `test.py` | 6 s | 314 MB | `out/results.json`: all numbers of the write-up, the confusion matrix, and the 2,000 most confident mistakes |
| `export.py` | 6 s | 59 MB | `bug-class.json` (the rule, the features, the IDF, the examples), `bug-class.bin` (bias, scales, one byte per weight) and `check.json` |
| `shuffle.py` | 86 to 109 s | 524 MB | `out/shuffle.json` |
| `picture.py` | 1 s | 30 MB | the confusion matrix as SVG, 1000 px wide |

The times are from runs on a shared computer, with `OPENBLAS_NUM_THREADS=2`. I ran `prepare.py`, `train.py` and `export.py` a second time from the NVD files: the data and the model came out the same, and `bug-class.bin`, `bug-class.json` and `check.json` byte for byte the same.

`prepare.py` picks the 8,000 features and their IDF from the training descriptions only, and then counts them in the rest. `train.py` trains one model for each L2 strength on January 2016 to September 2025 and scores it every 250 steps on October to December 2025. The strength and step count with the best macro-F1 then train the final model on all of 2016 to 2025. 2026 is read by `test.py`, by `export.py` (for the examples and the check texts) and by `shuffle.py`, which runs after the test and changes nothing in the model.

## What test.py prints

On the 79,537 CVEs of 2026: always the most common class 13.36% accuracy and 1.12% macro-F1, naive Bayes 76.39% and 73.79%, softmax regression 88.37% and 87.00%, and with one byte per weight 88.35% and 86.98%. For the softmax regression, class by class:

| Class | CVEs | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: |
| Cross-site scripting | 10,628 | 96.8% | 98.6% | 97.7% |
| SQL injection | 3,340 | 98.0% | 96.1% | 97.1% |
| Use after free | 4,593 | 96.8% | 95.0% | 95.9% |
| XML external entity | 233 | 96.8% | 92.3% | 94.5% |
| Cross-site request forgery | 1,306 | 97.1% | 88.2% | 92.4% |
| Server-side request forgery | 2,499 | 96.9% | 87.4% | 91.9% |
| Path traversal | 3,746 | 90.9% | 92.3% | 91.6% |
| Buffer overflow | 7,777 | 90.7% | 91.8% | 91.2% |
| Unsafe deserialization | 1,488 | 96.5% | 86.1% | 91.0% |
| Out-of-bounds read | 2,972 | 92.3% | 88.9% | 90.6% |
| Command injection | 3,229 | 88.6% | 90.5% | 89.6% |
| Null pointer | 1,326 | 90.1% | 87.0% | 88.5% |
| Denial of service | 5,277 | 84.8% | 89.5% | 87.1% |
| Broken access control | 17,203 | 85.4% | 88.3% | 86.8% |
| File upload | 734 | 83.4% | 83.9% | 83.6% |
| Open redirect | 576 | 88.4% | 79.2% | 83.5% |
| Integer overflow | 1,055 | 89.5% | 73.7% | 80.9% |
| Race condition | 1,318 | 93.5% | 70.8% | 80.6% |
| Broken sign-in | 4,842 | 74.0% | 77.9% | 75.9% |
| Code injection | 1,639 | 76.2% | 62.9% | 68.9% |
| Information leak | 3,756 | 66.6% | 68.8% | 67.7% |

`test.py` prints these with three decimals after rounding them to four; the table rounds the exact counts once, so a last digit can differ by one.

## Without the word pairs

To see what the pairs bring, build the same data without them:

```sh
python prepare.py data out-words --no-pairs && python train.py out-words
```

On October to December 2025 the softmax regression then scores 90.56% accuracy and 88.51% macro-F1, against 91.01% and 88.97% with the pairs. Naive Bayes goes from 82.29% and 77.15% down to 80.80% and 74.48%.

`npm test` in the site checks that the browser finds the same words, features and scores as `export.py` did with NumPy (`check.json`).

---json
{
  "slug": "cpp-modules",
  "name": "C++ step by step",
  "group": "basics",
  "summary": "38 small C++ programs, from a phone book to a sort that should need very few comparisons, and needs a few more.",
  "stack": ["C++", "Make"],
  "url": "",
  "status": "published",
  "sort": 77
}
---
![A terminal. A program sorts eight numbers. A table compares the promised limit of comparisons with my program: 66 and 81 for 21 numbers, and 66 again when the pairs are kept. The last program refuses 29 February 2011 but accepts 31 April.](/shots/projects/cpp-modules.webp#948x589 "The sort, the count, and a date that doesn't exist.")

38 small programs, each about one idea of C++: classes, inheritance, templates, containers. They use the version of 1998, without the comforts that came later. Only the phone book slipped: it calls a function from 2011. The last program is the most interesting.

## A sort that counts its questions

Merge-insertion sort is made for cases where comparing two things is expensive. It compares the numbers in pairs, sorts the larger ones, and then inserts the smaller ones. The trick is that a small number is already known to be smaller than its partner. So it only has to be compared with what stands left of that partner.

My version searches the whole chain every time:

```cpp title="sort.cpp"
std::vector<int>::iterator insertPoint = std::lower_bound(mChain.begin(), mChain.end(), pChain[index]);
```

It has to. After sorting the larger numbers, it no longer knows which small one belonged to which.

The result is right: I sorted 408 random lists, and all came out in order. But I also counted the comparisons in a copy. For 21 numbers, the method promises at most 66. My program needed up to 81. In a second copy, I let each small number remember its partner, and the most was 66.

## The 31st of April

Another program looks up a price for a date, and checks the date first. It knows about February and leap years, but every other month has 31 days there. A table with the length of each month fixes that.

## What it teaches

A right answer doesn't show that the method is right. For that, I have to measure what the method promises.

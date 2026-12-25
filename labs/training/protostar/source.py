# Reads a Protostar page on standard input and prints the C source it shows, unchanged.
import html
import re
import sys

blocks = re.findall(r"<pre[^>]*>(.*?)</pre>", sys.stdin.read(), re.S)
print(html.unescape(re.sub(r"<[^>]+>", "", max(blocks, key=len))).rstrip())

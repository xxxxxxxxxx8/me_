# CryptoHack, General: the four encoding challenges. Start it with: python3 encoding.py
# The values are the ones on https://cryptohack.org/challenges/general/ and nothing here needs a key.
import base64
import sys

numbers = [99, 114, 121, 112, 116, 111, 123, 65, 83, 67, 73, 73, 95, 112, 114, 49, 110, 116, 52, 98, 108, 51, 125]
hex_text = "63727970746f7b596f755f77696c6c5f62655f776f726b696e675f776974685f6865785f737472696e67735f615f6c6f747d"
hex_for_base64 = "72bca9b68fc16ac7beeb8f849dca1d8a783e8acf9679bf9269f7bf"
big_number = 11515195063862318899931685488813747395775516287289682636499965282714637259206269

answers = {
    "ASCII": bytes(numbers),
    "Hex": bytes.fromhex(hex_text),
    "Base64": base64.b64encode(bytes.fromhex(hex_for_base64)),
    "Bytes and Big Integers": big_number.to_bytes((big_number.bit_length() + 7) // 8, "big"),
}

for name, answer in answers.items():
    text = answer.decode()
    print(f"{name:<24}{text if '--full' in sys.argv else text[:10] + '…'}")     # --full for your own notes

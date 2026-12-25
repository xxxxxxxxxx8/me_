# Contract bug lab

Eleven mistakes that have cost people money. Each file in `src/` has the broken contract and the fixed one next to each other, and only the wrong part differs. Each file in `test/` carries out the attack on both: it must take the money from the broken contract and fail against the fixed one.

You need podman or docker. This runs everything:

```sh
labs/contracts/run.sh
```

The first run downloads the Foundry image (about 260 MB), the Solidity compiler and the test library. After that the container has no network at all. The last line should say `22 tests passed, 0 failed`.

```sh
labs/contracts/run.sh trace broken_proxy   # one attack, with every call and every change in storage
labs/contracts/run.sh test -vv             # also prints how much was stolen
labs/contracts/run.sh lint src             # what Foundry's own linter finds
```

| File | The mistake | The attack | The rule |
| --- | --- | --- | --- |
| `01-Reentrancy` | Pays first, writes it down afterwards | Ask again while the first payment is still running | Write first, pay last |
| `02-ReadOnlyReentrancy` | A price can be read while the pool is halfway through a payment | Sell shares to a shop that trusts this price | Lock the functions that only read, too |
| `03-OpenInitializer` | Anyone can set the owner again | Become the owner | An initializer runs once, in the transaction that creates the contract |
| `04-TxOrigin` | Asks who started the transaction | Let the owner click on a free gift | Ask `msg.sender`, who is calling right now |
| `05-SpotPrice` | Takes the price from a pool | Buy a lot, borrow at the new price, sell again | Use an average over time, or a price feed |
| `06-SignatureReplay` | Forgets which vouchers were paid | Show the same voucher ten times | Sign the contract, the chain and a number, and remember it |
| `07-WeakRandomness` | Makes a number out of block values | Work it out before betting | First the bet, then a number that didn't exist yet |
| `08-ShareInflation` | The first share can become so expensive that the next deposit rounds to zero | Deposit 1, give 1000 tokens as a gift | Count some shares that nobody owns |
| `09-Rounding` | Rounds in favour of whoever asks | Cash out 0.99 ether for 0 chips | Round against whoever asks |
| `10-UncheckedReturn` | Ignores that a token said no | Deposit tokens that don't exist | Read the answer |
| `11-StorageClash` | Proxy and code both use storage slot 0 | Write the address of my own code into it | Keep the proxy's data at a slot made by a hash |

The contracts are as small as possible on purpose. Don't use the fixed ones for real money. For example, real tokens sometimes answer nothing at all, which `10-UncheckedReturn` refuses, and a real lender would take the average over a moving window.

To remove everything again:

```sh
podman volume rm chain-contracts && podman rmi ghcr.io/foundry-rs/foundry:v1.11.0
```

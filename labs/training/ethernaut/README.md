# Ethernaut, solved from the command line

Twelve levels of [Ethernaut](https://ethernaut.openzeppelin.com/), a game by OpenZeppelin, played on a chain that exists only inside a container. You need podman or docker.

```sh
labs/training/ethernaut/run.sh                      # everything
labs/training/ethernaut/run.sh delegation token     # only these
```

The names are `hello`, `fallback`, `fallout`, `telephone`, `delegation`, `coinflip`, `vault`, `privacy`, `token`, `force`, `king` and `reentrance`. `newcompiler` is an extra: the Re-entrancy level built with Solidity 0.8.

The first run needs the network for a minute or two. It downloads the Foundry image, the levels at one fixed commit, and two compilers. After that the container has no network.

| File | What is in it |
| --- | --- |
| `solve.sh` | The solutions. Each line it prints after a `$` is the command that runs next |
| `src/Attacks.sol` | The five small contracts some levels need |
| `fetch.sh` | The commit, and the list of files that are downloaded |

`The game says solved: true` comes from the game itself: every level has a factory contract that creates it and checks it, and the script asks that contract.

The level code isn't in this folder. It belongs to [OpenZeppelin](https://github.com/OpenZeppelin/ethernaut). Each level file names the MIT licence in its first line, and the repository as a whole has the GNU AGPL v3 in its `LICENSE` file.

To remove everything again:

```sh
podman volume rm chain-ethernaut && podman rmi ghcr.io/foundry-rs/foundry:v1.11.0
```

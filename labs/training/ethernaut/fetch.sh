# Runs inside the container, once. The levels are OpenZeppelin's, so they are downloaded and not kept in this repository.
set -euo pipefail
fetch() { # folder, repository, commit, and the few files we need from it
  local folder=lib/$1 repository=$2 commit=$3; shift 3
  git init -q -b main "$folder" && git -C "$folder" remote add origin "https://github.com/$repository"
  git -C "$folder" fetch -q --depth 1 --filter=blob:none origin "$commit"
  git -C "$folder" -c advice.detachedHead=false checkout -q FETCH_HEAD -- "$@"
}
levels=contracts/src/levels
fetch ethernaut OpenZeppelin/ethernaut d05643a40aa98c45d66247c69ffceab8f44dd8cb LICENSE $levels/base \
  $levels/{Instance,Fallback,Fallout,Telephone,Delegation,CoinFlip,Vault,Privacy,Token,Force,King,Reentrance}{,Factory}.sol
# The same library versions the game uses, for SafeMath and Ownable.
fetch openzeppelin-06 OpenZeppelin/openzeppelin-contracts 8e0296096449d9b1cd7c5631e917330635244c37 contracts/math contracts/access contracts/GSN contracts/utils
fetch openzeppelin-08 OpenZeppelin/openzeppelin-contracts ecd2ca2cd7cac116f7a37d0e474bbb3d7d5e1c4d contracts/access contracts/utils

# An experiment: the same Re-entrancy level for a new compiler, with nothing changed but the arithmetic library that it no longer needs.
sed -e 's/pragma .*/pragma solidity 0.8.39;/' -e '/SafeMath/d' -e 's/\.add(msg.value)/ + msg.value/' -e 's/contract Reentrance/contract ReentranceNew/' \
  lib/ethernaut/$levels/Reentrance.sol >lib/ethernaut/$levels/ReentranceNew.sol

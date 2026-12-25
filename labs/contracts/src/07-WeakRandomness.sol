// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// One roll costs 1 ether. The right number pays 5.
contract BrokenDice {
    constructor() payable {}

    function roll(uint256 guess) external payable {
        require(msg.value == 1 ether, "costs 1 ether");
        uint256 number = uint256(keccak256(abi.encode(block.timestamp, block.prevrandao))) % 6 + 1; // not a secret
        if (guess != number) return;
        (bool ok,) = msg.sender.call{value: 5 ether}("");
        require(ok, "send failed");
    }
}

contract FixedDice {
    struct Bet {
        uint256 guess;
        uint256 madeAt;
    }

    mapping(address => Bet) public bets;

    constructor() payable {}

    function roll(uint256 guess) external payable {
        require(msg.value == 1 ether, "costs 1 ether");
        require(bets[msg.sender].madeAt == 0, "one bet at a time");
        bets[msg.sender] = Bet(guess, block.number);
    }

    function settle() external {
        Bet memory bet = bets[msg.sender];
        require(bet.madeAt != 0 && block.number > bet.madeAt + 1, "too early");
        delete bets[msg.sender];
        bytes32 seed = blockhash(bet.madeAt + 1); // this block didn't exist when the bet was made
        if (seed == 0) return; // older than 256 blocks: whoever waits that long has lost
        if (bet.guess != uint256(keccak256(abi.encode(seed, msg.sender))) % 6 + 1) return;
        (bool ok,) = msg.sender.call{value: 5 ether}("");
        require(ok, "send failed");
    }
}

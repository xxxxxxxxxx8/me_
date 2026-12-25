// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// One chip costs 1 ether. The casino counts whole chips, but pays out any amount of ether.
abstract contract Casino {
    mapping(address => uint256) public chips;

    function buy(uint256 count) external payable {
        require(msg.value == count * 1 ether, "wrong price");
        chips[msg.sender] += count;
    }

    function chipsFor(uint256 amount) public pure virtual returns (uint256);

    function cashOut(uint256 amount) external {
        chips[msg.sender] -= chipsFor(amount);
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "send failed");
    }
}

contract BrokenCasino is Casino {
    function chipsFor(uint256 amount) public pure override returns (uint256) {
        return amount / 1 ether; // 0.99 ether costs 0 chips
    }
}

contract FixedCasino is Casino {
    function chipsFor(uint256 amount) public pure override returns (uint256) {
        return (amount + 1 ether - 1) / 1 ether; // whoever asks for money pays for the rounding
    }
}

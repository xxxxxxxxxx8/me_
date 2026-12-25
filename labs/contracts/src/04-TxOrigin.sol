// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

abstract contract Purse {
    address public immutable owner = msg.sender;

    receive() external payable {}

    function isOwner() internal view virtual returns (bool);

    function send(address to, uint256 amount) external {
        require(isOwner(), "not the owner");
        (bool ok,) = to.call{value: amount}("");
        require(ok, "send failed");
    }
}

contract BrokenPurse is Purse {
    function isOwner() internal view override returns (bool) {
        return tx.origin == owner; // who started the transaction, even if five other contracts came after
    }
}

contract FixedPurse is Purse {
    function isOwner() internal view override returns (bool) {
        return msg.sender == owner; // who is calling right now
    }
}

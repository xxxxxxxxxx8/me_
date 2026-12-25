// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// A wallet behind a proxy has no constructor, so somebody has to call init once.
abstract contract Wallet {
    address public owner;

    receive() external payable {}

    function init(address newOwner) external virtual;

    function withdraw(address to) external {
        require(msg.sender == owner, "not the owner");
        (bool ok,) = to.call{value: address(this).balance}("");
        require(ok, "send failed");
    }
}

contract BrokenWallet is Wallet {
    function init(address newOwner) external override {
        owner = newOwner; // "once" was only an idea in the developer's head
    }
}

contract FixedWallet is Wallet {
    function init(address newOwner) external override {
        require(owner == address(0), "already set up"); // call it in the transaction that creates the wallet
        owner = newOwner;
    }
}

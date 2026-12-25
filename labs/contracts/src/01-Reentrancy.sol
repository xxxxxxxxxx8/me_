// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// Everyone can put ether in and take their own ether out again.
abstract contract Bank {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external virtual;
}

contract BrokenBank is Bank {
    function withdraw() external override {
        uint256 amount = balances[msg.sender];
        (bool ok,) = msg.sender.call{value: amount}(""); // runs the receiver's code, which can call withdraw again
        require(ok, "send failed");
        balances[msg.sender] = 0; // too late
    }
}

contract FixedBank is Bank {
    function withdraw() external override {
        uint256 amount = balances[msg.sender];
        balances[msg.sender] = 0; // first the books, then the money
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "send failed");
    }
}

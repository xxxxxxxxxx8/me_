// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// Some tokens answer "false" when a payment fails, instead of stopping the transaction.
contract QuietToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        return _move(msg.sender, to, amount);
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        if (allowance[from][msg.sender] < amount) return false;
        allowance[from][msg.sender] -= amount;
        return _move(from, to, amount);
    }

    function _move(address from, address to, uint256 amount) private returns (bool) {
        if (balanceOf[from] < amount) return false;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

abstract contract Locker {
    QuietToken public immutable token;
    mapping(address => uint256) public balances;

    constructor(QuietToken token_) {
        token = token_;
    }

    function deposit(uint256 amount) external virtual;

    function withdraw(uint256 amount) external {
        balances[msg.sender] -= amount;
        require(token.transfer(msg.sender, amount), "no payment");
    }
}

contract BrokenLocker is Locker {
    constructor(QuietToken token_) Locker(token_) {}

    function deposit(uint256 amount) external override {
        token.transferFrom(msg.sender, address(this), amount); // the answer is thrown away
        balances[msg.sender] += amount;
    }
}

contract FixedLocker is Locker {
    constructor(QuietToken token_) Locker(token_) {}

    function deposit(uint256 amount) external override {
        require(token.transferFrom(msg.sender, address(this), amount), "no payment");
        balances[msg.sender] += amount;
    }
}

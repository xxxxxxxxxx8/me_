// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Token} from "./Token.sol";

/// Swaps ether for tokens and back. No fee, so the numbers stay round.
contract Exchange {
    Token public immutable token;
    uint256 public etherReserve;
    uint256 public tokenReserve;
    uint256 private sum;
    uint256 private since = block.timestamp;

    constructor(Token token_, uint256 tokens) payable {
        token = token_;
        (etherReserve, tokenReserve) = (msg.value, tokens); // whoever creates it also sends the tokens
    }

    /// Ether for one token right now, with 18 decimals. One big trade changes it.
    function price() public view returns (uint256) {
        return etherReserve * 1e18 / tokenReserve;
    }

    /// Every price so far, multiplied by the seconds it was valid.
    function priceSeconds() public view returns (uint256) {
        return sum + price() * (block.timestamp - since);
    }

    function buy() external payable returns (uint256 got) {
        (sum, since) = (priceSeconds(), block.timestamp);
        got = tokenReserve * msg.value / (etherReserve + msg.value);
        (etherReserve, tokenReserve) = (etherReserve + msg.value, tokenReserve - got);
        require(token.transfer(msg.sender, got), "no payment");
    }

    function sell(uint256 amount) external {
        (sum, since) = (priceSeconds(), block.timestamp);
        uint256 paid = etherReserve * amount / (tokenReserve + amount);
        (etherReserve, tokenReserve) = (etherReserve - paid, tokenReserve + amount);
        require(token.transferFrom(msg.sender, address(this), amount), "no payment");
        (bool ok,) = msg.sender.call{value: paid}("");
        require(ok, "send failed");
    }
}

/// Lends ether to people who leave tokens worth twice as much.
abstract contract Lender {
    Exchange public immutable exchange;

    constructor(Exchange exchange_) payable {
        exchange = exchange_;
    }

    function price() public view virtual returns (uint256);

    function borrow(uint256 collateral, uint256 amount) external {
        require(amount * 2 <= collateral * price() / 1e18, "not enough collateral");
        require(exchange.token().transferFrom(msg.sender, address(this), collateral), "no payment");
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "send failed");
    }
}

contract BrokenLender is Lender {
    constructor(Exchange exchange_) payable Lender(exchange_) {}

    function price() public view override returns (uint256) {
        return exchange.price();
    }
}

contract FixedLender is Lender {
    uint256 private immutable startSum;
    uint256 private immutable startTime;

    constructor(Exchange exchange_) payable Lender(exchange_) {
        (startSum, startTime) = (exchange_.priceSeconds(), block.timestamp);
    }

    /// The average since the start. A price that lasts for zero seconds adds nothing to it.
    function price() public view override returns (uint256) {
        require(block.timestamp >= startTime + 30 minutes, "too early");
        return (exchange.priceSeconds() - startSum) / (block.timestamp - startTime);
    }
}

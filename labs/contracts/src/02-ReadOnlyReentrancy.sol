// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Token} from "./Token.sol";

/// People put ether in and get shares for it. No function that changes anything can be entered twice.
abstract contract Pool is Token {
    uint256 public reserve;
    bool internal busy;

    modifier lock() {
        require(!busy, "busy");
        busy = true;
        _;
        busy = false;
    }

    function join() external payable lock {
        _mint(msg.sender, totalSupply == 0 ? msg.value : msg.value * totalSupply / reserve);
        reserve += msg.value;
    }

    function exit(uint256 shares) external lock {
        uint256 paid = shares * reserve / totalSupply;
        _burn(msg.sender, shares);
        (bool ok,) = msg.sender.call{value: paid}(""); // right now: fewer shares, but still the old reserve
        require(ok, "send failed");
        reserve -= paid;
    }

    /// Ether for one share, with 18 decimals.
    function price() public view virtual returns (uint256);
}

contract BrokenPool is Pool {
    function price() public view override returns (uint256) {
        return reserve * 1e18 / totalSupply;
    }
}

contract FixedPool is Pool {
    function price() public view override returns (uint256) {
        require(!busy, "busy"); // a view needs the lock too, because others trust its answer
        return reserve * 1e18 / totalSupply;
    }
}

/// The victim: a shop that buys shares and believes the price the pool gives.
contract Shop {
    Pool public immutable pool;

    constructor(Pool pool_) payable {
        pool = pool_;
    }

    function sell(uint256 shares) external {
        require(pool.transferFrom(msg.sender, address(this), shares), "no payment");
        (bool ok,) = msg.sender.call{value: shares * pool.price() / 1e18}("");
        require(ok, "send failed");
    }
}

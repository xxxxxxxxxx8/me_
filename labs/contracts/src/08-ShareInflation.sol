// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Token} from "./Token.sol";

/// People put tokens in and get shares. When the vault earns something, every share is worth more.
abstract contract Vault is Token {
    Token public immutable asset;

    constructor(Token asset_) {
        asset = asset_;
    }

    function toShares(uint256 assets) public view virtual returns (uint256);
    function toAssets(uint256 shares) public view virtual returns (uint256);

    function deposit(uint256 assets) external {
        _mint(msg.sender, toShares(assets));
        require(asset.transferFrom(msg.sender, address(this), assets), "no payment");
    }

    function redeem(uint256 shares) external {
        uint256 assets = toAssets(shares);
        _burn(msg.sender, shares);
        require(asset.transfer(msg.sender, assets), "no payment");
    }
}

contract BrokenVault is Vault {
    constructor(Token asset_) Vault(asset_) {}

    function toShares(uint256 assets) public view override returns (uint256) {
        return totalSupply == 0 ? assets : assets * totalSupply / asset.balanceOf(address(this)); // can round to zero
    }

    function toAssets(uint256 shares) public view override returns (uint256) {
        return shares * asset.balanceOf(address(this)) / totalSupply;
    }
}

/// Counts 1000 shares and 1 token unit that nobody owns. They get a part of every gift, so a gift costs the giver.
contract FixedVault is Vault {
    constructor(Token asset_) Vault(asset_) {}

    function toShares(uint256 assets) public view override returns (uint256) {
        return assets * (totalSupply + 1000) / (asset.balanceOf(address(this)) + 1);
    }

    function toAssets(uint256 shares) public view override returns (uint256) {
        return shares * (asset.balanceOf(address(this)) + 1) / (totalSupply + 1000);
    }
}

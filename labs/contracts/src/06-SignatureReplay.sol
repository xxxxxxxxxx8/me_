// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// The company signs vouchers on its own computer. People bring them here and get ether.
abstract contract Vouchers {
    address public immutable signer;

    constructor(address signer_) payable {
        signer = signer_;
    }

    /// What the company signs.
    function message(address to, uint256 amount, uint256 id) public view virtual returns (bytes32);

    function markUsed(bytes32 voucher) internal virtual;

    function claim(uint256 amount, uint256 id, uint8 v, bytes32 r, bytes32 s) external {
        bytes32 voucher = message(msg.sender, amount, id);
        require(ecrecover(voucher, v, r, s) == signer, "bad signature");
        markUsed(voucher);
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "send failed");
    }
}

contract BrokenVouchers is Vouchers {
    constructor(address signer_) payable Vouchers(signer_) {}

    function message(address to, uint256 amount, uint256 id) public pure override returns (bytes32) {
        return keccak256(abi.encode(to, amount, id));
    }

    function markUsed(bytes32) internal override {} // nobody writes down that it was paid
}

contract FixedVouchers is Vouchers {
    mapping(bytes32 => bool) public used; // by message, because one signature can be turned into a second valid one

    constructor(address signer_) payable Vouchers(signer_) {}

    function message(address to, uint256 amount, uint256 id) public view override returns (bytes32) {
        return keccak256(abi.encode(block.chainid, address(this), to, amount, id)); // good for this contract only
    }

    function markUsed(bytes32 voucher) internal override {
        require(!used[voucher], "already used");
        used[voucher] = true;
    }
}

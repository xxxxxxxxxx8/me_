// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test} from "forge-std/Test.sol";
import {Vouchers, BrokenVouchers, FixedVouchers} from "../src/06-SignatureReplay.sol";

contract SignatureReplayTest is Test {
    address private alice = makeAddr("alice");
    address private signer;
    uint256 private key;

    function setUp() public {
        (signer, key) = makeAddrAndKey("company");
    }

    /// Alice gets one voucher for 1 ether.
    function sign(Vouchers vouchers) private view returns (uint8 v, bytes32 r, bytes32 s) {
        return vm.sign(key, vouchers.message(alice, 1 ether, 1));
    }

    function test_broken_voucher_is_paid_10_times() public {
        Vouchers vouchers = new BrokenVouchers{value: 10 ether}(signer);
        (uint8 v, bytes32 r, bytes32 s) = sign(vouchers);
        vm.startPrank(alice);
        for (uint256 i = 0; i < 10; i++) {
            vouchers.claim(1 ether, 1, v, r, s);
        }
        assertEq(alice.balance, 10 ether);
        emit log_named_decimal_uint("stolen ether", alice.balance - 1 ether, 18);
    }

    function test_fixed_voucher_is_paid_once() public {
        Vouchers vouchers = new FixedVouchers{value: 10 ether}(signer);
        Vouchers second = new FixedVouchers{value: 10 ether}(signer);
        (uint8 v, bytes32 r, bytes32 s) = sign(vouchers);
        vm.startPrank(alice);
        vouchers.claim(1 ether, 1, v, r, s);
        vm.expectRevert("already used");
        vouchers.claim(1 ether, 1, v, r, s);
        vm.expectRevert("bad signature"); // the same company, another contract
        second.claim(1 ether, 1, v, r, s);
        assertEq(alice.balance, 1 ether);
        emit log_named_decimal_uint("stolen ether", alice.balance - 1 ether, 18);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test} from "forge-std/Test.sol";
import {Wallet, BrokenWallet, FixedWallet} from "../src/03-OpenInitializer.sol";

contract OpenInitializerTest is Test {
    address private owner = makeAddr("owner");
    address private thief = makeAddr("thief");

    function setUpWallet(Wallet wallet) private returns (Wallet) {
        wallet.init(owner);
        deal(address(wallet), 10 ether);
        return wallet;
    }

    function test_broken_wallet_gets_a_new_owner_and_loses_10_ether() public {
        Wallet wallet = setUpWallet(new BrokenWallet());
        vm.startPrank(thief);
        wallet.init(thief);
        wallet.withdraw(thief);
        assertEq(thief.balance, 10 ether);
        emit log_named_decimal_uint("stolen ether", thief.balance, 18);
    }

    function test_fixed_wallet_can_be_set_up_only_once() public {
        Wallet wallet = setUpWallet(new FixedWallet());
        vm.startPrank(thief);
        vm.expectRevert("already set up");
        wallet.init(thief);
        vm.expectRevert("not the owner");
        wallet.withdraw(thief);
        assertEq(address(wallet).balance, 10 ether);
        emit log_named_decimal_uint("stolen ether", thief.balance, 18);
    }
}

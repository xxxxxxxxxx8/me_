// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test} from "forge-std/Test.sol";
import {QuietToken, Locker, BrokenLocker, FixedLocker} from "../src/10-UncheckedReturn.sol";

contract UncheckedReturnTest is Test {
    QuietToken private token = new QuietToken();
    address private thief = makeAddr("thief"); // has no tokens at all

    function open(Locker locker) private returns (Locker) {
        token.mint(address(this), 1000 ether);
        token.approve(address(locker), 1000 ether);
        locker.deposit(1000 ether); // other people's tokens
        vm.startPrank(thief);
        return locker;
    }

    function test_broken_locker_believes_in_1000_tokens_that_never_came() public {
        Locker locker = open(new BrokenLocker(token));
        locker.deposit(1000 ether);
        locker.withdraw(1000 ether);
        assertEq(token.balanceOf(thief), 1000 ether);
        emit log_named_decimal_uint("stolen tokens", token.balanceOf(thief), 18);
    }

    function test_fixed_locker_reads_the_answer_of_the_token() public {
        Locker locker = open(new FixedLocker(token));
        vm.expectRevert("no payment");
        locker.deposit(1000 ether);
        assertEq(token.balanceOf(address(locker)), 1000 ether);
        emit log_named_decimal_uint("stolen tokens", token.balanceOf(thief), 18);
    }
}

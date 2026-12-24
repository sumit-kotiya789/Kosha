// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @dev Broken on purpose. Used only to show the attacks.
contract VulnerableVault {
    IERC20 public immutable asset;
    uint256 public totalSupply;
    mapping(address user => uint256 shares) public balanceOf;

    constructor(IERC20 asset_) {
        asset = asset_;
    }

    function totalAssets() public view returns (uint256) {
        return asset.balanceOf(address(this));
    }

    function deposit(uint256 assets, address receiver) external returns (uint256 shares) {
        shares = totalSupply == 0 ? assets : assets * totalSupply / totalAssets();
        asset.transferFrom(msg.sender, address(this), assets);
        totalSupply += shares;
        balanceOf[receiver] += shares;
    }

    function distributeYield(uint256 amount) external {
        asset.transferFrom(msg.sender, address(this), amount);
    }

    function redeem(uint256 shares, address receiver, address owner) external returns (uint256 assets) {
        require(msg.sender == owner);
        uint256 balance = balanceOf[owner];
        require(shares <= balance);
        assets = shares * totalAssets() / totalSupply;
        asset.transfer(receiver, assets);
        balanceOf[owner] = balance - shares;
        totalSupply -= shares;
    }
}

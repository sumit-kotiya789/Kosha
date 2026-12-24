// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Address} from "@openzeppelin/contracts/utils/Address.sol";

interface IHook {
    function onTokenReceived() external;
}

contract HookToken is ERC20("Hook Token", "HOOK") {
    mapping(address account => bool) wantsCallback;

    constructor() {
        _mint(msg.sender, 1_000_000e18);
    }

    function registerForCallback() external {
        wantsCallback[msg.sender] = true;
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (wantsCallback[to]) IHook(to).onTokenReceived();
    }
}

contract ReentrantAttacker is IHook {
    address immutable vault;
    bytes reentrantCall;

    constructor(HookToken token, address vault_) {
        vault = vault_;
        token.approve(vault_, type(uint256).max);
        token.registerForCallback();
    }

    function attack(bytes calldata firstCall, bytes calldata secondCall) external {
        reentrantCall = secondCall;
        Address.functionCall(vault, firstCall);
    }

    function onTokenReceived() external {
        bytes memory data = reentrantCall;
        if (data.length == 0) return;
        delete reentrantCall;
        Address.functionCall(vault, data);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import "forge-std/Script.sol";
import "../src/GladiatorArena.sol";

contract RedeployArenaScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        // Existing Neural Network address
        address neuralNetworkAddress = 0xaf2e9Cf0610dE31D66E5906A93702C0D4E054bcb;

        vm.startBroadcast(deployerPrivateKey);

        // Deploy new Arena with existing Neural Network
        GladiatorArena arena = new GladiatorArena(neuralNetworkAddress);
        console.log("New GladiatorArena deployed at:", address(arena));

        vm.stopBroadcast();

        console.log("\n=== Update your frontend .env.local ===");
        console.log("NEXT_PUBLIC_ARENA_ADDRESS=", address(arena));
    }
}

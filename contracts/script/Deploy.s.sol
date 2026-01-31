// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import "forge-std/Script.sol";
import "../src/NeuralNetwork.sol";
import "../src/GladiatorArena.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy Neural Network
        NeuralNetwork neuralNetwork = new NeuralNetwork();
        console.log("NeuralNetwork deployed at:", address(neuralNetwork));

        // 2. Deploy Gladiator Arena
        GladiatorArena arena = new GladiatorArena(address(neuralNetwork));
        console.log("GladiatorArena deployed at:", address(arena));

        vm.stopBroadcast();

        console.log("\n=== Deployment Complete ===");
        console.log("Set these in your frontend .env.local:");
        console.log("NEXT_PUBLIC_NEURAL_NETWORK_ADDRESS=", address(neuralNetwork));
        console.log("NEXT_PUBLIC_ARENA_ADDRESS=", address(arena));
    }
}

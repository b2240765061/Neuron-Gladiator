// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import "forge-std/Test.sol";
import "../src/NeuralNetwork.sol";
import "../src/GladiatorArena.sol";

contract GladiatorArenaTest is Test {
    NeuralNetwork public neuralNetwork;
    GladiatorArena public arena;
    address public player = address(0x1);

    function setUp() public {
        neuralNetwork = new NeuralNetwork();
        arena = new GladiatorArena(address(neuralNetwork));
    }

    function testStartBattle() public {
        vm.prank(player);
        arena.startBattle();

        (
            uint8 playerHP,
            uint8 playerSTM,
            uint8 neuronHP,
            uint8 neuronSTM,
            uint8 distance,
            uint8 round,
            ,
            ,
            bool gameActive,
            bool playerTurn
        ) = arena.getGameState(player);

        assertEq(playerHP, 100);
        assertEq(playerSTM, 100);
        assertEq(neuronHP, 100);
        assertEq(neuronSTM, 100);
        assertEq(distance, 7);
        assertEq(round, 1);
        assertTrue(gameActive);
        assertTrue(playerTurn);
    }

    function testPlayerQuickAttack() public {
        vm.startPrank(player);
        arena.startBattle();
        arena.playerAction(0); // Quick Attack

        (
            ,
            uint8 playerSTM,
            ,
            ,
            ,
            ,
            uint8 lastPlayerAction,
            ,
            ,
            bool playerTurn
        ) = arena.getGameState(player);

        assertEq(playerSTM, 85); // 100 - 15
        assertEq(lastPlayerAction, 0);
        assertFalse(playerTurn); // NEURON's turn now
        vm.stopPrank();
    }

    function testFullRound() public {
        vm.startPrank(player);
        arena.startBattle();
        arena.playerAction(0); // Quick Attack
        arena.neuronAction(); // NEURON responds

        (
            ,
            ,
            ,
            ,
            ,
            uint8 round,
            ,
            uint8 lastNeuronAction,
            bool gameActive,
            bool playerTurn
        ) = arena.getGameState(player);

        assertEq(round, 2);
        assertTrue(lastNeuronAction <= 5); // Valid action
        assertTrue(gameActive);
        assertTrue(playerTurn); // Back to player
        vm.stopPrank();
    }

    function testCannotStartDuplicateBattle() public {
        vm.startPrank(player);
        arena.startBattle();

        vm.expectRevert("Battle already active");
        arena.startBattle();
        vm.stopPrank();
    }

    function testCannotAttackOutOfRange() public {
        vm.startPrank(player);
        arena.startBattle();

        vm.expectRevert("Too far for Heavy Attack");
        arena.playerAction(1); // Heavy Attack at distance 7
        vm.stopPrank();
    }

    function testTauntIsFree() public {
        vm.startPrank(player);
        arena.startBattle();

        // Drain stamina first
        arena.playerAction(1); // Heavy costs 30 - but we can't at distance 7
        // Let's use advance first
        arena.playerAction(2); // Advance costs 10
        arena.neuronAction();

        // Now at closer range, heavy should work
        arena.playerAction(1); // Heavy costs 30
        arena.neuronAction();

        arena.playerAction(1); // Heavy costs 30
        arena.neuronAction();

        // Low stamina now, taunt should still work
        arena.playerAction(5); // Taunt is free

        (
            ,
            uint8 playerSTM,
            ,
            ,
            ,
            ,
            uint8 lastPlayerAction,
            ,
            ,

        ) = arena.getGameState(player);

        assertEq(lastPlayerAction, 5);
        vm.stopPrank();
    }

    function testNeuralNetworkStats() public {
        // Play a few battles
        for (uint i = 0; i < 3; i++) {
            address testPlayer = address(uint160(i + 100));
            vm.startPrank(testPlayer);
            arena.startBattle();

            // Play until someone wins
            for (uint j = 0; j < 25; j++) {
                (,,,,,,,, bool gameActive, bool playerTurn) = arena.getGameState(testPlayer);
                if (!gameActive) break;

                if (playerTurn) {
                    (bool canDo,) = arena.canDoAction(testPlayer, 2);
                    if (canDo) {
                        arena.playerAction(2); // Advance
                    } else {
                        arena.playerAction(5); // Taunt
                    }
                } else {
                    arena.neuronAction();
                }
            }
            vm.stopPrank();
        }

        (uint256 totalBattles, uint256 wins, uint256 losses, uint256 winRate) = neuralNetwork.getStats();

        assertEq(totalBattles, 3);
        assertEq(wins + losses, totalBattles);
        assertTrue(winRate <= 100);
    }
}

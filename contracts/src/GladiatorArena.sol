// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import "./NeuralNetwork.sol";

/**
 * @title GladiatorArena
 * @notice Gladiator combat game logic
 */
contract GladiatorArena {
    NeuralNetwork public neuralNetwork;

    // ============ CONSTANTS ============
    uint8 public constant MAX_HP = 100;
    uint8 public constant MAX_STAMINA = 100;
    uint8 public constant STARTING_DISTANCE = 7;
    uint8 public constant MAX_DISTANCE = 10;
    uint8 public constant MIN_DISTANCE = 1;

    // Stamina costs
    uint8 public constant STM_QUICK = 15;
    uint8 public constant STM_HEAVY = 30;
    uint8 public constant STM_ADVANCE = 10;
    uint8 public constant STM_RETREAT = 15;
    uint8 public constant STM_BLOCK = 10;
    uint8 public constant STM_TAUNT = 0;

    // Stamina regen
    uint8 public constant STM_REGEN_BASE = 5;
    uint8 public constant STM_REGEN_BLOCK = 10;
    uint8 public constant STM_REGEN_TAUNT = 15;

    // Damage values
    uint8 public constant DMG_QUICK_MIN = 12;
    uint8 public constant DMG_QUICK_MAX = 18;
    uint8 public constant DMG_HEAVY_MIN = 25;
    uint8 public constant DMG_HEAVY_MAX = 35;

    // Actions enum
    uint8 public constant ACTION_QUICK = 0;
    uint8 public constant ACTION_HEAVY = 1;
    uint8 public constant ACTION_ADVANCE = 2;
    uint8 public constant ACTION_RETREAT = 3;
    uint8 public constant ACTION_BLOCK = 4;
    uint8 public constant ACTION_TAUNT = 5;

    // ============ GAME STATE ============
    struct GameState {
        uint8 playerHP;
        uint8 playerSTM;
        uint8 neuronHP;
        uint8 neuronSTM;
        uint8 distance;
        uint8 round;
        uint8 lastPlayerAction;
        uint8 lastNeuronAction;
        bool gameActive;
        bool playerTurn;
        address player;
    }

    mapping(address => GameState) public games;

    // Player history (for AI input)
    struct PlayerHistory {
        uint8[5] lastActions;     // Last 5 actions
        uint8 totalQuicks;
        uint8 totalHeavies;
        uint8 totalBlocks;
        uint8 totalRetreats;
    }
    mapping(address => PlayerHistory) public playerHistories;

    // ============ EVENTS ============
    event BattleStarted(address indexed player, uint8 distance);
    event PlayerAction(address indexed player, uint8 action, uint8 staminaCost);
    event NeuronThinking(address indexed player, int256[12] inputs);
    event NeuronAction(address indexed player, uint8 action, int256 confidence);
    event CombatResolved(
        address indexed player,
        uint8 playerDamage,
        uint8 neuronDamage,
        uint8 newDistance,
        string description
    );
    event BattleEnded(address indexed player, bool playerWon, uint8 rounds);

    constructor(address _neuralNetwork) {
        neuralNetwork = NeuralNetwork(_neuralNetwork);
    }

    /**
     * @notice Start a new battle
     */
    function startBattle() external {
        GameState storage game = games[msg.sender];
        require(!game.gameActive, "Battle already active");

        game.playerHP = MAX_HP;
        game.playerSTM = MAX_STAMINA;
        game.neuronHP = MAX_HP;
        game.neuronSTM = MAX_STAMINA;
        game.distance = STARTING_DISTANCE;
        game.round = 1;
        game.lastPlayerAction = 255; // None
        game.lastNeuronAction = 255;
        game.gameActive = true;
        game.playerTurn = true;
        game.player = msg.sender;

        // Reset history
        delete playerHistories[msg.sender];

        emit BattleStarted(msg.sender, STARTING_DISTANCE);
    }

    /**
     * @notice Player makes a move - NEURON responds automatically in same transaction
     */
    function playerAction(uint8 action) external {
        GameState storage game = games[msg.sender];
        require(game.gameActive, "No active battle");
        require(game.playerTurn, "Not your turn");
        require(action <= 5, "Invalid action");

        uint8 staminaCost = _getStaminaCost(action);
        require(game.playerSTM >= staminaCost || action == ACTION_TAUNT, "Not enough stamina");

        // Check attack range
        if (action == ACTION_QUICK) {
            require(game.distance <= 7, "Too far for Quick Attack");
        }
        if (action == ACTION_HEAVY) {
            require(game.distance <= 5, "Too far for Heavy Attack");
        }

        // Deduct stamina
        if (staminaCost > 0 && game.playerSTM >= staminaCost) {
            game.playerSTM -= staminaCost;
        }

        // Record action
        game.lastPlayerAction = action;
        _recordPlayerAction(msg.sender, action);

        emit PlayerAction(msg.sender, action, staminaCost);

        game.playerTurn = false;

        // === NEURON responds automatically ===
        _executeNeuronAction(msg.sender);
    }

    /**
     * @notice Internal: NEURON makes its move automatically
     */
    function _executeNeuronAction(address player) internal {
        GameState storage game = games[player];

        // Prepare inputs for neural network
        int256[12] memory inputs = _prepareInputs(player);
        emit NeuronThinking(player, inputs);

        // Get decision from neural network
        (uint8 action, int256 confidence) = neuralNetwork.think(inputs);

        // Validate action (stamina, range)
        action = _validateNeuronAction(player, action);

        // Deduct stamina
        uint8 staminaCost = _getStaminaCost(action);
        if (staminaCost > 0 && game.neuronSTM >= staminaCost) {
            game.neuronSTM -= staminaCost;
        }

        game.lastNeuronAction = action;

        emit NeuronAction(player, action, confidence);

        // Resolve combat
        _resolveCombat(player);
    }

    /**
     * @notice NEURON makes its move (legacy - kept for compatibility)
     */
    function neuronAction() external returns (uint8 action, int256 confidence) {
        GameState storage game = games[msg.sender];
        require(game.gameActive, "No active battle");
        require(!game.playerTurn, "Not NEURON's turn");

        _executeNeuronAction(msg.sender);

        return (game.lastNeuronAction, 0);
    }

    /**
     * @notice Prepare neural network inputs
     */
    function _prepareInputs(address player) internal view returns (int256[12] memory inputs) {
        GameState storage game = games[player];
        PlayerHistory storage history = playerHistories[player];

        // input[0]: Distance (normalized 0-1)
        inputs[0] = int256(uint256(game.distance)) * 1e17; // 0.1 per unit

        // input[1]: My (NEURON) HP ratio
        inputs[1] = int256(uint256(game.neuronHP)) * 1e16; // 0-1

        // input[2]: Enemy (Player) HP ratio
        inputs[2] = int256(uint256(game.playerHP)) * 1e16;

        // input[3]: My (NEURON) Stamina ratio
        inputs[3] = int256(uint256(game.neuronSTM)) * 1e16;

        // input[4]: Enemy (Player) Stamina ratio
        inputs[4] = int256(uint256(game.playerSTM)) * 1e16;

        // input[5]: Player's last action was attack? (Quick or Heavy)
        inputs[5] = (game.lastPlayerAction == ACTION_QUICK || game.lastPlayerAction == ACTION_HEAVY)
            ? int256(1e18) : int256(0);

        // input[6]: Player's last action was defensive? (Block or Retreat)
        inputs[6] = (game.lastPlayerAction == ACTION_BLOCK || game.lastPlayerAction == ACTION_RETREAT)
            ? int256(1e18) : int256(0);

        // input[7]: Am I in attack range? (distance <= 5)
        inputs[7] = game.distance <= 5 ? int256(1e18) : int256(0);

        // input[8]: HP advantage? (NEURON HP > Player HP)
        inputs[8] = game.neuronHP > game.playerHP ? int256(1e18) : int256(0);

        // input[9]: STM advantage?
        inputs[9] = game.neuronSTM > game.playerSTM ? int256(1e18) : int256(0);

        // input[10]: Player aggression score (attacks / total actions)
        uint8 totalActions = history.totalQuicks + history.totalHeavies +
                            history.totalBlocks + history.totalRetreats;
        if (totalActions > 0) {
            uint256 aggroRatio = uint256(history.totalQuicks + history.totalHeavies) * 1e18 / totalActions;
            inputs[10] = int256(aggroRatio);
        }

        // input[11]: Round number (normalized, max 20 rounds)
        inputs[11] = game.round > 20
            ? int256(1e18)
            : int256(uint256(game.round)) * 5e16;

        return inputs;
    }

    /**
     * @notice Validate and possibly adjust NEURON's action
     */
    function _validateNeuronAction(address player, uint8 action) internal view returns (uint8) {
        GameState storage game = games[player];

        // Check stamina
        uint8 stmCost = _getStaminaCost(action);
        if (game.neuronSTM < stmCost && action != ACTION_TAUNT) {
            return ACTION_TAUNT;
        }

        // Check range for attacks
        if (action == ACTION_QUICK && game.distance > 7) {
            return ACTION_ADVANCE;
        }
        if (action == ACTION_HEAVY && game.distance > 5) {
            return ACTION_QUICK; // Try quick instead
        }

        // Check if retreat makes sense
        if (action == ACTION_RETREAT && game.distance >= MAX_DISTANCE) {
            return ACTION_BLOCK;
        }

        return action;
    }

    /**
     * @notice Resolve combat after both actions
     */
    function _resolveCombat(address player) internal {
        GameState storage game = games[player];

        uint8 pAction = game.lastPlayerAction;
        uint8 nAction = game.lastNeuronAction;

        uint8 playerDamage = 0; // Damage dealt TO player
        uint8 neuronDamage = 0; // Damage dealt TO neuron
        string memory description;

        // ===== DISTANCE CHANGES =====
        if (pAction == ACTION_ADVANCE) {
            game.distance = game.distance > 2 ? game.distance - 2 : MIN_DISTANCE;
        }
        if (pAction == ACTION_RETREAT) {
            game.distance = game.distance + 3 > MAX_DISTANCE ? MAX_DISTANCE : game.distance + 3;
        }
        if (nAction == ACTION_ADVANCE) {
            game.distance = game.distance > 2 ? game.distance - 2 : MIN_DISTANCE;
        }
        if (nAction == ACTION_RETREAT) {
            game.distance = game.distance + 3 > MAX_DISTANCE ? MAX_DISTANCE : game.distance + 3;
        }

        // ===== COMBAT RESOLUTION =====

        // Player attacks
        if (pAction == ACTION_QUICK || pAction == ACTION_HEAVY) {
            bool blocked = (nAction == ACTION_BLOCK);
            bool taunting = (nAction == ACTION_TAUNT); // Taunt = vulnerable!
            // Retreat only has 50% chance to dodge, and only for quick attacks
            bool dodged = (nAction == ACTION_RETREAT) && (pAction == ACTION_QUICK) &&
                         (uint256(keccak256(abi.encodePacked(block.timestamp, "dodge1"))) % 100 < 50);

            if (dodged) {
                description = "NEURON dodged!";
            } else if (blocked && pAction == ACTION_QUICK) {
                description = "NEURON blocked!";
            } else if (blocked && pAction == ACTION_HEAVY) {
                // Heavy breaks block, but half damage
                neuronDamage = _calculateDamage(pAction, game.distance) / 2;
                description = "Block broken!";
            } else if (nAction == ACTION_RETREAT && pAction == ACTION_HEAVY) {
                // Heavy attack always hits even if retreating (reduced damage)
                neuronDamage = _calculateDamage(pAction, game.distance) * 75 / 100;
                description = "Heavy hit while retreating!";
            } else if (taunting) {
                // Punish taunt with 50% bonus damage!
                neuronDamage = _calculateDamage(pAction, game.distance) * 150 / 100;
                description = pAction == ACTION_QUICK ? "Quick punish on taunt!" : "Heavy punish on taunt!";
            } else {
                neuronDamage = _calculateDamage(pAction, game.distance);
                description = pAction == ACTION_QUICK ? "Quick hit!" : "Heavy hit!";
            }
        }

        // NEURON attacks
        if (nAction == ACTION_QUICK || nAction == ACTION_HEAVY) {
            bool blocked = (pAction == ACTION_BLOCK);
            bool taunting = (pAction == ACTION_TAUNT); // Taunt = vulnerable!
            // Retreat only has 50% chance to dodge, and only for quick attacks
            bool dodged = (pAction == ACTION_RETREAT) && (nAction == ACTION_QUICK) &&
                         (uint256(keccak256(abi.encodePacked(block.timestamp, "dodge2"))) % 100 < 50);

            if (dodged) {
                description = string(abi.encodePacked(description, " Player dodged!"));
            } else if (blocked && nAction == ACTION_QUICK) {
                description = string(abi.encodePacked(description, " Player blocked!"));
            } else if (blocked && nAction == ACTION_HEAVY) {
                playerDamage = _calculateDamage(nAction, game.distance) / 2;
                description = string(abi.encodePacked(description, " Player's block broken!"));
            } else if (pAction == ACTION_RETREAT && nAction == ACTION_HEAVY) {
                // Heavy attack always hits even if retreating (reduced damage)
                playerDamage = _calculateDamage(nAction, game.distance) * 75 / 100;
                description = string(abi.encodePacked(description, " NEURON heavy hit while retreating!"));
            } else if (taunting) {
                // Punish taunt with 50% bonus damage!
                playerDamage = _calculateDamage(nAction, game.distance) * 150 / 100;
                description = string(abi.encodePacked(
                    description,
                    nAction == ACTION_QUICK ? " NEURON punishes taunt!" : " NEURON heavy punishes taunt!"
                ));
            } else {
                playerDamage = _calculateDamage(nAction, game.distance);
                description = string(abi.encodePacked(
                    description,
                    nAction == ACTION_QUICK ? " NEURON quick hit!" : " NEURON heavy hit!"
                ));
            }
        }

        // ===== STAMINA REGEN =====
        // Base regen
        game.playerSTM = game.playerSTM + STM_REGEN_BASE > MAX_STAMINA
            ? MAX_STAMINA : game.playerSTM + STM_REGEN_BASE;
        game.neuronSTM = game.neuronSTM + STM_REGEN_BASE > MAX_STAMINA
            ? MAX_STAMINA : game.neuronSTM + STM_REGEN_BASE;

        // Block bonus
        if (pAction == ACTION_BLOCK) {
            game.playerSTM = game.playerSTM + STM_REGEN_BLOCK > MAX_STAMINA
                ? MAX_STAMINA : game.playerSTM + STM_REGEN_BLOCK;
        }
        if (nAction == ACTION_BLOCK) {
            game.neuronSTM = game.neuronSTM + STM_REGEN_BLOCK > MAX_STAMINA
                ? MAX_STAMINA : game.neuronSTM + STM_REGEN_BLOCK;
        }

        // Taunt bonus
        if (pAction == ACTION_TAUNT) {
            game.playerSTM = game.playerSTM + STM_REGEN_TAUNT > MAX_STAMINA
                ? MAX_STAMINA : game.playerSTM + STM_REGEN_TAUNT;
        }
        if (nAction == ACTION_TAUNT) {
            game.neuronSTM = game.neuronSTM + STM_REGEN_TAUNT > MAX_STAMINA
                ? MAX_STAMINA : game.neuronSTM + STM_REGEN_TAUNT;
        }

        // ===== APPLY DAMAGE (PLAYER STRIKES FIRST!) =====
        // Player damage to NEURON is applied first
        game.neuronHP = game.neuronHP > neuronDamage ? game.neuronHP - neuronDamage : 0;

        // If NEURON is dead, its attack doesn't land (first strike advantage)
        if (game.neuronHP == 0) {
            playerDamage = 0; // NEURON can't attack if dead
            description = string(abi.encodePacked(description, " NEURON falls!"));
        }

        game.playerHP = game.playerHP > playerDamage ? game.playerHP - playerDamage : 0;

        emit CombatResolved(player, playerDamage, neuronDamage, game.distance, description);

        // ===== CHECK WIN CONDITION =====
        if (game.playerHP == 0 || game.neuronHP == 0) {
            _endBattle(player);
            return;
        }

        // Next round
        game.round++;
        game.playerTurn = true;

        // Max rounds check (draw = NEURON wins for simplicity)
        if (game.round > 20) {
            _endBattle(player);
        }
    }

    function _calculateDamage(uint8 action, uint8 distance) internal view returns (uint8) {
        uint256 baseDamage; // Use uint256 to avoid overflow

        if (action == ACTION_QUICK) {
            // Random between min and max
            baseDamage = DMG_QUICK_MIN + (
                uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao)))
                % (DMG_QUICK_MAX - DMG_QUICK_MIN + 1)
            );
        } else if (action == ACTION_HEAVY) {
            baseDamage = DMG_HEAVY_MIN + (
                uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, "heavy")))
                % (DMG_HEAVY_MAX - DMG_HEAVY_MIN + 1)
            );
        } else {
            return 0;
        }

        // Distance multiplier (safe with uint256)
        if (distance <= 3) {
            baseDamage = baseDamage * 150 / 100; // +50% at melee
        } else if (distance <= 6) {
            baseDamage = baseDamage * 125 / 100; // +25% at close
        }
        // MID range = normal damage

        // Cap at 255 and return as uint8
        return baseDamage > 255 ? 255 : uint8(baseDamage);
    }

    function _getStaminaCost(uint8 action) internal pure returns (uint8) {
        if (action == ACTION_QUICK) return STM_QUICK;
        if (action == ACTION_HEAVY) return STM_HEAVY;
        if (action == ACTION_ADVANCE) return STM_ADVANCE;
        if (action == ACTION_RETREAT) return STM_RETREAT;
        if (action == ACTION_BLOCK) return STM_BLOCK;
        if (action == ACTION_TAUNT) return STM_TAUNT;
        return 0;
    }

    function _recordPlayerAction(address player, uint8 action) internal {
        PlayerHistory storage history = playerHistories[player];

        // Shift history
        for (uint i = 4; i > 0; i--) {
            history.lastActions[i] = history.lastActions[i-1];
        }
        history.lastActions[0] = action;

        // Update counters
        if (action == ACTION_QUICK) history.totalQuicks++;
        if (action == ACTION_HEAVY) history.totalHeavies++;
        if (action == ACTION_BLOCK) history.totalBlocks++;
        if (action == ACTION_RETREAT) history.totalRetreats++;
    }

    function _endBattle(address player) internal {
        GameState storage game = games[player];

        // Player wins if NEURON is dead, even if both die (player strikes first!)
        bool playerWon = game.neuronHP == 0;

        game.gameActive = false;

        // Train neural network
        int256[12] memory inputs = _prepareInputs(player);
        neuralNetwork.learn(inputs, !playerWon);

        emit BattleEnded(player, playerWon, game.round);
    }

    /**
     * @notice Forfeit current battle (surrender)
     */
    function forfeitBattle() external {
        GameState storage game = games[msg.sender];
        require(game.gameActive, "No active battle");

        game.gameActive = false;

        // NEURON wins by forfeit - train with this data
        int256[12] memory inputs = _prepareInputs(msg.sender);
        neuralNetwork.learn(inputs, true); // neuronWon = true

        emit BattleEnded(msg.sender, false, game.round);
    }

    // ============ VIEW FUNCTIONS ============

    function getGameState(address player) external view returns (
        uint8 playerHP,
        uint8 playerSTM,
        uint8 neuronHP,
        uint8 neuronSTM,
        uint8 distance,
        uint8 round,
        uint8 lastPlayerAction,
        uint8 lastNeuronAction,
        bool gameActive,
        bool playerTurn
    ) {
        GameState storage game = games[player];
        return (
            game.playerHP,
            game.playerSTM,
            game.neuronHP,
            game.neuronSTM,
            game.distance,
            game.round,
            game.lastPlayerAction,
            game.lastNeuronAction,
            game.gameActive,
            game.playerTurn
        );
    }

    function getCurrentInputs(address player) external view returns (int256[12] memory) {
        return _prepareInputs(player);
    }

    function canDoAction(address player, uint8 action) external view returns (bool, string memory) {
        GameState storage game = games[player];

        if (!game.gameActive) return (false, "No active battle");
        if (!game.playerTurn) return (false, "Not your turn");

        uint8 stmCost = _getStaminaCost(action);
        if (game.playerSTM < stmCost && action != ACTION_TAUNT) {
            return (false, "Not enough stamina");
        }

        if (action == ACTION_QUICK && game.distance > 7) {
            return (false, "Too far for Quick Attack (need distance <= 7)");
        }
        if (action == ACTION_HEAVY && game.distance > 5) {
            return (false, "Too far for Heavy Attack (need distance <= 5)");
        }
        if (action == ACTION_RETREAT && game.distance >= MAX_DISTANCE) {
            return (false, "Already at max distance");
        }

        return (true, "");
    }
}

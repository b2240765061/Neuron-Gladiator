// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

/**
 * @title NeuralNetwork
 * @notice On-chain neural network for gladiator AI
 * @dev 12 inputs -> 16 hidden -> 6 outputs
 */
contract NeuralNetwork {
    // ============ NETWORK ARCHITECTURE ============
    uint8 public constant INPUT_SIZE = 12;
    uint8 public constant HIDDEN_SIZE = 16;
    uint8 public constant OUTPUT_SIZE = 6;

    // Actions: 0=Quick, 1=Heavy, 2=Advance, 3=Retreat, 4=Block, 5=Taunt

    // ============ WEIGHTS (Fixed-point 1e18) ============
    // Solidity: T[A][B] means B arrays of T[A], so access is arr[outer][inner]
    int256[HIDDEN_SIZE][INPUT_SIZE] public weightsInputHidden;
    int256[OUTPUT_SIZE][HIDDEN_SIZE] public weightsHiddenOutput;

    // ============ BIASES ============
    int256[HIDDEN_SIZE] public biasHidden;
    int256[OUTPUT_SIZE] public biasOutput;

    // ============ LEARNING ============
    int256 public constant LEARNING_RATE = 2e16; // 0.02 (faster learning)

    // ============ LAST ACTIVATIONS (Visualization) ============
    int256[INPUT_SIZE] public lastInputs;
    int256[HIDDEN_SIZE] public lastHiddenActivations;
    int256[OUTPUT_SIZE] public lastOutputActivations;
    uint8 public lastDecision;
    int256 public lastConfidence;

    // ============ STATS ============
    uint256 public totalBattles;
    uint256 public wins;
    uint256 public losses;

    // ============ EVENTS ============
    event ThinkingStarted(address indexed player, int256[INPUT_SIZE] inputs);
    event HiddenLayerComputed(int256[HIDDEN_SIZE] activations);
    event DecisionMade(uint8 decision, int256 confidence, int256[OUTPUT_SIZE] outputs);
    event NetworkTrained(address indexed player, bool neuronWon, uint256 weightsUpdated);

    constructor() {
        _initializeWeights();
    }

    function _initializeWeights() internal {
        uint256 seed = uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            address(this)
        )));

        // Larger scale for better initial behavior
        int256 scaleIH = 5e17; // 0.5
        int256 scaleHO = 3e17; // 0.3

        // Input -> Hidden weights
        for (uint8 j = 0; j < HIDDEN_SIZE; j++) {
            for (uint8 i = 0; i < INPUT_SIZE; i++) {
                seed = uint256(keccak256(abi.encodePacked(seed, i, j)));
                int256 rand = int256(seed % 1e18) - 5e17; // -0.5 to +0.5
                weightsInputHidden[i][j] = (rand * scaleIH) / 1e18;
            }
            // Positive bias to help ReLU activate
            biasHidden[j] = 1e17; // 0.1
        }

        // Hidden -> Output weights
        for (uint8 j = 0; j < OUTPUT_SIZE; j++) {
            for (uint8 i = 0; i < HIDDEN_SIZE; i++) {
                seed = uint256(keccak256(abi.encodePacked(seed, i, j, "out")));
                int256 rand = int256(seed % 1e18) - 5e17;
                weightsHiddenOutput[i][j] = (rand * scaleHO) / 1e18;
            }
        }

        // Aggressive AI - prefers attacks
        biasOutput[0] = 8e16;  // Quick Attack - fast and reliable
        biasOutput[1] = 1e17;  // Heavy Attack - big damage
        biasOutput[2] = 5e16;  // Advance
        biasOutput[3] = 2e16;  // Retreat
        biasOutput[4] = 2e16;  // Block - only when needed
        biasOutput[5] = 1e16;  // Taunt
    }

    /**
     * @notice Forward pass - Select action from game state
     * @param inputs 12-dimensional normalized input vector
     * @return decision 0-5 action index
     * @return confidence Confidence score
     */
    function think(int256[INPUT_SIZE] calldata inputs) external returns (
        uint8 decision,
        int256 confidence
    ) {
        // Save inputs for visualization
        for (uint8 i = 0; i < INPUT_SIZE; i++) {
            lastInputs[i] = inputs[i];
        }
        emit ThinkingStarted(msg.sender, inputs);

        // ===== HIDDEN LAYER =====
        for (uint8 j = 0; j < HIDDEN_SIZE; j++) {
            int256 sum = biasHidden[j];
            for (uint8 i = 0; i < INPUT_SIZE; i++) {
                sum += (inputs[i] * weightsInputHidden[i][j]) / 1e18;
            }
            // ReLU activation
            lastHiddenActivations[j] = sum > 0 ? sum : int256(0);
        }
        emit HiddenLayerComputed(lastHiddenActivations);

        // ===== OUTPUT LAYER =====
        for (uint8 j = 0; j < OUTPUT_SIZE; j++) {
            int256 sum = biasOutput[j];
            for (uint8 i = 0; i < HIDDEN_SIZE; i++) {
                sum += (lastHiddenActivations[i] * weightsHiddenOutput[i][j]) / 1e18;
            }
            lastOutputActivations[j] = sum;
        }

        // ===== SMART COUNTER-PLAY STRATEGY =====
        // inputs[0] = distance (0.1 per unit, so 7 = 0.7e18)
        // inputs[1] = NEURON HP ratio
        // inputs[2] = Player HP ratio
        // inputs[3] = NEURON Stamina ratio
        // inputs[4] = Player Stamina ratio
        // inputs[5] = last player action was attack (Quick/Heavy)
        // inputs[6] = last player action was defensive (Block/Retreat)
        // inputs[7] = in attack range (distance <= 5)
        // inputs[8] = HP advantage (NEURON > Player)
        // inputs[9] = STM advantage (NEURON > Player)
        // inputs[10] = Player aggression score
        // inputs[11] = Round number

        // === DISTANCE-BASED STRATEGY ===
        // FAR (distance > 7): Must advance
        if (inputs[0] > 7e17) {
            lastOutputActivations[2] += 8e17; // Strong Advance bonus
        }
        // MID (distance 5-7): Quick attack range
        else if (inputs[0] > 5e17) {
            lastOutputActivations[0] += 3e17; // Quick bonus
            if (inputs[6] > 5e17) {
                // Player defensive? Advance to close gap
                lastOutputActivations[2] += 2e17;
            }
        }
        // CLOSE (distance 3-5): Heavy attack range - be aggressive!
        else if (inputs[0] > 3e17) {
            lastOutputActivations[1] += 4e17; // Heavy bonus - maximum damage range
            lastOutputActivations[0] += 2e17; // Quick also good
        }
        // MELEE (distance <= 3): All-out attack!
        else {
            lastOutputActivations[1] += 5e17; // Heavy is devastating here
            lastOutputActivations[0] += 3e17; // Quick for chip damage
        }

        // === COUNTER-PLAY STRATEGY ===
        // Player attacked last turn? Counter-attack or block
        if (inputs[5] > 5e17) {
            lastOutputActivations[0] += 3e17; // Quick counter-attack
            lastOutputActivations[4] += 2e17; // Sometimes block
        }

        // Player was defensive (Block/Retreat)? Punish hard!
        if (inputs[6] > 5e17) {
            lastOutputActivations[1] += 6e17; // Heavy breaks blocks
            lastOutputActivations[0] += 4e17; // Quick is also good
        }

        // === RESOURCE MANAGEMENT ===
        // Low stamina? Recover with Taunt
        if (inputs[3] < 3e17) {
            lastOutputActivations[5] += 6e17; // Taunt for stamina
            lastOutputActivations[4] += 2e17; // Block only if needed
        }

        // Player has low stamina? Be aggressive!
        if (inputs[4] < 3e17) {
            lastOutputActivations[0] += 3e17; // Quick attack
            lastOutputActivations[1] += 3e17; // Heavy attack
            lastOutputActivations[2] += 2e17; // Pressure them
        }

        // === HP-BASED STRATEGY ===
        // NEURON has HP advantage? Be aggressive
        if (inputs[8] > 5e17) {
            lastOutputActivations[0] += 2e17;
            lastOutputActivations[1] += 2e17;
            lastOutputActivations[2] += 2e17; // Close the gap
        }
        // NEURON is losing HP? Be careful but still attack
        else if (inputs[1] < 4e17) {
            lastOutputActivations[0] += 2e17; // Quick attack - less risky
            lastOutputActivations[3] += 2e17; // Create distance if needed
        }

        // === PATTERN RECOGNITION ===
        // High player aggression? Counter-attack!
        if (inputs[10] > 6e17) {
            lastOutputActivations[0] += 3e17; // Quick counter
            lastOutputActivations[1] += 2e17; // Heavy punish
        }
        // Low player aggression (passive)? Punish!
        else if (inputs[10] < 3e17) {
            lastOutputActivations[1] += 3e17; // Heavy attack passive players
            lastOutputActivations[5] += 2e17; // Safe to Taunt
        }

        // === LATE GAME ===
        // Round > 10? Time to end it
        if (inputs[11] > 5e17) {
            lastOutputActivations[0] += 2e17;
            lastOutputActivations[1] += 3e17;
            lastOutputActivations[2] += 2e17;
        }

        // ===== ARGMAX =====
        decision = 0;
        int256 maxVal = lastOutputActivations[0];
        for (uint8 i = 1; i < OUTPUT_SIZE; i++) {
            if (lastOutputActivations[i] > maxVal) {
                maxVal = lastOutputActivations[i];
                decision = i;
            }
        }

        lastDecision = decision;
        lastConfidence = maxVal;
        confidence = maxVal;

        emit DecisionMade(decision, confidence, lastOutputActivations);

        return (decision, confidence);
    }

    /**
     * @notice Learn from battle result
     * @param inputs Final game state inputs
     * @param neuronWon Did NEURON win?
     */
    function learn(int256[INPUT_SIZE] calldata inputs, bool neuronWon) external {
        totalBattles++;
        if (neuronWon) {
            wins++;
        } else {
            losses++;
        }

        // Forward pass to get activations
        int256[HIDDEN_SIZE] memory hiddenAct;
        for (uint8 j = 0; j < HIDDEN_SIZE; j++) {
            int256 sum = biasHidden[j];
            for (uint8 i = 0; i < INPUT_SIZE; i++) {
                sum += (inputs[i] * weightsInputHidden[i][j]) / 1e18;
            }
            hiddenAct[j] = sum > 0 ? sum : int256(0);
        }

        int256 delta = neuronWon ? LEARNING_RATE : -LEARNING_RATE;
        uint256 weightsUpdated = 0;

        // Update Hidden -> Output weights
        for (uint8 i = 0; i < HIDDEN_SIZE; i++) {
            if (hiddenAct[i] > 0) {
                weightsHiddenOutput[i][lastDecision] += delta;
                weightsUpdated++;
            }
        }

        // Update Input -> Hidden weights (smaller delta)
        for (uint8 i = 0; i < INPUT_SIZE; i++) {
            if (inputs[i] > 1e17) { // Input is significantly active
                for (uint8 j = 0; j < HIDDEN_SIZE; j++) {
                    if (hiddenAct[j] > 0) {
                        weightsInputHidden[i][j] += delta / 5;
                        weightsUpdated++;
                    }
                }
            }
        }

        // Update biases
        if (neuronWon) {
            biasOutput[lastDecision] += delta / 10;
        } else {
            biasOutput[lastDecision] -= delta / 10;
        }

        emit NetworkTrained(msg.sender, neuronWon, weightsUpdated);
    }

    // ============ GETTERS (Frontend) ============

    function getLastInputs() external view returns (int256[INPUT_SIZE] memory) {
        int256[INPUT_SIZE] memory inputs;
        for (uint8 i = 0; i < INPUT_SIZE; i++) {
            inputs[i] = lastInputs[i];
        }
        return inputs;
    }

    function getHiddenActivations() external view returns (int256[HIDDEN_SIZE] memory) {
        int256[HIDDEN_SIZE] memory hidden;
        for (uint8 i = 0; i < HIDDEN_SIZE; i++) {
            hidden[i] = lastHiddenActivations[i];
        }
        return hidden;
    }

    function getOutputActivations() external view returns (int256[OUTPUT_SIZE] memory) {
        int256[OUTPUT_SIZE] memory outputs;
        for (uint8 i = 0; i < OUTPUT_SIZE; i++) {
            outputs[i] = lastOutputActivations[i];
        }
        return outputs;
    }

    function getStats() external view returns (
        uint256 _totalBattles,
        uint256 _wins,
        uint256 _losses,
        uint256 _winRate
    ) {
        _totalBattles = totalBattles;
        _wins = wins;
        _losses = losses;
        _winRate = totalBattles > 0 ? (wins * 100) / totalBattles : 0;
    }

    function getLastDecisionInfo() external view returns (
        uint8 decision,
        int256 confidence,
        string memory actionName
    ) {
        decision = lastDecision;
        confidence = lastConfidence;

        if (lastDecision == 0) actionName = "Quick Attack";
        else if (lastDecision == 1) actionName = "Heavy Attack";
        else if (lastDecision == 2) actionName = "Advance";
        else if (lastDecision == 3) actionName = "Retreat";
        else if (lastDecision == 4) actionName = "Block";
        else if (lastDecision == 5) actionName = "Taunt";
    }
}

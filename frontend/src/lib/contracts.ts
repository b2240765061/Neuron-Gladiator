export const NEURAL_NETWORK_ADDRESS = process.env.NEXT_PUBLIC_NEURAL_NETWORK_ADDRESS as `0x${string}` || '0x0000000000000000000000000000000000000000';
export const ARENA_ADDRESS = process.env.NEXT_PUBLIC_ARENA_ADDRESS as `0x${string}` || '0x0000000000000000000000000000000000000000';

export const NEURAL_NETWORK_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "decision",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "int256",
        "name": "confidence",
        "type": "int256"
      },
      {
        "components": [],
        "indexed": false,
        "internalType": "int256[6]",
        "name": "outputs",
        "type": "int256[6]"
      }
    ],
    "name": "DecisionMade",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "components": [],
        "indexed": false,
        "internalType": "int256[16]",
        "name": "activations",
        "type": "int256[16]"
      }
    ],
    "name": "HiddenLayerComputed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "neuronWon",
        "type": "bool"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "weightsUpdated",
        "type": "uint256"
      }
    ],
    "name": "NetworkTrained",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "components": [],
        "indexed": false,
        "internalType": "int256[12]",
        "name": "inputs",
        "type": "int256[12]"
      }
    ],
    "name": "ThinkingStarted",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "getHiddenActivations",
    "outputs": [
      {
        "internalType": "int256[16]",
        "name": "",
        "type": "int256[16]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getLastDecisionInfo",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "decision",
        "type": "uint8"
      },
      {
        "internalType": "int256",
        "name": "confidence",
        "type": "int256"
      },
      {
        "internalType": "string",
        "name": "actionName",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getLastInputs",
    "outputs": [
      {
        "internalType": "int256[12]",
        "name": "",
        "type": "int256[12]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getOutputActivations",
    "outputs": [
      {
        "internalType": "int256[6]",
        "name": "",
        "type": "int256[6]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getStats",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "_totalBattles",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_wins",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_losses",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_winRate",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "int256[12]",
        "name": "inputs",
        "type": "int256[12]"
      },
      {
        "internalType": "bool",
        "name": "neuronWon",
        "type": "bool"
      }
    ],
    "name": "learn",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "int256[12]",
        "name": "inputs",
        "type": "int256[12]"
      }
    ],
    "name": "think",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "decision",
        "type": "uint8"
      },
      {
        "internalType": "int256",
        "name": "confidence",
        "type": "int256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;

export const ARENA_ABI = [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_neuralNetwork",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "playerWon",
        "type": "bool"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "rounds",
        "type": "uint8"
      }
    ],
    "name": "BattleEnded",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "distance",
        "type": "uint8"
      }
    ],
    "name": "BattleStarted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "playerDamage",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "neuronDamage",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "newDistance",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "description",
        "type": "string"
      }
    ],
    "name": "CombatResolved",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "action",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "int256",
        "name": "confidence",
        "type": "int256"
      }
    ],
    "name": "NeuronAction",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "components": [],
        "indexed": false,
        "internalType": "int256[12]",
        "name": "inputs",
        "type": "int256[12]"
      }
    ],
    "name": "NeuronThinking",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "action",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "staminaCost",
        "type": "uint8"
      }
    ],
    "name": "PlayerAction",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "player",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "action",
        "type": "uint8"
      }
    ],
    "name": "canDoAction",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      },
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "player",
        "type": "address"
      }
    ],
    "name": "getCurrentInputs",
    "outputs": [
      {
        "internalType": "int256[12]",
        "name": "",
        "type": "int256[12]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "player",
        "type": "address"
      }
    ],
    "name": "getGameState",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "playerHP",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "playerSTM",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "neuronHP",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "neuronSTM",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "distance",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "round",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "lastPlayerAction",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "lastNeuronAction",
        "type": "uint8"
      },
      {
        "internalType": "bool",
        "name": "gameActive",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "playerTurn",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "neuronAction",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "action",
        "type": "uint8"
      },
      {
        "internalType": "int256",
        "name": "confidence",
        "type": "int256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint8",
        "name": "action",
        "type": "uint8"
      }
    ],
    "name": "playerAction",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "startBattle",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "forfeitBattle",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;

// Action names for display
export const ACTION_NAMES = [
  'Quick Attack',
  'Heavy Attack',
  'Advance',
  'Retreat',
  'Block',
  'Taunt'
];

// Action emojis
export const ACTION_EMOJIS = ['⚡', '💪', '🚶', '🏃', '🛡️', '😤'];

// Stamina costs
export const STAMINA_COSTS = [15, 30, 10, 15, 10, 0];

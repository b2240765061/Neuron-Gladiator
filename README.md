# NEURON GLADIATOR

On-chain neural network gladiator combat game for Monad Blitz Ankara Hackathon.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  [X] NEURON GLADIATOR                   [Connect Wallet]  Wins: 47%    │
├──────────────────────────────────┬──────────────────────────────────────┤
│                                  │                                      │
│           ARENA (50%)            │         NEURON'S BRAIN (50%)         │
│                                  │                                      │
│  ┌────────────────────────────┐  │  ┌────────────────────────────────┐  │
│  │ DISTANCE: [■■■■□□□□□□] MID │  │  │     3D NEURAL NETWORK          │  │
│  └────────────────────────────┘  │  │                                │  │
│                                  │  │  INPUT      HIDDEN     OUTPUT  │  │
│       (o_o)       [O_O]         │  │                                │  │
│        /|\         \|/          │  │  ● dist    ╭──●──╮    ○ quick  │  │
│        / \         / \          │  │  ● myHP   │  ●  │    ● HEAVY ←│  │
│                                  │  │  ● mySTM ─┼──●──┼─── ○ advance│  │
│        YOU         NEURON        │  │  ● enHP   │  ●  │    ○ retreat│  │
│                                  │  │  ● enSTM  ╰──●──╯    ○ block  │  │
│  ┌──────────────┬──────────────┐ │  │                      ○ taunt │  │
│  │ YOU          │ NEURON       │ │  │                                │  │
│  │ HP:  ████░░  │ HP:  █████░  │ │  └────────────────────────────────┘  │
│  │      70/100  │       85/100 │ │                                      │
│  │ STM: ███░░░  │ STM: ████░░  │ │  DECISION: 💪 HEAVY ATTACK          │
│  │      45/100  │       65/100 │ │  Confidence: 78%                    │
│  └──────────────┴──────────────┘ │  "Player STM low, likely to Block"  │
│                                  │                                      │
│  [Quick] [Heavy] [Advance]       │  Training: 1,247 battles learned    │
│  [Retreat] [Block] [Taunt]       │                                      │
│                                  │                                      │
│  Round: 5  |  Your turn!         │  TX: 0x7f3...2b1                    │
└──────────────────────────────────┴──────────────────────────────────────┘
```

## Concept

Swords and Sandals style gladiator game. You vs On-Chain Neural Network. Distance management, stamina, attack types. NEURON learns your patterns and uses them against you.

**Key Feature**: Half the screen shows the game, half shows NEURON's brain in REAL-TIME. Which inputs are active (distance, HP, stamina...), which patterns were detected in the hidden layer, which action was selected in the output - all visible live.

## Game Mechanics

### Resources
- **HP (Health Points)**: 0-100, zero = you lose
- **STAMINA (STM)**: 0-100, regenerates each turn
  - Base regen: +5 per turn
  - Block: +10 extra
  - Taunt: +15 extra

### Distance System
```
10: FAR      [■■■■■■■■■■]  - Only Advance/Taunt/Retreat
7-9: MID    [■■■■■■■□□□]  - Quick Attack range
4-6: CLOSE  [■■■■□□□□□□]  - Heavy Attack range (bonus damage)
1-3: MELEE  [■■□□□□□□□□]  - All attacks powerful, hard to escape
```

### Actions
| Action   | STM  | Range | Damage  | Effect                    |
|----------|------|-------|---------|---------------------------|
| Quick    | 15   | ≤7    | 12-18   | Fast, can be blocked      |
| Heavy    | 30   | ≤5    | 25-35   | Slow, breaks blocks       |
| Advance  | 10   | any   | -       | Distance -2               |
| Retreat  | 15   | any   | -       | Distance +3               |
| Block    | 10   | any   | -       | Blocks Quick, +10 STM     |
| Taunt    | 0    | any   | -       | +15 STM, provoke opponent |

### Distance Bonuses
- MELEE (1-3): +50% damage
- CLOSE (4-6): +25% damage
- MID (7-9): normal damage
- FAR (10): out of attack range

## Tech Stack

### Smart Contracts
- Solidity 0.8.25
- Foundry
- Monad Testnet (Chain ID: 10143)

### Frontend
- Next.js 14
- React Three Fiber (3D Neural Network visualization)
- Privy (wallet connection)
- Wagmi + Viem
- Tailwind CSS
- Framer Motion

## Project Structure

```
neuron-gladiator/
├── contracts/
│   ├── src/
│   │   ├── NeuralNetwork.sol      # 12→16→6 Neural Network
│   │   └── GladiatorArena.sol     # Game logic
│   ├── script/
│   │   └── Deploy.s.sol
│   ├── test/
│   │   └── GladiatorArena.t.sol
│   └── foundry.toml
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   │   ├── Arena.tsx          # Game UI
│   │   │   ├── NeuronBrain3D.tsx  # 3D Brain visualization
│   │   │   ├── NeuronStats.tsx    # Decision info
│   │   │   └── BattleResult.tsx   # Win/lose modal
│   │   ├── lib/
│   │   └── hooks/
│   ├── package.json
│   └── .env.local.example
└── README.md
```

## Setup

### 1. Deploy Contracts

```bash
cd contracts

# Install Foundry (if not installed)
curl -L https://foundry.paradigm.xyz | bash
foundryup

# Install dependencies
forge install

# Build
forge build

# Test
forge test

# Deploy to Monad Testnet
export PRIVATE_KEY=0x...
forge script script/Deploy.s.sol:DeployScript \
  --rpc-url https://testnet-rpc.monad.xyz \
  --broadcast \
  --gas-price 50gwei

# Note the deployed addresses!
```

### 2. Setup Frontend

```bash
cd frontend

# Copy env example
cp .env.local.example .env.local

# Edit .env.local with your contract addresses and Privy App ID
# Get Privy App ID from https://dashboard.privy.io

# Install dependencies
npm install

# Run dev server
npm run dev
```

### 3. Get Testnet MON

Get testnet tokens from: https://testnet.monad.xyz

## Neural Network Details

The on-chain neural network has:
- **12 Inputs**: Distance, HP ratios, Stamina ratios, Last action type, Range check, HP/STM advantage, Aggression score, Round number
- **16 Hidden Neurons**: ReLU activation
- **6 Outputs**: Quick, Heavy, Advance, Retreat, Block, Taunt

Learning:
- Xavier initialization
- Learning rate: 0.005
- Updates weights after each battle based on win/loss
- All players contribute to the same NEURON (collective learning)

## Demo Script

> "This is NEURON Gladiator. Have you played Swords and Sandals? This is the blockchain version - but your opponent is a real neural network.
>
> Distance management, stamina, attack timing - it learns everything. It has fought 1,200 gladiators and won 47% of them.
>
> Watch now - I did a Heavy Attack. The brain on the right is active. 12 inputs: distance, HPs, staminas, my last moves. 16 hidden neurons process these. And one of 6 outputs lights up - NEURON's decision.
>
> It retreated because my stamina is high, it expected Heavy. It read my pattern.
>
> Completely on-chain. 320 weights, all on Monad. Learns from every battle.
>
> Who wants to enter the arena?"

## License

MIT

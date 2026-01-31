'use client';

import { useState, useCallback, useEffect } from 'react';
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi';
import { ARENA_ADDRESS, ARENA_ABI } from '@/lib/contracts';
import { canPerformAction } from '@/lib/gameLogic';

export interface GameState {
  playerHP: number;
  playerSTM: number;
  neuronHP: number;
  neuronSTM: number;
  distance: number;
  round: number;
  lastPlayerAction: number;
  lastNeuronAction: number;
  gameActive: boolean;
  playerTurn: boolean;
}

export interface BattleResult {
  playerWon: boolean;
  rounds: number;
}

export function useGladiator(onActionComplete?: () => void) {
  const { address } = useAccount();
  const [combatLog, setCombatLog] = useState<string[]>([]);
  const [battleResult, setBattleResult] = useState<BattleResult | null>(null);

  // Read game state (no auto-polling - only refetch manually after actions)
  const { data: gameStateData, refetch: refetchGameState } = useReadContract({
    address: ARENA_ADDRESS,
    abi: ARENA_ABI,
    functionName: 'getGameState',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
    },
  });

  // Parse game state
  const gameState: GameState = gameStateData
    ? {
        playerHP: Number(gameStateData[0]),
        playerSTM: Number(gameStateData[1]),
        neuronHP: Number(gameStateData[2]),
        neuronSTM: Number(gameStateData[3]),
        distance: Number(gameStateData[4]),
        round: Number(gameStateData[5]),
        lastPlayerAction: Number(gameStateData[6]),
        lastNeuronAction: Number(gameStateData[7]),
        gameActive: gameStateData[8],
        playerTurn: gameStateData[9],
      }
    : {
        playerHP: 100,
        playerSTM: 100,
        neuronHP: 100,
        neuronSTM: 100,
        distance: 7,
        round: 1,
        lastPlayerAction: 255,
        lastNeuronAction: 255,
        gameActive: false,
        playerTurn: true,
      };

  // Write contracts - with error handling
  const {
    writeContract: writeStartBattle,
    data: startBattleHash,
    error: startBattleError,
    isPending: isStartingBattle,
    reset: resetStartBattle
  } = useWriteContract();

  const {
    writeContract: writePlayerAction,
    data: playerActionHash,
    error: playerActionError,
    isPending: isDoingPlayerAction,
    reset: resetPlayerAction
  } = useWriteContract();

  const {
    writeContract: writeNeuronAction,
    data: neuronActionHash,
    error: neuronActionError,
    isPending: isDoingNeuronAction,
    reset: resetNeuronAction
  } = useWriteContract();

  // Wait for transactions
  const { isSuccess: startBattleSuccess, isError: startBattleTxError } = useWaitForTransactionReceipt({ hash: startBattleHash });
  const { isSuccess: playerActionSuccess, isError: playerActionTxError } = useWaitForTransactionReceipt({ hash: playerActionHash });
  const { isSuccess: neuronActionSuccess, isError: neuronActionTxError } = useWaitForTransactionReceipt({ hash: neuronActionHash });

  // Start battle
  const startBattle = useCallback(() => {
    resetStartBattle();
    setBattleResult(null);
    setCombatLog(['Starting battle...']);

    writeStartBattle({
      address: ARENA_ADDRESS,
      abi: ARENA_ABI,
      functionName: 'startBattle',
    });
  }, [writeStartBattle, resetStartBattle]);

  // Player action
  const playerAction = useCallback((action: number) => {
    if (!gameState.playerTurn || !gameState.gameActive) return;

    resetPlayerAction();
    const actionNames = ['Quick Attack', 'Heavy Attack', 'Advance', 'Retreat', 'Block', 'Taunt'];
    setCombatLog(prev => [...prev, `You: ${actionNames[action]}`]);

    writePlayerAction({
      address: ARENA_ADDRESS,
      abi: ARENA_ABI,
      functionName: 'playerAction',
      args: [action],
    });
  }, [gameState.playerTurn, gameState.gameActive, writePlayerAction, resetPlayerAction]);

  // Trigger NEURON action
  const triggerNeuronAction = useCallback(() => {
    if (gameState.playerTurn || !gameState.gameActive) return;

    resetNeuronAction();
    writeNeuronAction({
      address: ARENA_ADDRESS,
      abi: ARENA_ABI,
      functionName: 'neuronAction',
    });
  }, [gameState.playerTurn, gameState.gameActive, writeNeuronAction, resetNeuronAction]);

  // Can do action check
  const canDoAction = useCallback((action: number): { can: boolean; reason: string } => {
    if (!gameState.gameActive) return { can: false, reason: 'No active battle' };
    if (!gameState.playerTurn) return { can: false, reason: "Not your turn" };

    const result = canPerformAction(action, gameState.playerSTM, gameState.distance);
    return { can: result.valid, reason: result.reason };
  }, [gameState]);

  // Handle transaction successes
  useEffect(() => {
    if (startBattleSuccess) {
      setCombatLog(['Battle started! You move first.']);
      refetchGameState();
    }
  }, [startBattleSuccess, refetchGameState]);

  useEffect(() => {
    if (playerActionSuccess) {
      refetchGameState();
      // Notify that action completed - for animation trigger
      onActionComplete?.();
    }
  }, [playerActionSuccess, refetchGameState, onActionComplete]);

  useEffect(() => {
    if (neuronActionSuccess) {
      refetchGameState();
    }
  }, [neuronActionSuccess, refetchGameState]);

  // Handle errors
  useEffect(() => {
    if (startBattleError) {
      console.error('Start battle error:', startBattleError);
      setCombatLog(prev => [...prev, `Error: ${startBattleError.message.slice(0, 100)}`]);
    }
  }, [startBattleError]);

  useEffect(() => {
    if (playerActionError) {
      console.error('Player action error:', playerActionError);
      setCombatLog(prev => [...prev, `Action failed: ${playerActionError.message.slice(0, 50)}`]);
    }
  }, [playerActionError]);

  useEffect(() => {
    if (neuronActionError) {
      console.error('Neuron action error:', neuronActionError);
      setCombatLog(prev => [...prev, `NEURON error: ${neuronActionError.message.slice(0, 50)}`]);
    }
  }, [neuronActionError]);

  useEffect(() => {
    if (startBattleTxError || playerActionTxError || neuronActionTxError) {
      setCombatLog(prev => [...prev, 'Transaction failed on chain']);
    }
  }, [startBattleTxError, playerActionTxError, neuronActionTxError]);

  // Track last logged neuron action to avoid duplicates
  const [lastLoggedNeuronAction, setLastLoggedNeuronAction] = useState<number | null>(null);
  const [lastLoggedRound, setLastLoggedRound] = useState<number>(0);

  // Add NEURON action to combat log when game state updates
  useEffect(() => {
    // Log neuron action when:
    // 1. Neuron made an action (not 255)
    // 2. It's now player's turn (neuron just finished)
    // 3. We haven't logged this action for this round yet
    if (
      gameState.lastNeuronAction !== 255 &&
      gameState.playerTurn &&
      gameState.gameActive &&
      (gameState.lastNeuronAction !== lastLoggedNeuronAction || gameState.round !== lastLoggedRound)
    ) {
      const actionNames = ['Quick Attack', 'Heavy Attack', 'Advance', 'Retreat', 'Block', 'Taunt'];
      setCombatLog(prev => [...prev, `NEURON: ${actionNames[gameState.lastNeuronAction]}`]);
      setLastLoggedNeuronAction(gameState.lastNeuronAction);
      setLastLoggedRound(gameState.round);
    }
  }, [gameState.lastNeuronAction, gameState.playerTurn, gameState.gameActive, gameState.round, lastLoggedNeuronAction, lastLoggedRound]);

  // Compute isLoading from pending states
  const actualIsLoading = isStartingBattle || isDoingPlayerAction || isDoingNeuronAction;

  // Check for battle end
  useEffect(() => {
    if (!gameState.gameActive && gameState.round > 1) {
      const playerWon = gameState.neuronHP === 0 && gameState.playerHP > 0;
      setBattleResult({
        playerWon,
        rounds: gameState.round,
      });
      setCombatLog(prev => [
        ...prev,
        playerWon ? 'Victory! You defeated NEURON!' : 'Defeat... NEURON wins!'
      ]);
    }
  }, [gameState.gameActive, gameState.round, gameState.playerHP, gameState.neuronHP]);

  return {
    gameState,
    startBattle,
    playerAction,
    triggerNeuronAction,
    canDoAction,
    isLoading: actualIsLoading,
    combatLog,
    battleResult,
    refetchGameState,
  };
}

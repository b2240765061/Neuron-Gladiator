'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import dynamic from 'next/dynamic';
import Arena from '@/components/Arena';
import NeuronStats from '@/components/NeuronStats';
import BattleResult from '@/components/BattleResult';
import { useGladiator } from '@/hooks/useGladiator';
import { useNeuronBrain } from '@/hooks/useNeuronBrain';

// Dynamic import for 3D component (no SSR)
const NeuronBrain3D = dynamic(() => import('@/components/NeuronBrain3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#0a0a12]">
      <div className="text-white/50 animate-pulse">Loading Brain...</div>
    </div>
  ),
});

export default function Home() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const [mounted, setMounted] = useState(false);

  const {
    inputActivations,
    hiddenActivations,
    outputActivations,
    decision,
    confidence,
    thinkingPhase,
    setThinkingPhase,
    stats,
    txHash,
    refetchAll,
  } = useNeuronBrain();

  // Callback when action transaction completes - start animation AFTER tx confirmed
  const handleActionComplete = useCallback(() => {
    // Refetch neural network data first
    refetchAll();

    // Start thinking animation AFTER transaction is confirmed
    setThinkingPhase('input');
    setTimeout(() => setThinkingPhase('hidden'), 400);
    setTimeout(() => setThinkingPhase('output'), 800);
    setTimeout(() => {
      setThinkingPhase('done');
      setTimeout(() => setThinkingPhase('idle'), 500);
    }, 1200);
  }, [refetchAll, setThinkingPhase]);

  const {
    gameState,
    startBattle,
    playerAction,
    canDoAction,
    isLoading,
    combatLog,
    battleResult,
    refetchGameState,
  } = useGladiator(handleActionComplete);

  // Hydration fix
  useEffect(() => {
    setMounted(true);
  }, []);

  // Wrapped player action - just send the transaction, animation happens after
  const handlePlayerAction = (action: number) => {
    // Execute player action (neuron responds automatically in same tx)
    // Animation will start when transaction completes via handleActionComplete
    playerAction(action);
  };

  const handleConnect = () => {
    const injectedConnector = connectors.find(c => c.id === 'injected');
    if (injectedConnector) {
      connect({ connector: injectedConnector });
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <main className="h-screen bg-[#0a0a0a] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-14 border-b border-white/10 flex items-center justify-between px-6 bg-[#111111]">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-mono text-red-500">[X]</span>
          <span className="text-white font-bold text-xl tracking-wide">NEURON GLADIATOR</span>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-sm">
            <span className="text-white/50">AI Win Rate: </span>
            <span className={`font-bold ${stats.winRate >= 50 ? 'text-red-400' : 'text-green-400'}`}>
              {stats.winRate.toFixed(1)}%
            </span>
          </div>
          <div className="text-sm">
            <span className="text-white/50">Battles: </span>
            <span className="text-white font-bold">{stats.totalBattles.toLocaleString()}</span>
          </div>

          {isConnected && address ? (
            <button
              onClick={() => disconnect()}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg hover:bg-white/20 transition-colors"
            >
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-white/80 text-sm">
                {address.slice(0, 6)}...{address.slice(-4)}
              </span>
            </button>
          ) : (
            <button
              onClick={handleConnect}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg font-bold text-white transition-colors"
            >
              Connect Wallet
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Arena (50%) */}
        <div className="w-1/2 border-r border-white/10">
          {!isConnected ? (
            <div className="h-full flex items-center justify-center bg-[#0d0d0d]">
              <div className="text-center">
                <div className="text-6xl mb-4 font-mono text-white/80">[?_?]</div>
                <p className="text-white/50 mb-4">Connect wallet to enter the arena</p>
                <button
                  onClick={handleConnect}
                  className="px-6 py-3 bg-red-600 hover:bg-red-500 rounded-lg font-bold text-white transition-colors"
                >
                  Connect Wallet
                </button>
              </div>
            </div>
          ) : !gameState.gameActive ? (
            <div className="h-full flex items-center justify-center bg-[#0d0d0d]">
              <div className="text-center">
                <div className="text-6xl mb-4 font-mono text-white/80">[O_O]</div>
                <h2 className="text-white text-2xl font-bold mb-2">Ready for Battle?</h2>
                <p className="text-white/50 mb-6 max-w-md">
                  Face NEURON, an AI that learns from every battle.
                  It has fought {stats.totalBattles} gladiators and won {stats.winRate.toFixed(0)}% of them.
                </p>
                <button
                  onClick={startBattle}
                  disabled={isLoading}
                  className="px-8 py-4 bg-red-600 hover:bg-red-500 rounded-lg text-white font-bold text-xl transition-all hover:scale-105 disabled:opacity-50"
                >
                  {isLoading ? 'Preparing...' : 'Enter Arena'}
                </button>
              </div>
            </div>
          ) : (
            <Arena
              playerHP={gameState.playerHP}
              playerSTM={gameState.playerSTM}
              neuronHP={gameState.neuronHP}
              neuronSTM={gameState.neuronSTM}
              distance={gameState.distance}
              round={gameState.round}
              lastPlayerAction={gameState.lastPlayerAction}
              lastNeuronAction={gameState.lastNeuronAction}
              isPlayerTurn={gameState.playerTurn}
              gameActive={gameState.gameActive}
              onAction={handlePlayerAction}
              canDoAction={canDoAction}
              combatLog={combatLog}
            />
          )}
        </div>

        {/* Right: Brain (50%) */}
        <div className="w-1/2 flex flex-col">
          {/* 3D Brain (top 70%) */}
          <div className="flex-1 min-h-0">
            <NeuronBrain3D
              inputActivations={inputActivations}
              hiddenActivations={hiddenActivations}
              outputActivations={outputActivations}
              decision={decision}
              confidence={confidence}
              thinkingPhase={thinkingPhase}
              isThinking={thinkingPhase !== 'idle' && thinkingPhase !== 'done'}
            />
          </div>

          {/* Stats (bottom) */}
          <div className="h-64 border-t border-white/10 p-4 overflow-y-auto">
            <NeuronStats
              decision={decision}
              confidence={confidence}
              thinkingPhase={thinkingPhase}
              totalBattles={stats.totalBattles}
              wins={stats.wins}
              winRate={stats.winRate}
              txHash={txHash}
            />
          </div>
        </div>
      </div>

      {/* Battle Result Modal */}
      <BattleResult
        isOpen={battleResult !== null}
        playerWon={battleResult?.playerWon || false}
        rounds={battleResult?.rounds || 0}
        onPlayAgain={startBattle}
        onClose={() => {}}
      />
    </main>
  );
}

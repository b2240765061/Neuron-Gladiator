'use client';

interface NeuronStatsProps {
  decision: number;
  confidence: number;
  thinkingPhase: 'idle' | 'input' | 'hidden' | 'output' | 'done';
  totalBattles: number;
  wins: number;
  winRate: number;
  txHash?: string;
  reasoning?: string;
}

const ACTION_NAMES = [
  'Quick Attack',
  'Heavy Attack',
  'Advance',
  'Retreat',
  'Block',
  'Taunt'
];

const REASONING_TEMPLATES: Record<number, string[]> = {
  0: [
    "Player stamina is high, expecting aggressive play",
    "In range for quick strike, low risk",
    "Need chip damage before they recover"
  ],
  1: [
    "Player likely to block, heavy breaks through",
    "Low stamina detected, time to punish",
    "Close range, maximum damage opportunity"
  ],
  2: [
    "Too far for attacks, closing distance",
    "Need to pressure, moving in",
    "Player retreating, must follow"
  ],
  3: [
    "Low HP, need to create space",
    "Stamina critical, tactical retreat",
    "Baiting player to overextend"
  ],
  4: [
    "Expecting quick attack, blocking",
    "Need stamina recovery, defensive stance",
    "Player pattern suggests incoming attack"
  ],
  5: [
    "Stamina critical, must recover",
    "Player is passive, safe to taunt",
    "Psychological warfare, building resources"
  ]
};

export default function NeuronStats({
  decision,
  confidence,
  thinkingPhase,
  totalBattles,
  wins,
  winRate,
  txHash,
  reasoning
}: NeuronStatsProps) {
  const displayReasoning = reasoning ||
    REASONING_TEMPLATES[decision]?.[Math.floor(Math.random() * 3)] ||
    "Analyzing battle state...";

  const isThinking = thinkingPhase !== 'idle' && thinkingPhase !== 'done';

  return (
    <div className="bg-black/60 backdrop-blur-sm rounded-lg border border-white/10 p-3 h-full flex flex-col">
      {/* Header + Decision in one row */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white/50 text-xs font-bold tracking-wider">
          NEURON DECISION
        </h3>
        <span className={`font-bold ${isThinking ? 'animate-pulse text-yellow-400' : 'text-green-400'}`}>
          {isThinking ? 'Thinking...' : ACTION_NAMES[decision] || 'Waiting...'}
        </span>
      </div>

      {/* Confidence bar */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-white/60 text-xs">Confidence:</span>
        <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-yellow-500 to-green-500 transition-all duration-500"
            style={{ width: `${Math.min((confidence / 1e18) * 100, 100)}%` }}
          />
        </div>
        <span className="text-white text-xs w-10 text-right">
          {((confidence / 1e18) * 100).toFixed(0)}%
        </span>
      </div>

      {/* Reasoning */}
      <div className="mb-2 p-2 bg-white/5 rounded border border-white/10">
        <div className="text-white/80 text-xs italic">
          &quot;{displayReasoning}&quot;
        </div>
      </div>

      {/* Stats - single row */}
      <div className="flex justify-between text-xs mb-2">
        <div>
          <span className="text-white/50">Battles: </span>
          <span className="text-white">{totalBattles}</span>
        </div>
        <div>
          <span className="text-white/50">Wins: </span>
          <span className="text-green-400">{wins}</span>
        </div>
        <div>
          <span className="text-white/50">Rate: </span>
          <span className={winRate >= 50 ? 'text-red-400' : 'text-green-400'}>
            {winRate.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Phase indicator */}
      <div className="flex justify-center gap-1 mt-auto">
        {['input', 'hidden', 'output'].map((phase) => (
          <div
            key={phase}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              thinkingPhase === phase
                ? 'bg-yellow-400 scale-125'
                : thinkingPhase === 'done' ||
                  (thinkingPhase === 'hidden' && phase === 'input') ||
                  (thinkingPhase === 'output' && phase !== 'output')
                  ? 'bg-green-500'
                  : 'bg-gray-600'
            }`}
          />
        ))}
      </div>

      {/* TX Hash - only if exists */}
      {txHash && (
        <a
          href={`https://testnet.monadexplorer.com/tx/${txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 text-xs truncate hover:underline mt-1 text-center"
        >
          TX: {txHash.slice(0, 10)}...
        </a>
      )}
    </div>
  );
}

'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface ArenaProps {
  playerHP: number;
  playerSTM: number;
  neuronHP: number;
  neuronSTM: number;
  distance: number;
  round: number;
  lastPlayerAction: number;
  lastNeuronAction: number;
  isPlayerTurn: boolean;
  gameActive: boolean;
  onAction: (action: number) => void;
  canDoAction: (action: number) => { can: boolean; reason: string };
  combatLog: string[];
}

const ACTION_CONFIG = [
  { id: 0, label: 'Quick', cost: 15, key: 'Q', color: 'bg-blue-600 hover:bg-blue-500', emoji: '' },
  { id: 1, label: 'Heavy', cost: 30, key: 'H', color: 'bg-red-600 hover:bg-red-500', emoji: '' },
  { id: 2, label: 'Advance', cost: 10, key: 'W', color: 'bg-green-600 hover:bg-green-500', emoji: '' },
  { id: 3, label: 'Retreat', cost: 15, key: 'S', color: 'bg-yellow-600 hover:bg-yellow-500', emoji: '' },
  { id: 4, label: 'Block', cost: 10, key: 'B', color: 'bg-gray-600 hover:bg-gray-500', emoji: '' },
  { id: 5, label: 'Taunt', cost: 0, key: 'T', color: 'bg-orange-600 hover:bg-orange-500', emoji: '' },
];

function StatBar({
  label,
  value,
  maxValue,
  color,
  icon
}: {
  label: string;
  value: number;
  maxValue: number;
  color: string;
  icon: string;
}) {
  const percentage = (value / maxValue) * 100;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-white/60">{icon} {label}</span>
        <span className="text-white">{value}/{maxValue}</span>
      </div>
      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
        <motion.div
          className={`h-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

function DistanceBar({ distance }: { distance: number }) {
  const getDistanceLabel = () => {
    if (distance <= 3) return { label: 'MELEE', color: 'text-red-400' };
    if (distance <= 5) return { label: 'CLOSE', color: 'text-orange-400' };
    if (distance <= 7) return { label: 'MID', color: 'text-yellow-400' };
    return { label: 'FAR', color: 'text-green-400' };
  };

  const { label, color } = getDistanceLabel();

  return (
    <div className="bg-[#111] rounded-lg p-3 border border-white/10">
      <div className="flex justify-between items-center mb-2">
        <span className="text-white/60 text-sm">Distance</span>
        <span className={`font-bold ${color}`}>{label}</span>
      </div>
      <div className="flex gap-1">
        {Array(10).fill(0).map((_, i) => (
          <div
            key={i}
            className={`flex-1 h-3 rounded transition-all duration-300 ${
              i < distance
                ? i < 3 ? 'bg-red-500' : i < 5 ? 'bg-orange-500' : i < 7 ? 'bg-yellow-500' : 'bg-green-500'
                : 'bg-gray-700'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function Gladiator({
  isPlayer,
  lastAction,
  hp
}: {
  isPlayer: boolean;
  lastAction: number;
  hp: number;
}) {
  const isHurt = hp < 50;
  const isDying = hp < 25;

  const getEmoji = () => {
    if (isDying) return isPlayer ? '(x_x)' : '[X_X]';
    if (isHurt) return isPlayer ? '(>_<)' : '[>_<]';
    return isPlayer ? '(o_o)' : '[O_O]';
  };

  return (
    <motion.div
      className={`relative flex flex-col items-center`}
      animate={{
        x: lastAction === 2 ? (isPlayer ? 20 : -20) : lastAction === 3 ? (isPlayer ? -20 : 20) : 0,
        scale: lastAction === 0 || lastAction === 1 ? 1.1 : 1
      }}
      transition={{ duration: 0.3 }}
    >
      {/* Gladiator body */}
      <div className={`text-4xl font-mono ${isDying ? 'animate-pulse' : ''} ${isPlayer ? 'text-white' : 'text-purple-400'}`}>
        {getEmoji()}
      </div>
      <div className={`text-2xl mt-1 ${isPlayer ? 'text-white/80' : 'text-purple-400/80'}`}>
        {isPlayer ? '/|\\' : '\\|/'}
      </div>
      <div className={`text-2xl ${isPlayer ? 'text-white/80' : 'text-purple-400/80'}`}>
        / \
      </div>

      {/* Label */}
      <div className={`mt-2 text-sm font-bold ${isPlayer ? 'text-white' : 'text-purple-400'}`}>
        {isPlayer ? 'YOU' : 'NEURON'}
      </div>

      {/* Action indicator */}
      <AnimatePresence>
        {lastAction !== 255 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute -top-8 text-xl"
          >
            {lastAction === 0 && 'ZAP!'}
            {lastAction === 1 && 'POW!'}
            {lastAction === 2 && '>>'}
            {lastAction === 3 && '<<'}
            {lastAction === 4 && '[=]'}
            {lastAction === 5 && '!!!'}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Arena({
  playerHP,
  playerSTM,
  neuronHP,
  neuronSTM,
  distance,
  round,
  lastPlayerAction,
  lastNeuronAction,
  isPlayerTurn,
  gameActive,
  onAction,
  canDoAction,
  combatLog
}: ArenaProps) {
  return (
    <div className="h-full flex flex-col p-4">
      {/* Distance bar */}
      <DistanceBar distance={distance} />

      {/* Arena visualization */}
      <div className="flex-1 flex items-center justify-center py-6">
        <div className="flex items-center gap-8">
          <Gladiator
            isPlayer={true}
            lastAction={lastPlayerAction}
            hp={playerHP}
          />

          <div className="text-4xl text-white/30">
            VS
          </div>

          <Gladiator
            isPlayer={false}
            lastAction={lastNeuronAction}
            hp={neuronHP}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Player stats */}
        <div className="bg-[#111] rounded-lg p-3 border border-white/10">
          <div className="text-white text-sm font-bold mb-2">YOU</div>
          <div className="space-y-2">
            <StatBar label="Health" value={playerHP} maxValue={100} color="bg-red-500" icon="HP" />
            <StatBar label="Stamina" value={playerSTM} maxValue={100} color="bg-yellow-500" icon="ST" />
          </div>
        </div>

        {/* Neuron stats */}
        <div className="bg-[#111] rounded-lg p-3 border border-purple-500/30">
          <div className="text-purple-400 text-sm font-bold mb-2">NEURON</div>
          <div className="space-y-2">
            <StatBar label="Health" value={neuronHP} maxValue={100} color="bg-red-500" icon="HP" />
            <StatBar label="Stamina" value={neuronSTM} maxValue={100} color="bg-yellow-500" icon="ST" />
          </div>
        </div>
      </div>

      {/* Combat log */}
      <div className="bg-black/40 rounded-lg p-2 mb-4 h-16 overflow-y-auto border border-white/10">
        {combatLog.slice(-3).map((log, i) => (
          <div key={i} className="text-xs text-white/60">
            {log}
          </div>
        ))}
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-3 gap-2">
        {ACTION_CONFIG.map((action) => {
          const { can, reason } = canDoAction(action.id);
          const disabled = !gameActive || !isPlayerTurn || !can;

          return (
            <motion.button
              key={action.id}
              onClick={() => onAction(action.id)}
              disabled={disabled}
              className={`
                relative p-3 rounded-lg font-bold text-sm
                ${action.color}
                ${disabled ? 'opacity-40 cursor-not-allowed' : ''}
                transition-all duration-200
                border border-white/10
              `}
              whileHover={!disabled ? { scale: 1.05 } : {}}
              whileTap={!disabled ? { scale: 0.95 } : {}}
              title={!can ? reason : `Cost: ${action.cost} STM`}
            >
              <div className="text-white text-shadow">{action.label}</div>
              <div className="text-white/60 text-xs">
                {action.cost > 0 ? `${action.cost} STM` : 'FREE'}
              </div>
              <div className="absolute top-1 right-1 text-white/40 text-xs">
                [{action.key}]
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Round and turn indicator */}
      <div className="flex justify-between items-center mt-4 text-sm">
        <span className="text-white/50">Round {round}</span>
        <span className={`font-bold ${isPlayerTurn ? 'text-green-400' : 'text-yellow-400'}`}>
          {isPlayerTurn ? 'Your Turn!' : 'NEURON Thinking...'}
        </span>
      </div>
    </div>
  );
}

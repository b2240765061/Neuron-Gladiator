'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface BattleResultProps {
  isOpen: boolean;
  playerWon: boolean;
  rounds: number;
  onPlayAgain: () => void;
  onClose: () => void;
}

export default function BattleResult({
  isOpen,
  playerWon,
  rounds,
  onPlayAgain,
}: BattleResultProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className={`
              p-8 rounded-2xl text-center max-w-md w-full mx-4
              ${playerWon
                ? 'bg-[#1a1a1a] border-2 border-yellow-500/50'
                : 'bg-[#1a1a1a] border-2 border-red-500/50'
              }
            `}
          >
            {/* Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="text-8xl mb-4"
            >
              {playerWon ? '(^o^)/' : '(T_T)'}
            </motion.div>

            {/* Title */}
            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className={`text-4xl font-bold mb-2 ${playerWon ? 'text-yellow-400' : 'text-red-400'}`}
            >
              {playerWon ? 'VICTORY!' : 'DEFEAT'}
            </motion.h2>

            {/* Subtitle */}
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-white/70 mb-6"
            >
              {playerWon
                ? `You defeated NEURON in ${rounds} rounds!`
                : `NEURON learned from your patterns...`
              }
            </motion.p>

            {/* Stats */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="bg-black/30 rounded-lg p-4 mb-6"
            >
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-white/50">Rounds</div>
                  <div className="text-white text-xl font-bold">{rounds}</div>
                </div>
                <div>
                  <div className="text-white/50">Result</div>
                  <div className={`text-xl font-bold ${playerWon ? 'text-green-400' : 'text-red-400'}`}>
                    {playerWon ? 'WIN' : 'LOSS'}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Message */}
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-white/50 text-sm mb-6"
            >
              {playerWon
                ? 'NEURON has learned from this battle. Next time will be harder!'
                : 'NEURON grows stronger with each victory. Try a different strategy!'
              }
            </motion.p>

            {/* Button */}
            <motion.button
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
              onClick={onPlayAgain}
              className={`
                w-full py-4 rounded-lg font-bold text-lg
                transition-all duration-200 hover:scale-105
                ${playerWon
                  ? 'bg-green-600 hover:bg-green-500'
                  : 'bg-red-600 hover:bg-red-500'
                }
              `}
            >
              {playerWon ? 'Fight Again!' : 'Try Again'}
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

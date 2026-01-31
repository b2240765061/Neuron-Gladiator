// Game constants
export const MAX_HP = 100;
export const MAX_STAMINA = 100;
export const MAX_DISTANCE = 10;
export const MIN_DISTANCE = 1;
export const STARTING_DISTANCE = 7;

// Action IDs
export const ACTION_QUICK = 0;
export const ACTION_HEAVY = 1;
export const ACTION_ADVANCE = 2;
export const ACTION_RETREAT = 3;
export const ACTION_BLOCK = 4;
export const ACTION_TAUNT = 5;

// Stamina costs
export const STAMINA_COSTS: Record<number, number> = {
  [ACTION_QUICK]: 15,
  [ACTION_HEAVY]: 30,
  [ACTION_ADVANCE]: 10,
  [ACTION_RETREAT]: 15,
  [ACTION_BLOCK]: 10,
  [ACTION_TAUNT]: 0,
};

// Get distance label
export function getDistanceLabel(distance: number): { label: string; color: string } {
  if (distance <= 3) return { label: 'MELEE', color: 'text-red-400' };
  if (distance <= 5) return { label: 'CLOSE', color: 'text-orange-400' };
  if (distance <= 7) return { label: 'MID', color: 'text-yellow-400' };
  return { label: 'FAR', color: 'text-green-400' };
}

// Check if action is valid
export function canPerformAction(
  action: number,
  stamina: number,
  distance: number
): { valid: boolean; reason: string } {
  const cost = STAMINA_COSTS[action];

  // Taunt is always free
  if (action === ACTION_TAUNT) {
    return { valid: true, reason: '' };
  }

  // Check stamina
  if (stamina < cost) {
    return { valid: false, reason: 'Not enough stamina' };
  }

  // Check range for attacks
  if (action === ACTION_QUICK && distance > 7) {
    return { valid: false, reason: 'Too far for Quick Attack' };
  }
  if (action === ACTION_HEAVY && distance > 5) {
    return { valid: false, reason: 'Too far for Heavy Attack' };
  }

  // Check if retreat makes sense
  if (action === ACTION_RETREAT && distance >= MAX_DISTANCE) {
    return { valid: false, reason: 'Already at max distance' };
  }

  return { valid: true, reason: '' };
}

// Calculate damage multiplier based on distance
export function getDistanceMultiplier(distance: number): number {
  if (distance <= 3) return 1.5; // +50% at melee
  if (distance <= 6) return 1.25; // +25% at close
  return 1.0; // Normal at mid/far
}

// Format action name with emoji
export function formatAction(action: number): string {
  const actions = [
    '⚡ Quick Attack',
    '💪 Heavy Attack',
    '🚶 Advance',
    '🏃 Retreat',
    '🛡️ Block',
    '😤 Taunt'
  ];
  return actions[action] || 'Unknown';
}

// Generate reasoning text based on game state
export function generateReasoning(
  action: number,
  distance: number,
  neuronHP: number,
  playerHP: number,
  neuronSTM: number,
  playerSTM: number
): string {
  const reasons: Record<number, string[]> = {
    [ACTION_QUICK]: [
      `Player stamina at ${playerSTM}%, expecting aggressive play`,
      `In range for quick strike, minimizing risk`,
      `Need chip damage while conserving stamina`,
    ],
    [ACTION_HEAVY]: [
      `Player likely to block, heavy breaks through`,
      `Player stamina low (${playerSTM}%), time to punish`,
      `Close range detected, maximum damage opportunity`,
    ],
    [ACTION_ADVANCE]: [
      `Distance ${distance}, too far for attacks`,
      `Need to pressure, closing the gap`,
      `Player retreating pattern detected, must follow`,
    ],
    [ACTION_RETREAT]: [
      `HP at ${neuronHP}%, creating space to recover`,
      `Stamina critical (${neuronSTM}%), tactical retreat`,
      `Baiting player to overextend`,
    ],
    [ACTION_BLOCK]: [
      `Expecting quick attack based on player pattern`,
      `Stamina recovery needed, defensive stance`,
      `Player aggression high, anticipating attack`,
    ],
    [ACTION_TAUNT]: [
      `Stamina critical (${neuronSTM}%), must recover`,
      `Player is passive, safe to taunt`,
      `Psychological warfare, building resources`,
    ],
  };

  const actionReasons = reasons[action] || ['Analyzing battle state...'];
  return actionReasons[Math.floor(Math.random() * actionReasons.length)];
}

// Input labels for neural network visualization
export const INPUT_LABELS = [
  'Distance',
  'My HP',
  'Enemy HP',
  'My STM',
  'Enemy STM',
  'Last=Atk?',
  'Last=Def?',
  'In Range?',
  'HP Adv?',
  'STM Adv?',
  'Aggro',
  'Round',
];

// Output labels
export const OUTPUT_LABELS = [
  '⚡ Quick',
  '💪 Heavy',
  '🚶 Advance',
  '🏃 Retreat',
  '🛡️ Block',
  '😤 Taunt',
];

'use client';

import { useState, useCallback } from 'react';
import { formatAction, generateReasoning } from '@/lib/gameLogic';

export interface CombatEvent {
  id: number;
  type: 'player' | 'neuron' | 'system';
  action?: number;
  message: string;
  timestamp: number;
}

export function useCombat() {
  const [events, setEvents] = useState<CombatEvent[]>([]);
  const [eventId, setEventId] = useState(0);

  const addEvent = useCallback((
    type: 'player' | 'neuron' | 'system',
    message: string,
    action?: number
  ) => {
    setEventId(prev => prev + 1);
    const newEvent: CombatEvent = {
      id: eventId + 1,
      type,
      action,
      message,
      timestamp: Date.now(),
    };
    setEvents(prev => [...prev.slice(-19), newEvent]); // Keep last 20 events
  }, [eventId]);

  const addPlayerAction = useCallback((action: number) => {
    addEvent('player', formatAction(action), action);
  }, [addEvent]);

  const addNeuronAction = useCallback((
    action: number,
    confidence: number,
    gameState: {
      distance: number;
      neuronHP: number;
      playerHP: number;
      neuronSTM: number;
      playerSTM: number;
    }
  ) => {
    const reasoning = generateReasoning(
      action,
      gameState.distance,
      gameState.neuronHP,
      gameState.playerHP,
      gameState.neuronSTM,
      gameState.playerSTM
    );
    addEvent('neuron', `${formatAction(action)} - "${reasoning}"`, action);
  }, [addEvent]);

  const addSystemMessage = useCallback((message: string) => {
    addEvent('system', message);
  }, [addEvent]);

  const clearEvents = useCallback(() => {
    setEvents([]);
    setEventId(0);
  }, []);

  return {
    events,
    addPlayerAction,
    addNeuronAction,
    addSystemMessage,
    clearEvents,
  };
}

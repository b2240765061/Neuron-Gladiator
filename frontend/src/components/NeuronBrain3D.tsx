'use client';

import { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Line } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

// ============ TYPES ============
interface NeuronBrain3DProps {
  inputActivations: number[];
  hiddenActivations: number[];
  outputActivations: number[];
  decision: number;
  confidence: number;
  thinkingPhase: 'idle' | 'input' | 'hidden' | 'output' | 'done';
  isThinking: boolean;
}

interface NeuronData {
  id: string;
  position: [number, number, number];
  label?: string;
  layer: 'input' | 'hidden' | 'output';
}

// ============ NEURON POSITIONS ============

const INPUT_LABELS = [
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

const inputNeurons: NeuronData[] = INPUT_LABELS.map((label, i) => ({
  id: `i${i}`,
  position: [-5, 3.5 - i * 0.65, 0] as [number, number, number],
  label,
  layer: 'input' as const,
}));

// Hidden neurons - clustered in middle
const hiddenNeurons: NeuronData[] = Array(16).fill(0).map((_, i) => {
  const row = Math.floor(i / 4);
  const col = i % 4;
  const seed = i * 1234;
  return {
    id: `h${i}`,
    position: [
      -1 + col * 0.8 + (Math.sin(seed) * 0.3),
      2 - row * 1.5 + (Math.cos(seed) * 0.3),
      (Math.sin(seed * 2) * 1.5),
    ] as [number, number, number],
    layer: 'hidden' as const,
  };
});

const OUTPUT_LABELS = [
  'Quick',
  'Heavy',
  'Advance',
  'Retreat',
  'Block',
  'Taunt',
];

const outputNeurons: NeuronData[] = OUTPUT_LABELS.map((label, i) => ({
  id: `o${i}`,
  position: [5, 2 - i * 0.9, 0] as [number, number, number],
  label,
  layer: 'output' as const,
}));

// ============ SINGLE NEURON COMPONENT ============
function Neuron({
  position,
  activation,
  isWinner,
  label,
  layer,
  thinkingPhase,
}: {
  position: [number, number, number];
  activation: number;
  isWinner: boolean;
  label?: string;
  layer: 'input' | 'hidden' | 'output';
  thinkingPhase: string;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Normalize activation (contract returns 1e18 scale)
  const normalizedActivation = Math.min(Math.abs(activation) / 1e18, 1);
  const isActive = activation > 0.1e18;

  // Layer color - always visible with base color
  const getColor = () => {
    if (isWinner) return '#FFD700';

    const intensity = normalizedActivation;
    if (layer === 'input') {
      // Cyan/blue base
      return new THREE.Color().setHSL(0.55, 0.8, isActive ? 0.3 + intensity * 0.4 : 0.25).getStyle();
    }
    if (layer === 'hidden') {
      // Purple base - always visible
      return new THREE.Color().setHSL(0.75, 0.7, isActive ? 0.35 + intensity * 0.35 : 0.3).getStyle();
    }
    if (layer === 'output') {
      // Green/yellow base
      return new THREE.Color().setHSL(0.35, 0.8, isActive ? 0.3 + intensity * 0.4 : 0.25).getStyle();
    }
    return '#444466';
  };

  // Animation
  useFrame((state) => {
    if (!meshRef.current) return;

    // Hidden layer neurons are slightly larger for visibility
    const baseScale = layer === 'hidden' ? 0.22 : 0.18;

    if (isWinner) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 8) * 0.3;
      meshRef.current.scale.setScalar(baseScale * 1.8 * pulse);
    } else if (isActive) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.15 * normalizedActivation;
      meshRef.current.scale.setScalar(baseScale * (1 + normalizedActivation * 0.5) * pulse);
    } else {
      // Inactive neurons still have a visible base size
      meshRef.current.scale.setScalar(baseScale * 0.9);
    }
  });

  const color = getColor();

  return (
    <group position={position}>
      {/* Glow sphere */}
      {isActive && (
        <mesh>
          <sphereGeometry args={[0.35, 16, 16]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={normalizedActivation * 0.3}
          />
        </mesh>
      )}

      {/* Main neuron */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={isActive || isWinner ? color : color}
          emissiveIntensity={isWinner ? 2 : isActive ? normalizedActivation * 1.5 : 0.3}
          metalness={0.3}
          roughness={0.7}
          transparent
          opacity={isActive || isWinner ? 1 : 0.7}
        />
      </mesh>

      {/* Label */}
      {label && (
        <Html position={[0, -0.4, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            className={`
              text-[10px] font-mono px-1.5 py-0.5 rounded whitespace-nowrap
              transition-all duration-300
              ${isWinner
                ? 'bg-yellow-500 text-black font-bold scale-110'
                : isActive
                  ? 'bg-white/30 text-white'
                  : 'bg-transparent text-gray-500'
              }
            `}
          >
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

// ============ SYNAPSE (CONNECTION) COMPONENT ============
function Synapse({
  start,
  end,
  weight,
  isActive,
  animationProgress,
}: {
  start: [number, number, number];
  end: [number, number, number];
  weight: number;
  isActive: boolean;
  animationProgress: number;
}) {
  const normalizedWeight = Math.min(Math.abs(weight) / 1e18, 1);
  const lineWidth = isActive ? 1 + normalizedWeight * 2 : 0.5;

  const color = isActive
    ? weight > 0 ? '#00ff88' : '#ff4466'
    : '#3a3a5a';

  // Always visible, brighter when active
  const opacity = isActive ? 0.7 + normalizedWeight * 0.3 : 0.25;

  // Electricity ball position
  const ballPosition: [number, number, number] = [
    start[0] + (end[0] - start[0]) * animationProgress,
    start[1] + (end[1] - start[1]) * animationProgress,
    start[2] + (end[2] - start[2]) * animationProgress,
  ];

  return (
    <>
      <Line
        points={[start, end]}
        color={color}
        lineWidth={lineWidth}
        transparent
        opacity={opacity}
      />

      {/* Electricity ball */}
      {isActive && animationProgress > 0 && animationProgress < 1 && (
        <mesh position={ballPosition}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </>
  );
}

// ============ MAIN BRAIN SCENE ============
function BrainScene({
  inputActivations,
  hiddenActivations,
  outputActivations,
  decision,
  thinkingPhase,
}: Omit<NeuronBrain3DProps, 'confidence' | 'isThinking'>) {
  const [inputProgress, setInputProgress] = useState(0);
  const [hiddenProgress, setHiddenProgress] = useState(0);

  // Animation phases
  useEffect(() => {
    if (thinkingPhase === 'input') {
      setInputProgress(0);
      setHiddenProgress(0);
      const interval = setInterval(() => {
        setInputProgress(p => Math.min(p + 0.05, 1));
      }, 20);
      return () => clearInterval(interval);
    }
    if (thinkingPhase === 'hidden') {
      setInputProgress(1);
      setHiddenProgress(0);
      const interval = setInterval(() => {
        setHiddenProgress(p => Math.min(p + 0.05, 1));
      }, 20);
      return () => clearInterval(interval);
    }
    if (thinkingPhase === 'output' || thinkingPhase === 'done') {
      setInputProgress(1);
      setHiddenProgress(1);
    }
  }, [thinkingPhase]);

  return (
    <>
      {/* Background */}
      <color attach="background" args={['#0a0a12']} />

      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#ffffff" />
      <pointLight position={[-10, -10, 5]} intensity={0.5} color="#4444ff" />

      {/* Layer labels */}
      <Html position={[-5, 4.5, 0]} center>
        <div className="text-white/60 text-sm font-bold tracking-wider">INPUT</div>
      </Html>
      <Html position={[0, 4.5, 0]} center>
        <div className="text-white/60 text-sm font-bold tracking-wider">HIDDEN</div>
      </Html>
      <Html position={[5, 4.5, 0]} center>
        <div className="text-white/60 text-sm font-bold tracking-wider">OUTPUT</div>
      </Html>

      {/* Input -> Hidden synapses - always visible */}
      {inputNeurons.map((input, i) =>
        hiddenNeurons.slice(0, 8).map((hidden, j) => {
          const isActive = inputActivations[i] > 0.1e18 && hiddenActivations[j] > 0.1e18 && thinkingPhase !== 'idle';
          return (
            <Synapse
              key={`ih-${i}-${j}`}
              start={input.position}
              end={hidden.position}
              weight={1e17}
              isActive={isActive}
              animationProgress={thinkingPhase === 'input' ? inputProgress : isActive ? 1 : 0}
            />
          );
        })
      )}

      {/* Hidden -> Output synapses - always visible */}
      {hiddenNeurons.map((hidden, i) =>
        outputNeurons.map((output, j) => {
          const isActive = hiddenActivations[i] > 0.1e18 &&
            (outputActivations[j] > 0.1e18 || decision === j) && thinkingPhase !== 'idle';
          return (
            <Synapse
              key={`ho-${i}-${j}`}
              start={hidden.position}
              end={output.position}
              weight={1e17}
              isActive={isActive}
              animationProgress={thinkingPhase === 'hidden' ? hiddenProgress : isActive ? 1 : 0}
            />
          );
        })
      )}

      {/* Input neurons */}
      {inputNeurons.map((neuron, i) => (
        <Neuron
          key={neuron.id}
          position={neuron.position}
          activation={inputActivations[i] || 0}
          isWinner={false}
          label={neuron.label}
          layer="input"
          thinkingPhase={thinkingPhase}
        />
      ))}

      {/* Hidden neurons */}
      {hiddenNeurons.map((neuron, i) => (
        <Neuron
          key={neuron.id}
          position={neuron.position}
          activation={hiddenActivations[i] || 0}
          isWinner={false}
          label={undefined}
          layer="hidden"
          thinkingPhase={thinkingPhase}
        />
      ))}

      {/* Output neurons */}
      {outputNeurons.map((neuron, i) => (
        <Neuron
          key={neuron.id}
          position={neuron.position}
          activation={outputActivations[i] || 0}
          isWinner={decision === i && thinkingPhase !== 'idle'}
          label={neuron.label}
          layer="output"
          thinkingPhase={thinkingPhase}
        />
      ))}

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          luminanceThreshold={0.3}
          luminanceSmoothing={0.9}
          intensity={1.2}
        />
      </EffectComposer>

      {/* Camera controls - user can rotate manually */}
      <OrbitControls
        enableZoom={true}
        enablePan={false}
        minDistance={8}
        maxDistance={20}
        autoRotate={false}
        maxPolarAngle={Math.PI / 1.5}
        minPolarAngle={Math.PI / 3}
      />
    </>
  );
}

// ============ EXPORTED COMPONENT ============
export default function NeuronBrain3D(props: NeuronBrain3DProps) {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 14], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
      >
        <BrainScene {...props} />
      </Canvas>
    </div>
  );
}

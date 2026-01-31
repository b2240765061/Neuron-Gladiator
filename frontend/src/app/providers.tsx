'use client';

import { WagmiProvider, createConfig, http, fallback } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { defineChain } from 'viem';
import { injected } from 'wagmi/connectors';

// Local Anvil chain for testing
const localAnvil = defineChain({
  id: 31337,
  name: 'Local Anvil',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['http://127.0.0.1:8545'],
    },
  },
  testnet: true,
});

// Define Monad Testnet with multiple RPC endpoints
const monadTestnet = defineChain({
  id: 10143,
  name: 'Monad Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'Monad',
    symbol: 'MON',
  },
  rpcUrls: {
    default: {
      http: ['https://testnet-rpc.monad.xyz'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Monad Explorer',
      url: 'https://testnet.monadexplorer.com',
    },
  },
  testnet: true,
});

// Use local chain if CHAIN_ID is 31337
const isLocal = process.env.NEXT_PUBLIC_CHAIN_ID === '31337';
const activeChain = isLocal ? localAnvil : monadTestnet;

// Create wagmi config with fallback transports and retry settings
const wagmiConfig = createConfig({
  chains: [activeChain],
  connectors: [injected()],
  transports: {
    [activeChain.id]: isLocal
      ? http('http://127.0.0.1:8545')
      : fallback([
          http('https://testnet-rpc.monad.xyz', {
            timeout: 30000,
            retryCount: 5,
            retryDelay: 1000,
          }),
          http('https://monad-testnet.drpc.org', {
            timeout: 30000,
            retryCount: 5,
            retryDelay: 1000,
          }),
          http('https://testnet-rpc2.monad.xyz', {
            timeout: 30000,
            retryCount: 5,
            retryDelay: 1000,
          }),
        ]),
  },
});

// Create query client with retry settings
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5000,
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <WagmiProvider config={wagmiConfig}>
        {children}
      </WagmiProvider>
    </QueryClientProvider>
  );
}

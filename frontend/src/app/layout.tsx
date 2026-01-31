import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'NEURON GLADIATOR - On-Chain Neural Network Combat',
  description: 'Battle against an AI that learns from every fight. On-chain neural network gladiator combat on Monad.',
  keywords: ['gladiator', 'neural network', 'blockchain', 'monad', 'AI', 'game'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

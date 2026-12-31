import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import '@fontsource-variable/inter';
import '@fontsource-variable/sora';
import './index.css';
import App from './App';
import { wagmiConfig } from './config/wagmi';
import { PassphraseProvider } from './context/PassphraseContext';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 4_000,
      refetchOnWindowFocus: true,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <PassphraseProvider>
          <App />
        </PassphraseProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>,
);

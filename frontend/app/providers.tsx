'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from 'antd';
import { useState } from 'react';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return <QueryClientProvider client={queryClient}><ConfigProvider theme={{ token: { colorPrimary: '#3459c7', colorText: '#1c2d4b', colorTextSecondary: '#65748a', borderRadius: 10, fontFamily: 'Arial, Helvetica, sans-serif' } }}>{children}</ConfigProvider></QueryClientProvider>;
}

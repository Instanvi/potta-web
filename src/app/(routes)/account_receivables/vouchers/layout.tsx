import type { ReactNode } from 'react';
import RootLayout from '../../layout';

export default function VouchersLayout({ children }: { children: ReactNode }) {
  return <RootLayout>{children}</RootLayout>;
}

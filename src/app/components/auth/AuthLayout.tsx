import { ReactNode } from 'react';
import LogoTdsLab from '@/app/components/LogoTdsLab';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f8f9fd] flex flex-col items-center justify-center p-4">
      <div className="mb-8 w-[200px] h-[39px]">
        <LogoTdsLab />
      </div>
      {children}
    </div>
  );
}

import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import App from './App.tsx';
import { clerkPublishableKey } from './lib/clientEnv';
import { SignInPage } from './pages/SignInPage.tsx';
import { SignUpPage } from './pages/SignUpPage.tsx';

export function Root() {
  if (!clerkPublishableKey) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-[var(--bg)] text-[var(--text-primary)]">
        <p className="text-sm text-[var(--text-muted)] max-w-md text-center">
          Add <code className="text-[var(--text-primary)]">VITE_CLERK_PUBLISHABLE_KEY</code> to your{' '}
          <code className="text-[var(--text-primary)]">.env</code> file, then restart the dev server.
        </p>
      </div>
    );
  }

  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <BrowserRouter>
        <Routes>
          <Route path="/sign-in/*" element={<SignInPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />
          <Route path="/*" element={<App />} />
        </Routes>
      </BrowserRouter>
    </ClerkProvider>
  );
}

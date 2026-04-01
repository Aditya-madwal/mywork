import { SignIn } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';

export function SignInPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="mb-6 text-center">
        <Link
          to="/"
          className="text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          ← Home
        </Link>
        <h1 className="mt-4 text-xl font-bold tracking-tight">Sign in</h1>
        <p className="mt-1 text-[12px] text-[var(--text-muted)]">Access your Nexus workspace</p>
      </div>
      <div className="w-full max-w-md">
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/"
          forceRedirectUrl="/"
        />
      </div>
    </div>
  );
}

import { SignUp } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';

export function SignUpPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="mb-6 text-center">
        <Link
          to="/"
          className="text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          ← Home
        </Link>
        <h1 className="mt-4 text-xl font-bold tracking-tight">Create account</h1>
        <p className="mt-1 text-[12px] text-[var(--text-muted)]">Start tracking DSA, system design, and skills</p>
      </div>
      <div className="w-full max-w-md">
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/"
          forceRedirectUrl="/"
        />
      </div>
    </div>
  );
}

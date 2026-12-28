"use client";
import Desk from "./desk";
import { Button } from "./ui/button";
import { ClerkProvider, SignInButton, UserButton, useAuth } from "@clerk/nextjs";
function SignedDesk() {
  const { isLoaded, userId } = useAuth();
  if (!isLoaded) return <main aria-busy>Opening your desk…</main>;
  return (
    <Desk
      key={userId || "guest"}
      user={userId || "guest"}
      account={
        userId ? (
          <UserButton />
        ) : (
          <SignInButton mode="modal">
            <Button>Sign in</Button>
          </SignInButton>
        )
      }
    />
  );
}
export default function Account() {
  return (
    <ClerkProvider afterSignOutUrl="/">
      <SignedDesk />
    </ClerkProvider>
  );
}

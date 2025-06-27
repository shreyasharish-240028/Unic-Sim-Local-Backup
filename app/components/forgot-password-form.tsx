'use client';

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ForgotPasswordFormProps = {
  email: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  message: string;
  success: boolean;
  className?: string;
};

export function ForgotPasswordForm({
  email,
  onChange,
  onSubmit,
  message,
  success,
  className,
}: ForgotPasswordFormProps) {
  return (
    <form onSubmit={onSubmit} className={cn("flex flex-col gap-6", className)}>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-bold">Reset your password</h1>
        <p className="text-muted-foreground text-sm text-balance">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </p>
      </div>
      <div className="grid gap-6">
        <div className="grid gap-3">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            required
            name="email"
            value={email}
            onChange={onChange}
            disabled={success}
            placeholder="Enter your email address"
          />
        </div>
        <Button 
          type="submit" 
          className="w-full cursor-pointer"
          disabled={success}
        >
          Send reset link
        </Button>
      </div>
      {message && (
        <p className={cn(
          "text-sm text-center",
          success ? "text-green-600" : "text-red-500"
        )}>
          {message}
        </p>
      )}
      {success && (
        <p className="text-sm text-center text-green-600">
          Please check your email for the password reset link.
        </p>
      )}
    </form>
  );
} 
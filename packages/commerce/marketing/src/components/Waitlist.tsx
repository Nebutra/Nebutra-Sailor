"use client";

import { Button, Input } from "@nebutra/ui/primitives";
import Image from "next/image";
import type React from "react";
import { useState } from "react";

export interface WaitlistProps {
  title?: string;
  description?: string;
  buttonText?: string;
  placeholder?: string;
  socialProofCount?: number;
  loadingText?: string;
  successText?: string;
  successMessage?: string;
  socialProofPrefix?: string;
  socialProofSuffix?: string;
}

export function Waitlist({
  title = "Join the waitlist",
  description = "Leave an email and we will send the launch note when it is ready.",
  buttonText = "Join the list",
  placeholder = "name@example.com",
  socialProofCount = 1205,
  loadingText = "Joining...",
  successText = "Joined",
  successMessage = "You're on the list. We'll be in touch soon.",
  socialProofPrefix = "Join",
  socialProofSuffix = "others on the list",
}: WaitlistProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");
    // Fake simulation of API request
    setTimeout(() => {
      setStatus("success");
    }, 1000);
  };

  return (
    <div className="mx-auto max-w-lg text-center font-sans">
      <h2 className="text-3xl tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        {title}
      </h2>
      <p className="mt-4 text-lg text-slate-500 dark:text-slate-400">{description}</p>

      <form onSubmit={handleSubmit} className="mt-8 sm:flex sm:max-w-md sm:mx-auto">
        <label htmlFor="email-address" className="sr-only">
          Email address
        </label>
        <Input
          type="email"
          name="email-address"
          id="email-address"
          autoComplete="email"
          required
          placeholder={placeholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={status !== "idle"}
        />
        <div className="mt-3 sm:mt-0 sm:ml-3 sm:shrink-0">
          <Button
            type="submit"
            size="lg"
            disabled={status !== "idle"}
            className="w-full min-w-32 sm:w-auto"
          >
            {status === "loading" ? loadingText : status === "success" ? successText : buttonText}
          </Button>
        </div>
      </form>

      {status === "success" && (
        <p className="mt-3 text-sm text-green-600 dark:text-green-400">{successMessage}</p>
      )}

      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <div className="flex -space-x-2">
          {/* Fake avatars for FOMO */}
          {[...Array(4)].map((_, i) => (
            <Image
              key={i}
              className="inline-block h-8 w-8 rounded-full ring-2 ring-white dark:ring-slate-900"
              src={`https://api.dicebear.com/7.x/notionists/svg?seed=${i}&backgroundColor=e2e8f0`}
              alt="Avatar"
              width={32}
              height={32}
            />
          ))}
        </div>
        <p>
          {socialProofPrefix}{" "}
          <strong className="tabular-nums text-slate-900 dark:text-white">
            {socialProofCount.toLocaleString()}+
          </strong>{" "}
          {socialProofSuffix}
        </p>
      </div>
    </div>
  );
}

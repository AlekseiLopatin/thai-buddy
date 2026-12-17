const destinations = new Set(["/", "/learn", "/profile", "/reset-password"]);

export function safeAuthDestination(value: string | null): string {
  return value && destinations.has(value) ? value : "/";
}

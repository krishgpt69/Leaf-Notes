/* ═══════════════════════════════════════════════════════════════
   🪵 Leaf Logger — Consistent error reporting
   Ensures failures are surfaced to the console instead of being
   silently swallowed. Centralizing this keeps `catch` blocks honest
   and gives us a single place to wire up richer reporting later.
   ═══════════════════════════════════════════════════════════════ */

/** Log a recoverable error with a human-readable context label. */
export function logError(context: string, error: unknown): void {
    console.error(`[Leaf] ${context}:`, error);
}

/** Log a non-fatal warning with a human-readable context label. */
export function logWarn(context: string, detail?: unknown): void {
    if (detail === undefined) {
        console.warn(`[Leaf] ${context}`);
    } else {
        console.warn(`[Leaf] ${context}:`, detail);
    }
}

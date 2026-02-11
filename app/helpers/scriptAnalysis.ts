export interface ValidationResult {
    traderUser: string | null;
    variables: { name: string; isValid: boolean; reason?: string }[];
    isValid: boolean;
}

/**
 * Ported from QuantTradeScripts.tsx
 * Analyzes a Python script for TraderId and os.getenv variables.
 */
export const analyzeScript = async (text: string): Promise<ValidationResult> => {
    // Extract TraderId
    // Pattern: TraderId("...") or TraderId('...')
    const traderRegex = /TraderId\s*\(\s*["']([^"']+)["']\s*\)/;
    const traderMatch = text.match(traderRegex);
    let traderUser: string | null = null;
    if (traderMatch) {
        const rawId = traderMatch[1];
        if (rawId) {
            // "TESTER-001:JOE_TEST" -> split by ':' -> take last part
            const parts = rawId.split(':');
            if (parts.length > 0) {
                traderUser = parts[parts.length - 1] || null;
            }
        }
    }

    // Extract os.getenv variables
    const envRegex = /os\.getenv\s*\(\s*["']([^"']+)["']/g;
    const vars = new Set<string>();
    let match;
    while ((match = envRegex.exec(text)) !== null) {
        if (match[1]) {
            vars.add(match[1]);
        }
    }

    const variables = Array.from(vars).map((v) => {
        // Check if it follows the 3-part format with __
        if (v.includes('__')) {
            const parts = v.split('__');
            const userId = parts[0];

            if (traderUser && userId !== traderUser) {
                return { name: v, isValid: false, reason: `Mismatch: expected ${traderUser}, got ${userId}` };
            }
            return { name: v, isValid: true };
        }
        // Generic system variables
        return { name: v, isValid: true, reason: 'Generic' };
    });

    const hasUserScopedVars = variables.some((v) => v.name.includes('__'));
    // If we have user scoped vars but NO trader user was found, it's ambiguous/unsafe
    let isValid = variables.every((v) => v.isValid);
    if (hasUserScopedVars && !traderUser) {
        isValid = false;
    }

    return {
        traderUser,
        variables,
        isValid,
    };
};

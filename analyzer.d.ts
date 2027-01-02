import type { Brief } from "../src/types";

export function analyzeRequestWithPrototypeEngine(
  request: string,
  options?: {
    fallbackFrom?: string;
    fallbackCode?: string;
    fallbackReason?: string;
  }
): Brief & { ok: boolean };

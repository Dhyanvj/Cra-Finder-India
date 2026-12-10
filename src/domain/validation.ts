import { z } from "zod";

// Configure Zod before creating object schemas to avoid its dynamic code probe under CSP.
z.config({ jitless: true });

export { z };

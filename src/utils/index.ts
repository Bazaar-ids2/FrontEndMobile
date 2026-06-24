const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Basic Base64 decoder for environments where atob() is not available.
 */
const base64Decode = (input: string): string => {
  const str = input.replace(/=+$/, '');
  let output = '';

  if (str.length % 4 === 1) {
    throw new Error("Invalid base64 string");
  }

  for (
    let bc = 0, bs = 0, buffer, i = 0;
    (buffer = str.charAt(i++));
    ~buffer && ((bs = bc % 4 ? bs * 64 + buffer : buffer), bc++ % 4)
      ? (output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6))))
      : 0
  ) {
    buffer = BASE64_CHARS.indexOf(buffer);
  }

  return output;
};

/**
 * Returns the first letters of the first and last name.
 */
export const getInitials = (name?: string | null) => {
  if (!name) return "??";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const decodeJwt = (token: string): Record<string, any> | null => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = base64Decode(base64);
    return JSON.parse(decoded);
  } catch (error) {
    return null;
  }
};

/**
 * Extracts the user ID from a JWT token.
 * TEMPORARY: This will be replaced by the API Gateway extracting the user ID from the token.
 */
export const getUserIdFromToken = (token: string): string | null => {
  const payload = decodeJwt(token);
  if (!payload) return null;
  
  // Try common ID fields in JWT
  const id = payload.sub ?? payload.id ?? payload.userId ?? payload.user_id ?? payload.uid;
  return id ? String(id) : null;
};

// Re-export animation utilities
export * from './animations';

/**
 * Formatea un número como precio en pesos argentinos: "$1.234".
 * Centraliza el formato (antes estaba repetido e inconsistente: "$1.234" vs "$ 1.234").
 * Tolera valores inválidos (NaN/null/undefined) tratándolos como 0.
 */
export const formatPrice = (value: number | null | undefined): string => {
  const safe = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return `$${safe.toLocaleString("es-AR")}`;
};

/**
 * Converts any error (API, network, or generic) into a user-friendly Spanish message.
 * Prevents raw backend error strings from being displayed to the user.
 *
 * @param err - The caught error (unknown type)
 * @param fallback - Custom fallback message if no better message can be derived
 */
export const getErrorMessage = (err: unknown, fallback = "Ocurrió un error inesperado. Por favor, intentá de nuevo."): string => {
  if (!(err instanceof Error)) return fallback;

  const msg = err.message?.trim();
  if (!msg) return fallback;

  // ── Network / connectivity errors ──────────────────────────────────────────
  if (
    msg.toLowerCase().includes("network") ||
    msg.toLowerCase().includes("failed to fetch") ||
    msg.toLowerCase().includes("net::err") ||
    msg.toLowerCase().includes("econnrefused") ||
    msg.toLowerCase().includes("econnreset") ||
    msg.toLowerCase().includes("socket hang up")
  ) {
    return "Sin conexión a internet. Revisá tu red e intentá de nuevo.";
  }

  // ── Timeout ────────────────────────────────────────────────────────────────
  if (
    msg.toLowerCase().includes("timeout") ||
    msg.toLowerCase().includes("tiempo de espera")
  ) {
    return "La solicitud tardó demasiado. Revisá tu conexión e intentá de nuevo.";
  }

  // ── 5xx server errors — always generic ────────────────────────────────────
  if (
    msg.toLowerCase().includes("error interno") ||
    msg.toLowerCase().includes("internal server") ||
    msg.toLowerCase().includes("500")
  ) {
    return "Hubo un problema en nuestro servidor. Intentá de nuevo en unos momentos.";
  }

  // ── HTTP status codes in messages (4xx) ───────────────────────────────────
  // Map common numeric status mentions that might leak through
  if (msg.includes("404")) return fallback; // show the screen-level fallback, not "404"
  if (msg.includes("403")) return "No tenés permiso para realizar esta acción.";
  if (msg.includes("401")) return "Tu sesión expiró. Por favor, volvé a ingresar.";
  if (msg.includes("409")) return "Hay un conflicto con los datos. Verificá la información e intentá de nuevo.";
  if (msg.includes("422")) return "Los datos ingresados no son válidos. Revisalos e intentá de nuevo.";

  // ── Generic technical patterns that shouldn't show to users ───────────────
  const technicalPatterns = [
    /^axios\s/i,
    /^request\s+failed/i,
    /^error\s+del\s+servidor\s+\(\d+\)/i, // "Error del servidor (XXX)"
    /^http\s+error/i,
    /^fetch\s+error/i,
  ];
  for (const pattern of technicalPatterns) {
    if (pattern.test(msg)) return fallback;
  }

  // ── Allow through messages that are already user-friendly ─────────────────
  // Heuristic: if the message is reasonably short (<= 200 chars) and in Spanish,
  // it was likely set intentionally by our own code or the backend for user display.
  if (msg.length <= 200 && !msg.includes("\n") && !msg.startsWith("{")) {
    return msg;
  }

  return fallback;
};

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
  return payload.sub || payload.id || payload.userId || null;
};

// Re-export animation utilities
export * from './animations';

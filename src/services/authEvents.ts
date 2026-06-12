type AuthEvent = 'logout';
type AuthEventListener = () => void;

class AuthEventEmitter {
  private listeners: Record<AuthEvent, AuthEventListener[]> = {
    logout: [],
  };

  on(event: AuthEvent, listener: AuthEventListener) {
    this.listeners[event].push(listener);
    return () => this.off(event, listener);
  }

  off(event: AuthEvent, listener: AuthEventListener) {
    this.listeners[event] = this.listeners[event].filter((l) => l !== listener);
  }

  emit(event: AuthEvent) {
    this.listeners[event].forEach((listener) => listener());
  }
}

export const authEventEmitter = new AuthEventEmitter();

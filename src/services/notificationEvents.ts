type NotificationEvent = 'received';
type NotificationEventListener = (notification?: unknown) => void;

class NotificationEventEmitter {
  private listeners: Record<NotificationEvent, NotificationEventListener[]> = {
    received: [],
  };

  on(event: NotificationEvent, listener: NotificationEventListener) {
    this.listeners[event].push(listener);
    return () => this.off(event, listener);
  }

  off(event: NotificationEvent, listener: NotificationEventListener) {
    this.listeners[event] = this.listeners[event].filter((l) => l !== listener);
  }

  emit(event: NotificationEvent, notification?: unknown) {
    this.listeners[event].forEach((listener) => listener(notification));
  }
}

export const notificationEventEmitter = new NotificationEventEmitter();

import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "./api";
import { 
  NotificationData, 
  PaginatedNotificationResponse, 
  UpdateNotificationStatusDTO 
} from "@/types";

/**
 * Register a device FCM token with the backend.
 * The X-User-Id header is automatically added by the apiClient interceptor if the user is logged in.
 */
export const registerFCMToken = async (token: string): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.fcmTokens, { token });
};

/**
 * Fetch paginated user notifications.
 */
export const getUserNotifications = async (page = 1, limit = 10): Promise<PaginatedNotificationResponse> => {
  const response = await apiClient.get<PaginatedNotificationResponse>(API_ENDPOINTS.notifications, {
    params: { page, limit },
  });
  return response.data;
};

/**
 * Get a specific notification by ID.
 */
export const getNotificationById = async (id: string): Promise<NotificationData> => {
  const response = await apiClient.get<NotificationData>(API_ENDPOINTS.notificationById(id));
  return response.data;
};

/**
 * Update a notification status (e.g., mark as read).
 */
export const updateNotificationStatus = async (id: string, status: UpdateNotificationStatusDTO["status"]): Promise<void> => {
  await apiClient.patch(API_ENDPOINTS.notificationStatus(id), { status });
};

/**
 * Mark all notifications as read for the current user.
 */
export const markAllNotificationsAsRead = async (): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.notificationsReadAll);
};

/**
 * Get the count of unread (sent) notifications.
 */
export const getUnreadNotificationsCount = async (): Promise<number> => {
  try {
    const response = await apiClient.get<{ amount: number }>(API_ENDPOINTS.notificationsUnreadCount);
    if (__DEV__) {
      console.log("[NotificationsService] Raw unread count response:", response.data);
    }
    return typeof response.data.amount === 'number' ? response.data.amount : Number(response.data.amount) || 0;
  } catch (error) {
    console.error("[NotificationsService] Error fetching unread count:", error);
    return 0;
  }
};

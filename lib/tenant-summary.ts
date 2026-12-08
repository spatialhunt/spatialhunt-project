/** Small numbers the tenant area shows in several places (sidebar, header, stats, account card). */
export type TenantSummary = {
  memberSince: string | null;
  phone: string | null;
  savedProperties: number;
  upcomingInspections: number;
  unreadNotifications: number;
  /** null when the messaging service could not be reached */
  enquiries: number | null;
  unreadMessages: number | null;
};
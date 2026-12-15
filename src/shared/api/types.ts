// Common contract types shared by the portal and the console (STUDENT_GUARDIAN_PORTAL_PLAN.md section 8.2).
// The API's C# DTOs carry the same names; `npm run gen:api` will replace these with generated types (section 9.6).

export type IsoDateTime = string; // "2027-03-14T15:22:08Z"
export type IsoDate = string; // "2009-06-02"
export type Money = number; // whole dollars

/** The envelope on every API response. */
export interface ApiResponse<T> {
  timestamp: IsoDateTime;
  status: number;
  statusText: string;
  message: string;
  data: T | null;
  errorCode?: string | null;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export type Segment = 'CommunityCollege' | 'StateUniversity' | 'UMass';
export type Region = 'Western' | 'Central' | 'Northeast' | 'MetroBoston' | 'Southeast';
export type ActorType = 'Student' | 'Guardian' | 'Staff' | 'Institution' | 'System';

export interface LookupItem {
  code: string;
  label: string;
}

export interface AdminDirectory {
  getActiveAdminIds(): Promise<string[]>;
}

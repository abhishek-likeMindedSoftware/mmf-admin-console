import { type ApiResponse, toThrowableApiError } from '@mmf/shared';
import { apiClient } from './client';
import { fetchFile, saveFile } from './fileDownload';

export interface SkippedItem {
  name: string;
  reason: string;
}

/** What a spreadsheet import did: rows added, rows changed and the rows left out with the reason. */
export interface SpreadsheetImportResult {
  created: number;
  updated: number;
  skipped: SkippedItem[];
}

/** Uploads a spreadsheet (multipart, so it goes through the client directly). Throws an `ApiError`. */
export async function uploadSpreadsheet<T>(url: string, file: File): Promise<T> {
  const form = new FormData();
  form.append('file', file);
  try {
    const response = await apiClient.http.post<ApiResponse<T>>(url, form);
    if (!response.data.data) throw new Error('The import returned no result.');
    return response.data.data;
  } catch (error) {
    throw toThrowableApiError(error);
  }
}

/** Downloads an import template (an empty workbook with the column headings). Throws an `ApiError`. */
export async function downloadImportTemplate(url: string, fallbackName: string): Promise<void> {
  try {
    saveFile(await fetchFile(url, fallbackName));
  } catch (error) {
    throw toThrowableApiError(error);
  }
}

/** The import endpoints of the lists that can be filled from a spreadsheet. */
export const importUrls = {
  students: { upload: '/console/students/import', template: '/console/students/import-template' },
  institutions: { upload: '/console/reference/institutions/import', template: '/console/reference/institutions/import-template' },
} as const;

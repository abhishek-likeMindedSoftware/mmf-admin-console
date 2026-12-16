import { type AxiosResponse, isAxiosError } from 'axios';
import { apiClient } from './client';

// Files from the API (grid exports, DOCX templates, PDF previews) are fetched through the typed client, so the bearer token
// and the refresh-once rule apply, then handed to the browser as object URLs. Files are not cache data.

const FILE_NAME = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i;

/** How long a PDF opened in a new tab keeps its object URL: long enough for the tab to load it. */
const OPEN_URL_LIFETIME_MS = 60_000;

export interface FetchedFile {
  blob: Blob;
  /** The server's file name from Content-Disposition, or the fallback. */
  name: string;
}

/**
 * GETs a file from the API. On failure it throws the client's error with the JSON envelope read back from the blob body, so
 * `toApiError` sees the error code (EXPORT_TOO_LARGE, TEMPLATE_RENDER_FAILED).
 */
export function fetchFile(url: string, fallbackName: string): Promise<FetchedFile> {
  return receiveFile(() => apiClient.http.get<Blob>(url, { responseType: 'blob' }), fallbackName);
}

/** POSTs a JSON body and receives a file (report builder downloads); failures as for `fetchFile`. */
export function postFile(url: string, body: unknown, fallbackName: string): Promise<FetchedFile> {
  return receiveFile(() => apiClient.http.post<Blob>(url, body, { responseType: 'blob' }), fallbackName);
}

async function receiveFile(send: () => Promise<AxiosResponse<Blob>>, fallbackName: string): Promise<FetchedFile> {
  try {
    const response = await send();
    const disposition = String(response.headers['content-disposition'] ?? '');
    return { blob: response.data, name: decodeURIComponent(FILE_NAME.exec(disposition)?.[1] ?? fallbackName) };
  } catch (error) {
    if (isAxiosError(error) && error.response?.data instanceof Blob) {
      error.response.data = await envelopeOf(error.response.data);
    }
    throw error;
  }
}

/** The error envelope in a blob body, or the blob itself when the body is not JSON (the status still tells what failed). */
async function envelopeOf(body: Blob): Promise<unknown> {
  if (!body.type.includes('json')) return body;
  const text = await body.text();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return body;
  }
}

/** Saves a file with its name, as a download. */
export function saveFile({ blob, name }: FetchedFile): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

interface FileLinkResponse {
  data: { url: string | null; fileName: string };
}

/**
 * Opens a stored file through its SAS link: `linkUrl` answers with a short-lived URL after the API's checks. A `view` file
 * (PDF or image) shows in a new tab; others download. With local storage there is no URL, so `fileUrl` is fetched and saved.
 */
export async function openStoredFile(
  linkUrl: string,
  fileUrl: string,
  fallbackName: string,
  { view = false }: { view?: boolean } = {},
): Promise<void> {
  // Opened inside the click, before any await, so the browser does not block it.
  const tab = view ? window.open('', '_blank') : null;
  if (tab) tab.opener = null;
  try {
    const { url } = (await apiClient.http.get<FileLinkResponse>(linkUrl)).data.data;
    if (!url) {
      tab?.close();
      saveFile(await fetchFile(fileUrl, fallbackName));
    } else if (tab) {
      tab.location.href = url;
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.click();
    }
  } catch (error) {
    tab?.close();
    throw error;
  }
}

/**
 * Opens a file the API sends (a PDF preview) in a new tab. The tab is opened at once, inside the click, so the browser does
 * not block it, and shows the file when it arrives (or saves it when the tab was blocked); on failure the tab closes and the
 * error is thrown.
 */
export async function openFileInNewTab(url: string, fallbackName: string): Promise<void> {
  const tab = window.open('', '_blank');
  if (tab) tab.opener = null;
  try {
    const file = await fetchFile(url, fallbackName);
    if (!tab) {
      // The browser blocked the new tab: save the file instead.
      saveFile(file);
      return;
    }
    const objectUrl = URL.createObjectURL(file.blob);
    tab.location.href = objectUrl;
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), OPEN_URL_LIFETIME_MS);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

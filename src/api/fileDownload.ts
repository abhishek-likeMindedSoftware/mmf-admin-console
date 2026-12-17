import { type AxiosResponse, isAxiosError } from 'axios';
import { apiClient } from './client';

// Files from the API (grid exports, DOCX templates, PDF previews) are fetched through the typed client, so the bearer token
// and the refresh-once rule apply, then handed to the browser as object URLs. Files are not cache data.

const FILE_NAME = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i;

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

/** A URL a frame or link can load, and the call that frees it when the viewer closes. */
export interface FileSource {
  url: string;
  release: () => void;
}

/** A fetched file shown from an object URL (a PDF preview in the pop-up frame); `file` is kept so the viewer can save it. */
export interface FetchedFileSource extends FileSource {
  file: FetchedFile;
}

/** GETs a file from the API and makes an object URL for a frame. Call `release` when the viewer closes. Failures as for `fetchFile`. */
export async function fetchFileSource(url: string, fallbackName: string): Promise<FetchedFileSource> {
  const file = await fetchFile(url, fallbackName);
  const objectUrl = URL.createObjectURL(file.blob);
  return { url: objectUrl, release: () => URL.revokeObjectURL(objectUrl), file };
}

const downloadLink = (linkUrl: string) => `${linkUrl}${linkUrl.includes('?') ? '&' : '?'}download=true`;

/**
 * The URL to show a stored file (PDF or image) in a frame: the short-lived SAS link after the API's checks. With local
 * storage there is no link, so the file is fetched with the bearer token and shown from an object URL.
 */
export async function getStoredFileViewUrl(linkUrl: string, fileUrl: string, fallbackName: string): Promise<FileSource> {
  const { url } = (await apiClient.http.get<FileLinkResponse>(linkUrl)).data.data;
  if (url) return { url, release: () => undefined };
  const { blob } = await fetchFile(fileUrl, fallbackName);
  const objectUrl = URL.createObjectURL(blob);
  return { url: objectUrl, release: () => URL.revokeObjectURL(objectUrl) };
}

/** Saves a stored file: the SAS link is asked for as an attachment, so the browser downloads it instead of showing it. */
export async function downloadStoredFile(linkUrl: string, fileUrl: string, fallbackName: string): Promise<void> {
  const { url } = (await apiClient.http.get<FileLinkResponse>(downloadLink(linkUrl))).data.data;
  if (!url) {
    saveFile(await fetchFile(fileUrl, fallbackName));
    return;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = fallbackName;
  document.body.append(link);
  link.click();
  link.remove();
}

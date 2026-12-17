/** The file types the preview frame can show. Anything else only offers the download. */
export const isPreviewable = (contentType: string) => contentType === 'application/pdf' || contentType.startsWith('image/');

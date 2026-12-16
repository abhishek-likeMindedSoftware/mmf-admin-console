import { previewDocument } from './emailDocument';

/** Height of the frame, in pixels: tall enough for a typical email without scrolling the panel itself. */
const FRAME_HEIGHT = 480;

/** A stored email as it was sent. Sandboxed with no scripts, forms or navigation, so nothing in the HTML can run. */
export function EmailBodyFrame({ html, title }: { html: string; title: string }) {
  return (
    <iframe
      title={title}
      srcDoc={previewDocument(html)}
      sandbox=""
      className="w-100 border rounded bg-white"
      style={{ height: FRAME_HEIGHT }}
    />
  );
}

// The home page link preview: the promise, on the brand surface.

import { OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "TokenTrim: find the waste in your LLM bill";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage(null);
}

import { boardOgImage, OG_SIZE } from "@/lib/og";

export const runtime = "nodejs";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return boardOgImage();
}

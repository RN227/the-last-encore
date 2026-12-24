import { loadBoard } from "@/lib/board";
import { boardOgImage, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  const board = loadBoard();
  return boardOgImage(board.scannedAt);
}

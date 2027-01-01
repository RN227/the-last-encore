import type { Metadata } from "next";
import { LabPredictionsPage } from "./LabDirections";

export const metadata: Metadata = {
  title: "Lab · Predictions UI · The Last Encore",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function Page() {
  return <LabPredictionsPage />;
}

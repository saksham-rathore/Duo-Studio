import { BRAND } from "@/lib/brand";
import "./globals.css";

export const metadata = {
  title: `${BRAND} — A whole studio for two`,
  description:
    "Call, share and record with one other person. Free, private peer-to-peer conversations without an account.",
  openGraph: {
    title: BRAND,
    description: "A whole studio for two.",
    type: "website",
  },
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

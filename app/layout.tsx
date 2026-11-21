
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://quickimagetools.vercel.app"),

  title: "QuickImageTools - Free Online Image Tools",

  description:
    "Free online image tools to compress, resize and convert JPG, PNG and WebP images. Fast, secure and easy to use.",

  keywords: [
    "free image compressor",
    "image resizer",
    "jpg to png converter",
    "png to jpg converter",
    "image to pdf",
    "pdf to image",
    "online image tools",
    "quick image tools",
  ],

  robots: {
    index: true,
    follow: true,
  },

  verification: {
    google: "nv1LIj7VVToVKCb_ShBxMh0gGxOAkM779hJO3izcw_Q",
  },

  openGraph: {
    title: "QuickImageTools - Free Online Image Tools",
    description:
      "Compress, resize and convert images online for free.",
    url: "https://quickimagetools.vercel.app",
    siteName: "QuickImageTools",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

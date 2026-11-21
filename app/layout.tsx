import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ImageTools - Free Online Image & PDF Tools",
  description:
    "Compress JPG and PNG images, convert PNG to PDF, PDF to JPG and more. Free online image tools.",
  keywords: [
    "image compressor",
    "jpg to png",
    "png to pdf",
    "pdf to png",
    "image converter",
    "online image tools",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
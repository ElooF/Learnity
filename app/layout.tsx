import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Learnity - Learn Together. Grow Together.",
  description: "Learn Together. Grow Together. Connect, learn, and collaborate in the Learnity community.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-[#FFF4F4] text-[#753B2A] antialiased selection:bg-[#FFB8B4] selection:text-[#753B2A]">
        {children}
      </body>
    </html>
  );
}

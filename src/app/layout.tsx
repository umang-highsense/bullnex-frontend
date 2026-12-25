import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { settingsInitScript } from "@/lib/settings/defaults";
import { ToastProvider } from "@/components/providers/toast-provider";
import { ViewerProvider } from "@/components/providers/viewer-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Bullnex", template: "%s · Bullnex" },
  description: "Bullnex trading administration panel",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: settingsInitScript }} />
      </head>
      <body className="min-h-full">
        <ThemeProvider>
          <ToastProvider>
            <ViewerProvider>{children}</ViewerProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

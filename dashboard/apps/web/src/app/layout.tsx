import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/lib/QueryProvider";
import { Sidebar } from "@/components/layout/Sidebar";

export const metadata: Metadata = {
  title: "MARSH | Alternatives Portfolio Analytics",
  description: "Enterprise-grade private markets portfolio analytics dashboard",
};

// Avoids a light/dark flash on first paint by reading the stored theme
// preference before React hydrates.
const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('theme');
    if (stored === 'dark') document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Source+Serif+4:wght@400;500;600;700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased selection:bg-brand-azure/20 selection:text-brand-navy dark:selection:text-white">
        <QueryProvider>
          <div className="flex h-screen overflow-hidden bg-surface dark:bg-surface-dark">
            <Sidebar />
            <div className="min-w-0 flex-1 overflow-y-auto scrollbar-thin">{children}</div>
          </div>
        </QueryProvider>
      </body>
    </html>
  );
}

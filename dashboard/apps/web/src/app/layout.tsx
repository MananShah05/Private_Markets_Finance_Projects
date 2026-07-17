import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/lib/QueryProvider";
import { Sidebar } from "@/components/layout/Sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Alternatives Portfolio Analytics",
  description: "Enterprise-grade alternatives portfolio analytics dashboard",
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
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={inter.className}>
        <QueryProvider>
          <div className="flex h-screen overflow-hidden bg-surface dark:bg-surface-dark">
            <Sidebar />
            <div className="flex-1 overflow-y-auto">{children}</div>
          </div>
        </QueryProvider>
      </body>
    </html>
  );
}

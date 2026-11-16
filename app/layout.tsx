import type { Metadata, Viewport } from "next";
import { Archivo, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Abdessamad Bouih — Front-End Developer",
  description:
    "Abdessamad Bouih is a front-end developer from Morocco working in React and Next.js, with full-stack capabilities. Selected work, experience and contact.",
  authors: [{ name: "Abdessamad Bouih" }],
  openGraph: {
    title: "Abdessamad Bouih — Front-End Developer",
    description: "React & Next.js front-end developer with full-stack capabilities. Based in Morocco.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F3F1EB",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${instrument.variable} ${jetbrains.variable} antialiased`}
    >
      <head>
        {/* Flags JS early so hero elements can wait for their entrance without a flash. */}
        <script
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
        />
      </head>
      <body className="bg-paper text-ink">{children}</body>
    </html>
  );
}

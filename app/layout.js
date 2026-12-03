import { Outfit } from "next/font/google";
import "./globals.css";
import AuthGuard from "../components/AuthGuard";
import MsalProviderWrapper from "./components/MsalProviderWrapper";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: "Betopia Daily",
  description: "Exclusive grocery & fresh food delivery for Betopia Group employees.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="light">
      <body className={`${outfit.variable} antialiased min-h-screen flex flex-col bg-white font-sans overflow-x-hidden`}>
        <MsalProviderWrapper>
          <AuthGuard>
            {children}
          </AuthGuard>
        </MsalProviderWrapper>
      </body>
    </html>
  );
}


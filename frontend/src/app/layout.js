import "./globals.css";

export const metadata = {
  title: "NutraX - Intelligent Nutrition System",
  description: "An intelligent nutrition system that learns, adapts, and evolves with you. Make better food choices and build healthier eating habits.",
  keywords: "nutrition, healthy eating, meal planner, diet, health, food recommendations",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f8fafc" />
      </head>
      <body>{children}</body>
    </html>
  );
}

import "./globals.css";
import "./design.css";
export const metadata = {
  title: "Pagemark — SSC CGL mock tests by chapter or year",
  description:
    "Build a timed or untimed practice session, revisit mistakes and read revision notes for SSC CGL.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

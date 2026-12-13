/**
 * Re-mounts on every navigation inside the app shell, so each page fades and
 * rises in softly. The shell (sidebar, header, ticker) stays put: no flicker.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}

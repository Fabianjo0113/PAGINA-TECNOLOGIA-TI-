export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    // This layout is now managed by AppContent, so we can just render the children.
    // The AppShell is applied within AppContent for authenticated dashboard routes.
    return <>{children}</>;
}

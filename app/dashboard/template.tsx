/* Re-mounts on every dashboard navigation, so each page dissolves in (Figma prototype: dissolve, 0.2s ease-out). */
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
    return <div className="animate-[fade-in_0.2s_ease-out]">{children}</div>;
}

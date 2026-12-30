import { ComingSoonProvider } from "@/components/coming-soon-provider";
import { AuthProvider } from "@/components/auth-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <ComingSoonProvider>
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </ComingSoonProvider>
    </AuthProvider>
  );
}

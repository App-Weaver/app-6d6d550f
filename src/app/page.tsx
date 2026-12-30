import { OrchidariumApp } from "@/components/orchidarium-app";
import { getServerSession, isNeonAuthConfigured } from "@/lib/auth/server";

export default async function Home() {
  const session = await getServerSession();
  const initialUser = session
    ? {
        id: session.user.id,
        name: session.user.name || session.user.email,
        email: session.user.email,
      }
    : null;

  return (
    <OrchidariumApp
      initialUser={initialUser}
      authConfigured={isNeonAuthConfigured()}
    />
  );
}

import { DashboardShell } from "@/components/dashboard-shell";
import { getGlobalDeskData } from "@/lib/globaldesk-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const data = await getGlobalDeskData();

  return <DashboardShell data={data} />;
}

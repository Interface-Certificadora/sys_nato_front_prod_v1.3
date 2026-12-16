import ComunicadosAdmin from "@/components/comunicado/ComunicadosAdmin";
import { GetSessionServer } from "@/lib/auth_confg";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Comunicados",
};

export default async function ComunicadosPage() {
  const session = await GetSessionServer();
  if (session?.user?.hierarquia !== "ADM") {
    redirect("/home");
  }
  return <ComunicadosAdmin />;
}

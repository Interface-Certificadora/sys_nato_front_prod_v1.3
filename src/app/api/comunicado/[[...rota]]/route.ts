import { GetSessionServer } from "@/lib/auth_confg";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Só estas rotas do backend passam pelo proxy
const PERMITIDAS = [/^$/, /^pendentes$/, /^\d+$/, /^\d+\/lido$/];

/** Proxy dos comunicados (JSON e upload multipart da mídia). */
async function proxy(
  request: NextRequest,
  { params }: { params: { rota?: string[] } },
) {
  try {
    const session = await GetSessionServer();
    if (!session?.token) {
      return NextResponse.json(
        { message: "Usuário não autenticado" },
        { status: 401 },
      );
    }
    const rota = (params.rota ?? []).join("/");
    if (!PERMITIDAS.some((r) => r.test(rota))) {
      return NextResponse.json({ message: "Rota inválida" }, { status: 404 });
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${session.token}`,
    };
    const tipo = request.headers.get("content-type");
    if (tipo) headers["Content-Type"] = tipo; // mantém o boundary do multipart

    const temCorpo = !["GET", "DELETE"].includes(request.method);
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_STRAPI_API_URL}/comunicado${rota ? `/${rota}` : ""}`,
      {
        method: request.method,
        headers,
        body: temCorpo ? await request.arrayBuffer() : undefined,
        cache: "no-store",
      },
    );
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    console.error("Erro no proxy de comunicados:", error);
    return NextResponse.json(
      { message: "Erro interno do servidor" },
      { status: 500 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;

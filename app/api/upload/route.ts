// app/api/upload/route.ts
import { NextResponse } from "next/server";

export const runtime = "nodejs"; // garante Node (precisamos de File/FormData do Node runtime)

// --- CORS helpers ---
function parseAllowedOrigins(env?: string) {
  return (env || "*")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
}

function pickOrigin(request: Request, allowed: string[]) {
  // Se "*" está na lista, libera tudo
  if (allowed.includes("*")) return "*";
  const reqOrigin = request.headers.get("origin") || "";
  // Libera se a origem da requisição estiver na lista
  if (allowed.some(o => o.toLowerCase() === reqOrigin.toLowerCase())) {
    return reqOrigin;
  }
  // fallback: primeira origem válida (ou "*")
  return allowed[0] || "*";
}

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export async function OPTIONS(req: Request) {
  const origin = pickOrigin(req, parseAllowedOrigins(process.env.ALLOWED_ORIGIN));
  return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(req: Request) {
  const origin = pickOrigin(req, parseAllowedOrigins(process.env.ALLOWED_ORIGIN));

  try {
    const formData = await req.formData();

    // Arquivo vindo do front
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "Nenhum arquivo enviado" },
        { status: 400, headers: corsHeaders(origin) }
      );
    }

    // Dica opcional do front (image|video); se não vier, inferimos pelo MIME
    const hinted = String(formData.get("resourceType") || "").toLowerCase();
    const mime = (file.type || "").toLowerCase();
    const isVideo = hinted === "video" || mime.startsWith("video/");

    // Config Cloudinary (unsigned upload)
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET!;
    if (!cloudName || !uploadPreset) {
      return NextResponse.json(
        { error: "Cloudinary não configurado (CLOUDINARY_CLOUD_NAME / CLOUDINARY_UPLOAD_PRESET)" },
        { status: 500, headers: corsHeaders(origin) }
      );
    }

    // Monta o form para Cloudinary (podemos mandar o File direto)
    const cloudForm = new FormData();
    cloudForm.append("file", file);
    cloudForm.append("upload_preset", uploadPreset);

    // Endpoint conforme o tipo (image/upload ou video/upload)
    const resource = isVideo ? "video" : "image";
    const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resource}/upload`;

    const upRes = await fetch(endpoint, { method: "POST", body: cloudForm });
    const upJson = await upRes.json();

    if (!upRes.ok) {
      const msg =
        upJson?.error?.message ||
        upJson?.message ||
        "Erro no upload do Cloudinary";
      return NextResponse.json(
        { error: msg, details: upJson },
        { status: 502, headers: corsHeaders(origin) }
      );
    }

    // Retorna só o necessário pro front
    return NextResponse.json(
      { url: upJson.secure_url, resourceType: resource },
      { status: 200, headers: corsHeaders(origin) }
    );
  } catch (err: any) {
    console.error("Erro no upload:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor" },
      { status: 500, headers: corsHeaders(origin) }
    );
  }
}

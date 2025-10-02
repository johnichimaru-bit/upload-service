// app/api/upload/route.ts
import { NextResponse } from "next/server";

/** Executa como Node (não Edge) para suportar uploads maiores */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store",
  };
}

/** Pré-flight CORS */
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

/** Upload de imagem/vídeo para Cloudinary */
export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "Nenhum arquivo enviado" },
        { status: 400, headers: corsHeaders() }
      );
    }

    // Dica enviada pelo front (resourceType) + MIME + extensão
    const hint = (formData.get("resourceType") as string) || "";
    const mime = file.type || "";
    const name = (file as any)?.name || "";

    const isVideo =
      hint === "video" ||
      mime.startsWith("video/") ||
      /\.(mp4|mov|webm|ogv|m4v|3gp)$/i.test(name);

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET!;
    if (!cloudName || !uploadPreset) {
      return NextResponse.json(
        { error: "Env CLOUDINARY_CLOUD_NAME / CLOUDINARY_UPLOAD_PRESET ausentes" },
        { status: 500, headers: corsHeaders() }
      );
    }

    // Envia o próprio File direto (sem converter para Buffer)
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", uploadPreset);

    // Use 'video' quando for vídeo; 'image' para imagens; fallback 'auto' se quiser
    const resource = isVideo
      ? "video"
      : (mime.startsWith("image/") || hint === "image") ? "image" : "auto";

    const url = `https://api.cloudinary.com/v1_1/${cloudName}/${resource}/upload`;
    const r = await fetch(url, { method: "POST", body: fd });
    const data = await r.json();

    if (!r.ok || !data?.secure_url) {
      const msg = data?.error?.message || "Erro no upload Cloudinary";
      return NextResponse.json({ error: msg }, { status: r.status || 500, headers: corsHeaders() });
    }

    // ✅ URL pública do arquivo no Cloudinary
    return NextResponse.json({ url: data.secure_url }, { status: 200, headers: corsHeaders() });
  } catch (err: any) {
    console.error("Erro no upload:", err);
    return NextResponse.json(
      { error: String(err?.message || err) },
      { status: 500, headers: corsHeaders() }
    );
  }
}

import { NextResponse } from "next/server";

export async function OPTIONS() {
  return NextResponse.json(
    {},
    {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    }
  );
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "Nenhum arquivo enviado" },
        {
          status: 400,
          headers: {
            "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
          },
        }
      );
    }

    // Converte o arquivo para Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Config Cloudinary
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET!;

    const data = new FormData();
    data.append("file", new Blob([buffer]));
    data.append("upload_preset", uploadPreset);

    // Faz o upload pro Cloudinary
    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: data,
      }
    );

    const uploadData = await uploadRes.json();

    if (!uploadRes.ok) {
      return NextResponse.json(
        { error: uploadData.error?.message || "Erro no upload" },
        {
          status: 500,
          headers: {
            "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
          },
        }
      );
    }

    // ✅ Retorna a URL final do Cloudinary
    return NextResponse.json(
      { url: uploadData.secure_url },
      {
        status: 200,
        headers: {
          "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
        },
      }
    );
  } catch (err) {
    console.error("Erro no upload:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor" },
      {
        status: 500,
        headers: {
          "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
        },
      }
    );
  }
}

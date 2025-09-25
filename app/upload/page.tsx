"use client";

import { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");

  const handleUpload = async () => {
    if (!file) return alert("Selecione um arquivo antes!");

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (data.url) {
      setUrl(data.url);
    } else {
      alert("Erro ao enviar");
    }
  };

  return (
    <div style={{ padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Upload de Foto 🚀</h1>

      <input
        type="file"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />

      <button
        onClick={handleUpload}
        style={{
          marginLeft: "10px",
          padding: "8px 16px",
          background: "#4f46e5",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
        }}
      >
        Enviar
      </button>

      {url && (
        <div style={{ marginTop: "20px" }}>
          <p>✅ Upload concluído!</p>
          <img src={url} alt="upload" width="300" />
          <p>
            <a href={url} target="_blank" rel="noreferrer">
              Abrir no Cloudinary
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
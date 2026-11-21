
"use client";

import { useState } from "react";
import { jsPDF } from "jspdf";

type ToolType = "compress" | "convert" | "to-pdf" | "from-pdf";

type ResultFile = {
  name: string;
  url: string;
  size?: number;
};

export default function Home() {
  const [tool, setTool] = useState<ToolType>("compress");
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(70);
  const [format, setFormat] = useState("image/jpeg");
  const [results, setResults] = useState<ResultFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const clearResults = () => {
    results.forEach((item) => URL.revokeObjectURL(item.url));
    setResults([]);
    setMessage("");
  };

  const selectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setFiles(selected);
    clearResults();
    setMessage("");
    e.target.value = "";
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " Bytes";
    if (bytes < 1024 * 1024)
      return (bytes / 1024).toFixed(2) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  const downloadFile = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  };

  const getImageBlob = (
    file: File,
    mime: string,
    q: number
  ): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Canvas not supported"));
          return;
        }

        // JPG में transparency की जगह white background
        if (mime === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.drawImage(img, 0, 0);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);

            if (blob) resolve(blob);
            else reject(new Error("Image conversion failed"));
          },
          mime,
          q
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Invalid image file"));
      };

      img.src = objectUrl;
    });
  };

  // Image Compression
  const compressImage = async () => {
    if (!files.length) return;

    setLoading(true);
    clearResults();

    try {
      const output: ResultFile[] = [];

      for (const file of files) {
        const blob = await getImageBlob(
          file,
          file.type === "image/png" ? "image/png" : "image/jpeg",
          quality / 100
        );

        const url = URL.createObjectURL(blob);

        output.push({
          name: "compressed-" + file.name.replace(/\.[^/.]+$/, "") +
            (file.type === "image/png" ? ".png" : ".jpg"),
          url,
          size: blob.size,
        });
      }

      setResults(output);
      setMessage("Image compression completed!");
    } catch (error) {
      setMessage("Image processing failed.");
    }

    setLoading(false);
  };

  // JPG / PNG Converter
  const convertImage = async () => {
    if (!files.length) return;

    setLoading(true);
    clearResults();

    try {
      const output: ResultFile[] = [];

      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;

        const blob = await getImageBlob(file, format, quality / 100);

        const extension = format === "image/png" ? "png" : "jpg";
        const url = URL.createObjectURL(blob);

        output.push({
          name: file.name.replace(/\.[^/.]+$/, "") + "." + extension,
          url,
          size: blob.size,
        });
      }

      setResults(output);
      setMessage("Image conversion completed!");
    } catch {
      setMessage("Conversion failed.");
    }

    setLoading(false);
  };

  // Multiple Images to PDF
  const imagesToPDF = async () => {
    if (!files.length) return;

    setLoading(true);
    clearResults();

    try {
      const pdf = new jsPDF("p", "mm", "a4");

      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        if (!file.type.startsWith("image/")) continue;

        const blob = await getImageBlob(file, "image/jpeg", 0.9);
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        if (i > 0) pdf.addPage();

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        const img = new Image();
        img.src = dataUrl;

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject();
        });

        const ratio = Math.min(
          pageWidth / img.width,
          pageHeight / img.height
        );

        const width = img.width * ratio;
        const height = img.height * ratio;

        pdf.addImage(
          dataUrl,
          "JPEG",
          (pageWidth - width) / 2,
          (pageHeight - height) / 2,
          width,
          height
        );
      }

      const blob = pdf.output("blob");
      const url = URL.createObjectURL(blob);

      setResults([
        {
          name: "converted-images.pdf",
          url,
          size: blob.size,
        },
      ]);

      setMessage("PDF created successfully!");
    } catch {
      setMessage("PDF creation failed.");
    }

    setLoading(false);
  };

  // PDF to PNG / JPG
  const pdfToImages = async () => {
    if (!files.length) return;

    setLoading(true);
    clearResults();

    try {
      const pdfjs = await import("pdfjs-dist");

      pdfjs.GlobalWorkerOptions.workerSrc =
        `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

      const output: ResultFile[] = [];

      for (const file of files) {
        const data = new Uint8Array(await file.arrayBuffer());

        const pdf = await pdfjs.getDocument({ data }).promise;

        for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
          const page = await pdf.getPage(pageNo);
          const viewport = page.getViewport({ scale: 2 });

          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;

          const ctx = canvas.getContext("2d");

          if (!ctx) continue;

          await page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          }).promise;

          const mime = format;
          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (b) => b ? resolve(b) : reject(new Error("Render failed")),
              mime,
              quality / 100
            );
          });

          const extension = mime === "image/png" ? "png" : "jpg";

          output.push({
            name: `${file.name.replace(/\.pdf$/i, "")}-page-${pageNo}.${extension}`,
            url: URL.createObjectURL(blob),
            size: blob.size,
          });
        }
      }

      setResults(output);
      setMessage("PDF converted successfully!");
    } catch (error) {
      console.error(error);
      setMessage("PDF conversion failed. Please try another PDF.");
    }

    setLoading(false);
  };

  const runTool = () => {
    if (tool === "compress") compressImage();
    if (tool === "convert") convertImage();
    if (tool === "to-pdf") imagesToPDF();
    if (tool === "from-pdf") pdfToImages();
  };

  const titles: Record<ToolType, string> = {
    compress: "Image Compressor",
    convert: "JPG PNG Converter",
    "to-pdf": "Image to PDF",
    "from-pdf": "PDF to Image",
  };

  const descriptions: Record<ToolType, string> = {
    compress: "Reduce image size without unnecessary quality loss.",
    convert: "Convert your images between JPG and PNG formats.",
    "to-pdf": "Convert multiple images into one PDF document.",
    "from-pdf": "Extract PDF pages as PNG or JPG images.",
  };

  const accept = tool === "to-pdf"
    ? "image/png,image/jpeg,image/webp"
    : tool === "from-pdf"
    ? ".pdf,application/pdf"
    : "image/png,image/jpeg,image/webp";

  return (
    <main>
      <header className="navbar">
        <a href="#" className="logo">
          <span className="logo-icon">✦</span> ImageTools
        </a>

        <nav>
          <a href="#tools">All Tools</a>
          <a href="#about">About</a>
        </nav>

        <a href="#tools" className="nav-button">Get Started</a>
      </header>

      <section className="hero">
        <div className="hero-badge">
          ✨ Free Online Image & PDF Tools
        </div>

        <h1>
          All Your Image Tools
          <br />
          <span>In One Place.</span>
        </h1>

        <p>
          Compress images, convert JPG to PNG, PNG to PDF
          and PDF to images. Fast, simple and free.
        </p>

        <a href="#tools" className="primary-button">
          Explore All Tools →
        </a>

        <div className="hero-stats">
          <div><strong>100%</strong><span>Free Tools</span></div>
          <div><strong>4+</strong><span>Image Tools</span></div>
          <div><strong>Private</strong><span>Browser Processing</span></div>
        </div>
      </section>

      <section className="tools-section" id="tools">
        <div className="section-heading">
          <span>OUR TOOLS</span>
          <h2>Choose Your Tool</h2>
          <p>Select a tool to start working with your files.</p>
        </div>

        <div className="tool-grid">
          <button
            className={`tool-card ${tool === "compress" ? "active" : ""}`}
            onClick={() => { setTool("compress"); setFiles([]); clearResults(); }}
          >
            <div className="tool-icon purple">▧</div>
            <h3>Image Compressor</h3>
            <p>Reduce JPG and PNG image size.</p>
            <span>Use Tool →</span>
          </button>

          <button
            className={`tool-card ${tool === "convert" ? "active" : ""}`}
            onClick={() => { setTool("convert"); setFiles([]); clearResults(); }}
          >
            <div className="tool-icon blue">⇄</div>
            <h3>JPG PNG Converter</h3>
            <p>Convert images into another format.</p>
            <span>Use Tool →</span>
          </button>

          <button
            className={`tool-card ${tool === "to-pdf" ? "active" : ""}`}
            onClick={() => { setTool("to-pdf"); setFiles([]); clearResults(); }}
          >
            <div className="tool-icon red">▤</div>
            <h3>Image to PDF</h3>
            <p>Convert multiple images to PDF.</p>
            <span>Use Tool →</span>
          </button>

          <button
            className={`tool-card ${tool === "from-pdf" ? "active" : ""}`}
            onClick={() => { setTool("from-pdf"); setFiles([]); clearResults(); }}
          >
            <div className="tool-icon orange">▧</div>
            <h3>PDF to Image</h3>
            <p>Convert PDF pages to JPG or PNG.</p>
            <span>Use Tool →</span>
          </button>
        </div>
      </section>

      <section className="workspace">
        <div className="section-heading">
          <span>ONLINE WORKSPACE</span>
          <h2>{titles[tool]}</h2>
          <p>{descriptions[tool]}</p>
        </div>

        <div className="workspace-card">
          <label className="upload-box">
            <div className="upload-icon">↑</div>
            <h3>Upload Your Files</h3>
            <p>Click here to select files from your device</p>
            <span>Supported formats: JPG, PNG, JPEG, PDF</span>
            <input
              type="file"
              accept={accept}
              multiple
              onChange={selectFiles}
            />
          </label>

          {files.length > 0 && (
            <div className="file-list">
              <h3>Selected Files ({files.length})</h3>
              {files.map((file, index) => (
                <div className="file-item" key={index}>
                  <span>📄 {file.name}</span>
                  <span>{formatSize(file.size)}</span>
                </div>
              ))}
            </div>
          )}

          {(tool === "compress" || tool === "convert" || tool === "from-pdf") && (
            <div className="settings">
              {tool !== "compress" && (
                <div className="setting-row">
                  <label>Output Format</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                  >
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                  </select>
                </div>
              )}

              <div className="setting-row">
                <label>Image Quality: {quality}%</label>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                />
              </div>
            </div>
          )}

          <button
            className="primary-button process-button"
            disabled={!files.length || loading}
            onClick={runTool}
          >
            {loading ? "Processing..." : "Start Processing →"}
          </button>

          {message && <p className="status-message">{message}</p>}

          {results.length > 0 && (
            <div className="results">
              <h3>Your Converted Files</h3>

              {results.map((item, index) => (
                <div className="result-item" key={index}>
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.size ? formatSize(item.size) : ""}</p>
                  </div>

                  <button
                    className="download-button"
                    onClick={() => downloadFile(item.url, item.name)}
                  >
                    ↓ Download
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="features" id="about">
        <div className="section-heading">
          <span>WHY IMAGETOOLS?</span>
          <h2>Simple, Fast & Secure</h2>
        </div>

        <div className="feature-grid">
          <div><span>⚡</span><h3>Fast Processing</h3><p>Process files directly in your browser.</p></div>
          <div><span>🔒</span><h3>Privacy First</h3><p>Files are not uploaded to our server.</p></div>
          <div><span>💎</span><h3>Free to Use</h3><p>No subscription or account required.</p></div>
        </div>
      </section>

      <footer>
        <h2>✦ ImageTools</h2>
        <p>Free online image and PDF tools.</p>
        {/*<p>© {new Date().getFullYear()} ImageTools. All rights reserved.</p>*/}
        <p>© 2026 ImageTools. All rights reserved.</p>
      </footer>
    </main>
  );
}

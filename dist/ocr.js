export async function readScreenshot(file, onProgress, signal) {
  if (!/image\/(png|jpeg|webp)/.test(file.type))
    throw new Error("Choose a PNG, JPG or WebP screenshot.");
  if (file.size > 12 * 1024 * 1024)
    throw new Error("Choose an image smaller than 12 MB.");
  if (signal.aborted) throw new Error("Scan cancelled.");
  const url = URL.createObjectURL(file);
  let worker,
    timer,
    abort,
    cancelled = false;
  const work = async () => {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (signal.aborted || cancelled) throw new Error("Scan cancelled.");
    if (image.naturalWidth * image.naturalHeight > 40000000)
      throw new Error("This image is too large. Crop it to one benefit.");
    const scale = Math.min(
      1,
      2600 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const {
      default: { createWorker },
    } = await import("./vendor/ocr/tesseract.esm.min.js");
    const base = new URL("./vendor/ocr/", import.meta.url);
    worker = await createWorker("eng", 1, {
      workerPath: new URL("worker.min.js", base).href,
      corePath: new URL("core/tesseract-core-lstm.wasm.js", base).href,
      langPath: new URL("lang/", base).href,
      workerBlobURL: false,
      logger: (m) =>
        onProgress(
          m.status === "recognizing text"
            ? `Reading screenshot… ${Math.round(m.progress * 100)}%`
            : "Preparing private text recognition…",
        ),
    });
    if (signal.aborted || cancelled) {
      await worker.terminate();
      throw new Error("Scan cancelled.");
    }
    const result = await worker.recognize(canvas);
    return result.data.text;
  };
  try {
    return await Promise.race([
      work(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                "Reading took too long. Crop the screenshot, or paste its text instead.",
              ),
            ),
          90000,
        );
        abort = () => reject(new Error("Scan cancelled."));
        signal.addEventListener("abort", abort, { once: true });
      }),
    ]);
  } finally {
    cancelled = true;
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
    URL.revokeObjectURL(url);
    if (worker) await worker.terminate();
  }
}

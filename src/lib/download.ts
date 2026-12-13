export function downloadText(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Certains navigateurs lisent le fichier après le clic.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

// The reason a picked file can't be used as a photo, or null if it's fine.
export function photoProblem(file: File) {
  if (!file.type.startsWith("image/")) return `${file.name} isn't an image.`;
  if (file.size > MAX_PHOTO_BYTES) return `${file.name} is larger than 5 MB.`;
  return null;
}

export function fileExtension(file: File) {
  const fromName = file.name.includes(".") ? file.name.split(".").pop() : undefined;
  return (fromName ?? file.type.split("/")[1] ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
}

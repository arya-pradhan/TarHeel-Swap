export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export function fileExtension(file: File) {
  const fromName = file.name.includes(".") ? file.name.split(".").pop() : undefined;
  return (fromName ?? file.type.split("/")[1] ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StarIcon, XIcon } from "lucide-react";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/fetch-json";
import { conditionLabels } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Category, ListingDetail } from "@/lib/types";
import { fileExtension, MAX_PHOTO_BYTES } from "@/lib/uploads";
import { listingConditions, listingInputSchema, MAX_IMAGES_PER_LISTING } from "@/lib/validation";

type AttachedImage = { id: string; url: string; storagePath: string; position: number };

// A photo is either already attached to the listing or a file picked in this form.
type Photo =
  | { key: string; kind: "attached"; image: AttachedImage }
  | { key: string; kind: "new"; file: File; previewUrl: string };

type FieldErrors = Partial<Record<keyof z.infer<typeof listingInputSchema>, string[]>>;

type ListingFormProps = {
  userId: string;
  categories: Category[];
  listing?: {
    id: string;
    title: string;
    description: string;
    priceCents: number;
    condition: string;
    categoryId: number;
    images: AttachedImage[];
  };
};

export function ListingForm({ userId, categories, listing }: ListingFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(listing?.title ?? "");
  const [description, setDescription] = useState(listing?.description ?? "");
  const [priceDollars, setPriceDollars] = useState(listing ? String(listing.priceCents / 100) : "");
  const [condition, setCondition] = useState(listing?.condition ?? "");
  const [categoryId, setCategoryId] = useState(listing ? String(listing.categoryId) : "");
  const [photos, setPhotos] = useState<Photo[]>(
    (listing?.images ?? []).map((image) => ({ key: image.id, kind: "attached", image })),
  );
  // The listing and images as they exist on the server, so a retry after a failed save picks up where it stopped.
  const [savedListingId, setSavedListingId] = useState(listing?.id ?? null);
  const [serverImages, setServerImages] = useState<AttachedImage[]>(listing?.images ?? []);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function addFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const errors: string[] = [];
    const added: Photo[] = [];
    for (const file of Array.from(event.target.files ?? [])) {
      if (photos.length + added.length >= MAX_IMAGES_PER_LISTING) {
        errors.push(`You can add up to ${MAX_IMAGES_PER_LISTING} photos.`);
        break;
      }
      if (!file.type.startsWith("image/")) {
        errors.push(`${file.name} isn't an image.`);
      } else if (file.size > MAX_PHOTO_BYTES) {
        errors.push(`${file.name} is larger than 5 MB.`);
      } else {
        added.push({ key: crypto.randomUUID(), kind: "new", file, previewUrl: URL.createObjectURL(file) });
      }
    }
    setPhotos([...photos, ...added]);
    setPhotoError(errors.length ? errors.join(" ") : null);
    event.target.value = ""; // lets the same file be picked again after removing it
  }

  function makeCover(key: string) {
    const photo = photos.find((candidate) => candidate.key === key);
    if (photo) setPhotos([photo, ...photos.filter((candidate) => candidate.key !== key)]);
  }

  function removePhoto(key: string) {
    setPhotos(photos.filter((photo) => photo.key !== key));
  }

  // Makes the server's images match `photos`: position = index in the list, 0 = cover.
  async function syncPhotos(listingId: string) {
    const supabase = createClient();
    let attached = serverImages;
    const syncedPhotos = [...photos];

    async function detach(image: AttachedImage) {
      await fetchJson(`/api/listings/${listingId}/images/${image.id}`, { method: "DELETE" });
      attached = attached.filter((candidate) => candidate.id !== image.id);
    }

    async function attach(storagePath: string, position: number, key: string) {
      const { image } = await fetchJson<{ image: Omit<AttachedImage, "storagePath"> }>(
        `/api/listings/${listingId}/images`,
        { method: "POST", body: { storagePath, position } },
      );
      const attachedImage = { ...image, storagePath };
      attached = [...attached, attachedImage];
      syncedPhotos[position] = { key, kind: "attached", image: attachedImage };
    }

    try {
      const keptIds = new Set(photos.flatMap((photo) => (photo.kind === "attached" ? [photo.image.id] : [])));
      for (const image of attached.filter((candidate) => !keptIds.has(candidate.id))) {
        await detach(image);
        await supabase.storage.from("listing-images").remove([image.storagePath]);
      }

      for (const [position, photo] of photos.entries()) {
        if (photo.kind === "attached") {
          if (photo.image.position === position) continue;
          // There's no endpoint to move an image, so re-attach the same file at its new position.
          if (attached.some((candidate) => candidate.id === photo.image.id)) await detach(photo.image);
          await attach(photo.image.storagePath, position, photo.key);
        } else {
          const storagePath = `${userId}/${listingId}/${crypto.randomUUID()}.${fileExtension(photo.file)}`;
          const { error } = await supabase.storage
            .from("listing-images")
            .upload(storagePath, photo.file, { contentType: photo.file.type });
          if (error) throw new Error(`Couldn't upload ${photo.file.name}: ${error.message}`);
          await attach(storagePath, position, photo.key);
        }
      }
    } finally {
      setServerImages(attached);
      setPhotos(syncedPhotos);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    const parsed = listingInputSchema.safeParse({
      title,
      description,
      priceCents: priceDollars === "" ? undefined : Math.round(Number(priceDollars) * 100),
      condition: condition || undefined,
      categoryId: categoryId ? Number(categoryId) : undefined,
    });
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setFieldErrors({});

    setIsSaving(true);
    let listingId = savedListingId;
    try {
      if (listingId) {
        await fetchJson(`/api/listings/${listingId}`, { method: "PATCH", body: parsed.data });
      } else {
        const created = await fetchJson<{ listing: ListingDetail }>("/api/listings", {
          method: "POST",
          body: parsed.data,
        });
        listingId = created.listing.id;
        setSavedListingId(listingId);
      }
      await syncPhotos(listingId);
      router.push(`/listings/${listingId}`);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      const createdThisAttempt = !savedListingId && listingId;
      setFormError(
        createdThisAttempt ? `${message}. Your listing was saved; press the button again to retry the photos.` : message,
      );
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!fieldErrors.title}>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input
            id="title"
            maxLength={100}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              clearFieldError("title");
            }}
            aria-invalid={!!fieldErrors.title}
          />
          <FieldError>{fieldErrors.title?.[0]}</FieldError>
        </Field>

        <div className="grid gap-6 sm:grid-cols-3">
          <Field data-invalid={!!fieldErrors.categoryId}>
            <FieldLabel htmlFor="category">Category</FieldLabel>
            <NativeSelect
              id="category"
              className="w-full"
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                clearFieldError("categoryId");
              }}
              aria-invalid={!!fieldErrors.categoryId}
            >
              <NativeSelectOption value="">Choose…</NativeSelectOption>
              {categories.map((category) => (
                <NativeSelectOption key={category.id} value={category.id}>
                  {category.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldError>{fieldErrors.categoryId?.[0]}</FieldError>
          </Field>

          <Field data-invalid={!!fieldErrors.condition}>
            <FieldLabel htmlFor="condition">Condition</FieldLabel>
            <NativeSelect
              id="condition"
              className="w-full"
              value={condition}
              onChange={(event) => {
                setCondition(event.target.value);
                clearFieldError("condition");
              }}
              aria-invalid={!!fieldErrors.condition}
            >
              <NativeSelectOption value="">Choose…</NativeSelectOption>
              {listingConditions.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {conditionLabels[option]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldError>{fieldErrors.condition?.[0]}</FieldError>
          </Field>

          <Field data-invalid={!!fieldErrors.priceCents}>
            <FieldLabel htmlFor="price">Price ($)</FieldLabel>
            <Input
              id="price"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={priceDollars}
              onChange={(event) => {
                setPriceDollars(event.target.value);
                clearFieldError("priceCents");
              }}
              aria-invalid={!!fieldErrors.priceCents}
            />
            <FieldError>{fieldErrors.priceCents?.[0]}</FieldError>
          </Field>
        </div>

        <Field data-invalid={!!fieldErrors.description}>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Textarea
            id="description"
            rows={6}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              clearFieldError("description");
            }}
            aria-invalid={!!fieldErrors.description}
          />
          <FieldError>{fieldErrors.description?.[0]}</FieldError>
        </Field>

        <Field data-invalid={!!photoError}>
          <FieldLabel htmlFor="photos">Photos</FieldLabel>
          <FieldDescription>
            Up to {MAX_IMAGES_PER_LISTING} images, 5 MB each. The first photo is the cover.
          </FieldDescription>
          {photos.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {photos.map((photo, index) => (
                <div key={photo.key} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={photo.kind === "attached" ? photo.image.url : photo.previewUrl}
                    alt={`Photo ${index + 1}`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  {index === 0 ? (
                    <Badge className="absolute bottom-1 left-1">Cover</Badge>
                  ) : (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="secondary"
                      className="absolute bottom-1 left-1"
                      onClick={() => makeCover(photo.key)}
                      aria-label={`Make photo ${index + 1} the cover`}
                      title="Make cover"
                    >
                      <StarIcon />
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="secondary"
                    className="absolute top-1 right-1"
                    onClick={() => removePhoto(photo.key)}
                    aria-label={`Remove photo ${index + 1}`}
                  >
                    <XIcon />
                  </Button>
                </div>
              ))}
            </div>
          )}
          {photos.length < MAX_IMAGES_PER_LISTING && (
            <Input id="photos" type="file" accept="image/*" multiple onChange={addFiles} />
          )}
          <FieldError>{photoError}</FieldError>
        </Field>

        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}

        <div className="flex gap-2">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Saving…" : listing ? "Save changes" : "Create listing"}
          </Button>
          <Link
            href={listing ? `/listings/${listing.id}` : "/"}
            className={buttonVariants({ variant: "outline" })}
          >
            Cancel
          </Link>
        </div>
      </FieldGroup>
    </form>
  );
}

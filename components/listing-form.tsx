"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ImagePlusIcon, StarIcon, XIcon } from "lucide-react";
import { z } from "zod";

import { ListingCardContent } from "@/components/listing-card";
import { PriceInput } from "@/components/price-input";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/fetch-json";
import { conditionLabels, formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Category, ListingCondition, ListingDetail } from "@/lib/types";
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
  const [isDragging, setIsDragging] = useState(false);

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

  const cover = photos[0];
  const selectedCategory = categories.find((category) => String(category.id) === categoryId);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
      <div className="flex flex-col gap-10">
        <FormSection title="Photos" description="Up to 5 images, 5 MB each. The first one is the cover.">
          <Field data-invalid={!!photoError}>
            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {photos.map((photo, index) => (
                  <div
                    key={photo.key}
                    className="relative aspect-square overflow-hidden rounded-xl bg-muted motion-safe:animate-pop"
                  >
                    <Image
                      src={photo.kind === "attached" ? photo.image.url : photo.previewUrl}
                      alt={`Photo ${index + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    {index === 0 ? (
                      <Badge className="absolute bottom-1.5 left-1.5 bg-carolina text-black">Cover</Badge>
                    ) : (
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="secondary"
                        className="absolute bottom-1.5 left-1.5"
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
                      className="absolute top-1.5 right-1.5"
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
              <label
                data-dragging={isDragging || undefined}
                data-has-photos={photos.length > 0 || undefined}
                className="relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center data-has-photos:py-5 transition-colors hover:border-carolina has-focus-visible:border-carolina data-dragging:border-carolina data-dragging:bg-carolina/10"
              >
                <ImagePlusIcon className="size-8 text-muted-foreground" aria-hidden />
                <span className="font-medium">
                  Drop photos here or <span className="text-carolina underline underline-offset-4">browse</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {MAX_IMAGES_PER_LISTING - photos.length} of {MAX_IMAGES_PER_LISTING} left
                </span>
                {/* Covers the whole drop zone, so dropped files land on it. */}
                <input
                  id="photos"
                  type="file"
                  accept="image/*"
                  multiple
                  className="absolute inset-0 cursor-pointer opacity-0"
                  onChange={(event) => {
                    setIsDragging(false);
                    addFiles(event);
                  }}
                  onDragEnter={() => setIsDragging(true)}
                  onDragLeave={() => setIsDragging(false)}
                />
              </label>
            )}
            <FieldError>{photoError}</FieldError>
          </Field>
        </FormSection>

        <FormSection title="What you're selling">
          <FieldGroup>
            <Field data-invalid={!!fieldErrors.title}>
              <div className="flex items-baseline justify-between">
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <span className="text-xs text-muted-foreground tabular-nums">{title.length}/100</span>
              </div>
              <Input
                id="title"
                maxLength={100}
                placeholder="IKEA desk, barely used"
                className="h-11"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  clearFieldError("title");
                }}
                aria-invalid={!!fieldErrors.title}
              />
              <FieldError>{fieldErrors.title?.[0]}</FieldError>
            </Field>

            <Field data-invalid={!!fieldErrors.categoryId}>
              <FieldLabel id="category-label">Category</FieldLabel>
              <ChoiceGroup
                name="category"
                labelledBy="category-label"
                options={categories.map((category) => ({ value: String(category.id), label: category.name }))}
                value={categoryId}
                onChange={(value) => {
                  setCategoryId(value);
                  clearFieldError("categoryId");
                }}
              />
              <FieldError>{fieldErrors.categoryId?.[0]}</FieldError>
            </Field>

            <Field data-invalid={!!fieldErrors.description}>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea
                id="description"
                rows={6}
                placeholder="Size, age, any wear, and where to pick it up."
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  clearFieldError("description");
                }}
                aria-invalid={!!fieldErrors.description}
              />
              <FieldError>{fieldErrors.description?.[0]}</FieldError>
            </Field>
          </FieldGroup>
        </FormSection>

        <FormSection title="Condition and price">
          <FieldGroup>
            <Field data-invalid={!!fieldErrors.condition}>
              <FieldLabel id="condition-label">Condition</FieldLabel>
              <ChoiceGroup
                name="condition"
                labelledBy="condition-label"
                options={listingConditions.map((option) => ({ value: option, label: conditionLabels[option] }))}
                value={condition}
                onChange={(value) => {
                  setCondition(value);
                  clearFieldError("condition");
                }}
              />
              <FieldError>{fieldErrors.condition?.[0]}</FieldError>
            </Field>

            <Field data-invalid={!!fieldErrors.priceCents}>
              <FieldLabel htmlFor="price">Price</FieldLabel>
              <PriceInput
                id="price"
                placeholder="0"
                className="max-w-40 [&_input]:h-11 [&_input]:text-base"
                value={priceDollars}
                onValueChange={(value) => {
                  setPriceDollars(value);
                  clearFieldError("priceCents");
                }}
                aria-invalid={!!fieldErrors.priceCents}
              />
              <FieldDescription>Enter 0 to give it away for free.</FieldDescription>
              <FieldError>{fieldErrors.priceCents?.[0]}</FieldError>
            </Field>
          </FieldGroup>
        </FormSection>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
        <div className="dark rounded-2xl bg-black p-4 text-foreground">
          <p className="mb-3 text-sm text-white/60">Preview</p>
          <div className="mx-auto max-w-60 lg:max-w-none">
            <ListingCardContent
            title={title.trim() || "Your listing title"}
            priceLabel={priceDollars === "" ? "$–" : formatPrice(Math.round(Number(priceDollars) * 100))}
            imageUrl={cover ? (cover.kind === "attached" ? cover.image.url : cover.previewUrl) : null}
            categoryName={selectedCategory?.name ?? "Category"}
            conditionLabel={condition ? conditionLabels[condition as ListingCondition] : "Condition"}
            />
          </div>
        </div>

        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}

        <div className="flex gap-2">
          <Button type="submit" size="lg" className="flex-1" disabled={isSaving}>
            {isSaving ? "Saving…" : listing ? "Save changes" : "Publish listing"}
          </Button>
          <Link
            href={listing ? `/listings/${listing.id}` : "/"}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Cancel
          </Link>
        </div>
      </aside>
    </form>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight font-stretch-expanded">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

// Radio buttons drawn as pills; the native inputs keep keyboard and screen reader support.
function ChoiceGroup({
  name,
  labelledBy,
  options,
  value,
  onChange,
}: {
  name: string;
  labelledBy: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option.value}
          className="cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors hover:border-foreground/40 has-checked:border-carolina has-checked:bg-carolina has-checked:text-black has-focus-visible:ring-3 has-focus-visible:ring-ring/60"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

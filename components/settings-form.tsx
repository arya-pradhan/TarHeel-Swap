"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/fetch-json";
import { createClient } from "@/lib/supabase/client";
import type { MyProfile } from "@/lib/types";
import { fileExtension, MAX_PHOTO_BYTES } from "@/lib/uploads";
import { profileUpdateSchema } from "@/lib/validation";

type FieldErrors = { displayName?: string; bio?: string; avatar?: string };

export function SettingsForm({ profile }: { profile: MyProfile }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? "");
  // savedAvatarUrl is what the profile has now; avatarUrl is what this form will save (null = remove).
  const [savedAvatarUrl, setSavedAvatarUrl] = useState(profile.avatarUrl);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [avatarFile, setAvatarFile] = useState<{ file: File; previewUrl: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  function pickAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFieldErrors({ ...fieldErrors, avatar: `${file.name} isn't an image.` });
    } else if (file.size > MAX_PHOTO_BYTES) {
      setFieldErrors({ ...fieldErrors, avatar: `${file.name} is larger than 5 MB.` });
    } else {
      setAvatarFile({ file, previewUrl: URL.createObjectURL(file) });
      setFieldErrors({ ...fieldErrors, avatar: undefined });
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = profileUpdateSchema.safeParse({ displayName, bio });
    if (!parsed.success) {
      const errors = z.flattenError(parsed.error).fieldErrors;
      setFieldErrors({ displayName: errors.displayName?.[0], bio: errors.bio?.[0] });
      return;
    }
    setFieldErrors({});
    setIsSaving(true);

    const supabase = createClient();
    const avatars = supabase.storage.from("avatars");
    let uploadedPath: string | null = null;
    try {
      let nextAvatarUrl = avatarUrl;
      if (avatarFile) {
        uploadedPath = `${profile.id}/${crypto.randomUUID()}.${fileExtension(avatarFile.file)}`;
        const { error } = await avatars.upload(uploadedPath, avatarFile.file, { contentType: avatarFile.file.type });
        if (error) throw new Error(`Couldn't upload the avatar: ${error.message}`);
        nextAvatarUrl = avatars.getPublicUrl(uploadedPath).data.publicUrl;
      }

      const { profile: saved } = await fetchJson<{ profile: MyProfile }>("/api/me", {
        method: "PATCH",
        body: { ...parsed.data, avatarUrl: nextAvatarUrl },
      });

      // The old avatar file is no longer used; removing it is best-effort.
      const oldPath = savedAvatarUrl?.split("/storage/v1/object/public/avatars/")[1];
      if (oldPath && saved.avatarUrl !== savedAvatarUrl) await avatars.remove([oldPath]);

      setSavedAvatarUrl(saved.avatarUrl);
      setAvatarUrl(saved.avatarUrl);
      setAvatarFile(null);
      toast.success("Profile saved");
      router.refresh();
    } catch (err) {
      if (uploadedPath) await avatars.remove([uploadedPath]);
      toast.error(err instanceof Error ? err.message : "Couldn't save your profile");
    } finally {
      setIsSaving(false);
    }
  }

  const shownAvatarUrl = avatarFile?.previewUrl ?? avatarUrl;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!fieldErrors.avatar}>
          <FieldLabel htmlFor="avatar">Avatar</FieldLabel>
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              {shownAvatarUrl && <AvatarImage src={shownAvatarUrl} alt="" />}
              <AvatarFallback className="text-xl">{(displayName || profile.username).charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <Input id="avatar" type="file" accept="image/*" onChange={pickAvatar} className="min-w-0" />
            {shownAvatarUrl && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setAvatarFile(null);
                  setAvatarUrl(null);
                }}
              >
                Remove
              </Button>
            )}
          </div>
          <FieldDescription>An image up to 5 MB.</FieldDescription>
          <FieldError>{fieldErrors.avatar}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="username">Username</FieldLabel>
          <Input id="username" value={`@${profile.username}`} disabled />
        </Field>

        <Field data-invalid={!!fieldErrors.displayName}>
          <FieldLabel htmlFor="displayName">Display name</FieldLabel>
          <Input
            id="displayName"
            maxLength={50}
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
              setFieldErrors({ ...fieldErrors, displayName: undefined });
            }}
            aria-invalid={!!fieldErrors.displayName}
          />
          <FieldError>{fieldErrors.displayName}</FieldError>
        </Field>

        <Field data-invalid={!!fieldErrors.bio}>
          <FieldLabel htmlFor="bio">Bio</FieldLabel>
          <Textarea
            id="bio"
            rows={4}
            maxLength={500}
            value={bio}
            onChange={(event) => {
              setBio(event.target.value);
              setFieldErrors({ ...fieldErrors, bio: undefined });
            }}
            aria-invalid={!!fieldErrors.bio}
          />
          <FieldDescription>Shown on your public profile. Up to 500 characters.</FieldDescription>
          <FieldError>{fieldErrors.bio}</FieldError>
        </Field>

        <div>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

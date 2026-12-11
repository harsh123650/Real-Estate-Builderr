"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/ToastProvider";
import { toDateInputValue } from "@/lib/utils/format";

interface ProjectFormProps {
  mode: "create" | "edit";
  initialData?: {
    id: string;
    name: string;
    city: string;
    area: string;
    description: string;
    possessionDate: string;
    coverImage: string | null;
  };
  onSuccess?: (projectId: string) => void;
}

export function ProjectForm({ mode, initialData, onSuccess }: ProjectFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState(initialData?.name ?? "");
  const [city, setCity] = useState(initialData?.city ?? "");
  const [area, setArea] = useState(initialData?.area ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [possessionDate, setPossessionDate] = useState(
    initialData?.possessionDate
      ? toDateInputValue(initialData.possessionDate)
      : "2027-12-31"
  );
  const [coverImage, setCoverImage] = useState(initialData?.coverImage ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "create" ? "/api/projects" : `/api/projects/${initialData?.id}`;
      const method = mode === "create" ? "POST" : "PUT";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          city,
          area,
          description,
          possessionDate,
          coverImage: coverImage.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save project.");
        return;
      }

      showToast(
        mode === "create"
          ? `Project "${data.project.name}" created successfully.`
          : `Project "${data.project.name}" updated successfully.`,
        "success"
      );

      if (onSuccess) {
        onSuccess(data.project.id);
      } else {
        router.push(`/builder/projects/${data.project.id}`);
      }
      router.refresh();
    } catch {
      setError("Network error while saving project.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="project-name"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Project Name *
          </label>
          <input
            id="project-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Green Valley Residency"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="project-city"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            City *
          </label>
          <input
            id="project-city"
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Pune"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="project-area"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Area / Locality *
          </label>
          <input
            id="project-area"
            type="text"
            required
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. Baner, Maharashtra"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="project-possession"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Possession Date *
          </label>
          <input
            id="project-possession"
            type="date"
            required
            value={possessionDate}
            onChange={(e) => setPossessionDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="project-cover"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Cover Image URL (Optional)
          </label>
          <input
            id="project-cover"
            type="url"
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="project-description"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Description *
          </label>
          <textarea
            id="project-description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Modern residential apartments with clubhouse, landscaped gardens..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting
            ? "Saving..."
            : mode === "create"
              ? "Create Project"
              : "Save Changes"}
        </button>
      </div>
    </form>
  );
}

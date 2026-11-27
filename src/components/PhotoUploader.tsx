"use client";

import { useRef, useState } from "react";
import { Camera, Trash2, Sparkles, Upload } from "lucide-react";
import type { RoomPhoto } from "@/lib/types";

interface PhotoUploaderProps {
  photos: RoomPhoto[];
  onAddPhotos: (files: FileList) => void;
  onRemovePhoto: (id: string) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  error: string | null;
}

export function PhotoUploader({
  photos,
  onAddPhotos,
  onRemovePhoto,
  onAnalyze,
  isAnalyzing,
  error,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      onAddPhotos(e.dataTransfer.files);
    }
  };

  return (
    <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)] md:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#006591] uppercase">
            01 / Visual Telemetry
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#131b2e] md:text-xl">
            Room Photo Upload
          </h2>
        </div>
        <span className="rounded-full bg-[#f2f3ff] px-3 py-1 text-xs font-medium text-[#3e4850] tabular-nums">
          {photos.length}/5 photos added
        </span>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition ${
          isDragging
            ? "border-[#0ea5e9] bg-[#f0f9ff]"
            : "border-[#bec8d2] bg-[#f2f3ff]/60 hover:border-[#006591] hover:bg-[#f2f3ff]"
        }`}
      >
        <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e2e7ff] text-[#006591]">
          {isDragging ? <Upload className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
        </div>
        <p className="text-sm font-semibold text-[#131b2e]">
          Drag & drop room photos here, or click to browse
        </p>
        <p className="mt-1 text-xs text-[#64748b]">
          Capture sinks, floor corners, vents, and windows for AI dust & moisture detection (Max 5)
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          // The input lives inside the drop zone: without this, its click bubbles
          // back to the zone's onClick, re-triggering the picker and cancelling it
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            if (e.target.files?.length) {
              onAddPhotos(e.target.files);
              e.target.value = "";
            }
          }}
        />
      </div>

      {/* Photo Previews */}
      {photos.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative overflow-hidden rounded-xl border border-[#e2e8f0] bg-[#f8fafc]"
            >
              <img
                src={photo.dataUrl}
                alt={photo.label}
                className="h-28 w-full object-cover"
              />
              {photo.riskTag && (
                <span className="absolute left-2 top-2 rounded-full bg-[#ffdad6]/95 px-2 py-0.5 text-[10px] font-semibold text-[#93000a]">
                  {photo.riskTag}
                </span>
              )}
              <button
                type="button"
                aria-label={`Remove ${photo.label}`}
                disabled={isAnalyzing}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemovePhoto(photo.id);
                }}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#131b2e]/75 text-white transition hover:bg-[#ba1a1a]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <div className="bg-gradient-to-t from-[#131b2e]/80 to-transparent px-2.5 py-1.5 text-xs font-medium text-white">
                {photo.label}
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-[#93000a]">
          {error}
        </p>
      )}

      {/* Analyze CTA */}
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          disabled={photos.length === 0 || isAnalyzing}
          onClick={onAnalyze}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#006591] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004c6e] disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
        >
          <Sparkles className="h-4 w-4" />
          {isAnalyzing ? "Analyzing Room Air Quality..." : "Analyze Room Air Quality"}
        </button>
      </div>
    </section>
  );
}

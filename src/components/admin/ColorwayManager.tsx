import { useState } from "react";
import { Check, Trash2, Upload } from "lucide-react";

export interface ColorVariant {
  name: string;
  hex: string;
  image?: string;
}

export const BLANK_COLOR_PALETTE: ColorVariant[] = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Off White", hex: "#F5F1E8" },
  { name: "Grey", hex: "#808080" },
  { name: "Charcoal", hex: "#36454F" },
  { name: "Navy", hex: "#172554" },
  { name: "Royal Blue", hex: "#2563EB" },
  { name: "Sky Blue", hex: "#87CEEB" },
  { name: "Red", hex: "#DC2626" },
  { name: "Burgundy", hex: "#800020" },
  { name: "Green", hex: "#166534" },
  { name: "Olive", hex: "#687443" },
  { name: "Beige", hex: "#D6C2A1" },
  { name: "Brown", hex: "#795548" },
  { name: "Pink", hex: "#E8A0BF" },
];

export const DEFAULT_BLANK_COLORS = BLANK_COLOR_PALETTE.filter(
  (color) => ["Black", "White", "Off White"].includes(color.name)
);

interface ColorwayManagerProps {
  value: ColorVariant[];
  onChange: (colors: ColorVariant[]) => void;
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const image = new Image();

      image.onerror = () => reject(new Error("Invalid image."));
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 1200;
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Could not process image."));
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };

      image.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

// Standalone reusable colorway editor. Not currently rendered inside
// admin.tsx's GarmentModal (that modal has its own inline colorway UI so it
// can share state with the rest of the form), but it's exported here in case
// you want a drop-in colorway picker elsewhere later.
export default function ColorwayManager({
  value,
  onChange,
}: ColorwayManagerProps) {
  const [uploading, setUploading] = useState<string | null>(null);

  const toggleColor = (color: ColorVariant) => {
    const exists = value.some((item) => item.name === color.name);

    onChange(
      exists
        ? value.filter((item) => item.name !== color.name)
        : [...value, color]
    );
  };

  const uploadColorImage = async (colorName: string, file?: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      window.alert("Please select an image file.");
      return;
    }

    try {
      setUploading(colorName);
      const image = await compressImage(file);

      onChange(
        value.map((color) =>
          color.name === colorName ? { ...color, image } : color
        )
      );
    } catch {
      window.alert("Could not upload this image. Please try again.");
    } finally {
      setUploading(null);
    }
  };

  const removeImage = (colorName: string) => {
    onChange(
      value.map((color) =>
        color.name === colorName
          ? { ...color, image: undefined }
          : color
      )
    );
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-background p-4">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider">
          Available Colours
        </h3>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Select the colours available for this garment.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {BLANK_COLOR_PALETTE.map((color) => {
          const selected = value.some(
            (item) => item.name === color.name
          );

          return (
            <button
              key={color.name}
              type="button"
              onClick={() => toggleColor(color)}
              aria-pressed={selected}
              className={`flex items-center gap-2 rounded-xl border px-2 py-2 text-left text-[11px] transition ${
                selected
                  ? "border-foreground bg-muted text-foreground"
                  : "border-border text-muted-foreground hover:border-foreground/50"
              }`}
            >
              <span
                className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                style={{ backgroundColor: color.hex }}
              />
              <span className="truncate">{color.name}</span>
              {selected && (
                <Check className="ml-auto h-3.5 w-3.5 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        <h4 className="text-[11px] font-bold uppercase tracking-wider">
          Colour Photos ({value.length})
        </h4>

        {value.map((color) => (
          <div
            key={color.name}
            className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-2 sm:w-36">
              <span
                className="h-7 w-7 rounded-full border border-black/15"
                style={{ backgroundColor: color.hex }}
              />
              <span className="text-xs font-semibold">
                {color.name}
              </span>
            </div>

            {color.image ? (
              <div className="flex flex-1 items-center gap-3">
                <img
                  src={color.image}
                  alt={`${color.name} garment`}
                  className="h-16 w-14 rounded-lg border object-cover"
                />
                <span className="text-[11px] text-emerald-600">
                  Photo added
                </span>
                <button
                  type="button"
                  onClick={() => removeImage(color.name)}
                  className="ml-auto rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                  aria-label={`Remove ${color.name} photo`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-[11px] font-semibold text-muted-foreground hover:border-foreground hover:text-foreground">
                <Upload className="h-4 w-4" />
                {uploading === color.name
                  ? "Processing image..."
                  : `Upload ${color.name} photo`}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading !== null}
                  onChange={(event) => {
                    void uploadColorImage(
                      color.name,
                      event.target.files?.[0]
                    );
                    event.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        ))}

        {value.length === 0 && (
          <p className="rounded-xl border border-dashed border-rose-300 p-3 text-xs text-rose-600">
            Select at least one colour.
          </p>
        )}
      </div>
    </div>
  );
}


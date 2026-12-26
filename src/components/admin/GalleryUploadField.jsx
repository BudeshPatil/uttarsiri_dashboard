import { ImagePlus, X } from 'lucide-react';
import { getMediaUrl } from '@/config/api';
import { Button } from '@/components/ui/button';
import FormField from '@/components/admin/FormField';

export default function GalleryUploadField({
  label = 'Gallery images',
  hint = 'Upload multiple images for the category gallery.',
  value = [],
  onChange,
  uploading,
  onUpload,
}) {
  const images = Array.isArray(value) ? value : [];

  const removeAt = (index) => {
    onChange(images.filter((_, i) => i !== index));
  };

  return (
    <FormField label={label} hint={hint}>
      <div className="space-y-3">
        {images.length === 0 ? (
          <p className="text-sm text-muted-foreground">No gallery images yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {images.map((image, index) => (
              <div key={`${image}-${index}`} className="relative overflow-hidden rounded-xl border border-border bg-muted/40">
                <img
                  src={getMediaUrl(image)}
                  alt=""
                  className="h-24 w-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-1.5 right-1.5 h-7 w-7"
                  onClick={() => removeAt(index)}
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <Button type="button" variant="outline" disabled={uploading} asChild className="w-fit">
          <label className="cursor-pointer">
            <ImagePlus className="w-4 h-4 mr-2" />
            {uploading ? 'Uploading...' : 'Upload gallery images'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={onUpload}
              disabled={uploading}
            />
          </label>
        </Button>
      </div>
    </FormField>
  );
}

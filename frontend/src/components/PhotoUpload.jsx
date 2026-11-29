import { useRef, useState, useEffect } from 'react'
import { Camera, X, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function PhotoUpload({ photos = [], onPhotosChange, maxPhotos = 5 }) {
  const inputRef = useRef(null)
  const [previews, setPreviews] = useState([])
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const urls = photos.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [photos])

  const handleFiles = (fileList) => {
    const incoming = Array.from(fileList || [])
    const valid = []

    for (const file of incoming) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: Only JPEG, PNG, and WebP images are supported.`)
        continue
      }
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`${file.name}: Image must be smaller than 10MB.`)
        continue
      }
      valid.push(file)
    }

    const combined = [...photos, ...valid].slice(0, maxPhotos)
    if (photos.length + valid.length > maxPhotos) {
      toast.warning(`Maximum ${maxPhotos} photos allowed.`)
    }
    onPhotosChange(combined)
  }

  const removePhoto = (index) => {
    const next = photos.filter((_, i) => i !== index)
    onPhotosChange(next)
  }

  return (
    <div className="space-y-4">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-400 hover:bg-gray-50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <div className="mx-auto mb-2 h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center">
          {dragging ? (
            <UploadCloud className="h-5 w-5 text-blue-600" />
          ) : (
            <Camera className="h-5 w-5 text-blue-600" />
          )}
        </div>
        <p className="text-sm font-medium">Click or drag photos here</p>
        <p className="text-xs text-muted-foreground mt-1">
          JPEG, PNG, WebP up to 10MB ({photos.length}/{maxPhotos} uploaded)
        </p>
      </div>

      {previews.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {previews.map((src, i) => (
            <div key={i} className="relative aspect-square rounded-lg overflow-hidden border bg-muted group">
              <img src={src} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                aria-label="Remove photo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

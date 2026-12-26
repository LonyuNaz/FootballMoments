import { useRef, useState } from 'react'
import { uploadQuestionImage } from '../api/images'

type Props = {
  token: string
  /** Called after each image, with where it is stored. */
  onUploaded: (blobUri: string) => void
}

export function ImageUpload({ token, onUploaded }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState(false)
  const [uploaded, setUploaded] = useState<string[]>([])
  const [errors, setErrors] = useState<string[]>([])

  async function upload(files: File[]) {
    setUploaded([])
    setErrors([])
    setPending(true)
    // One at a time, so that one bad file doesn't stop the others.
    for (const file of files) {
      try {
        const blobUri = await uploadQuestionImage(file, token)
        setUploaded((current) => [...current, blobUri])
        onUploaded(blobUri)
      } catch (e) {
        setErrors((current) => [...current, `${file.name}: ${(e as Error).message}`])
      }
    }
    setPending(false)
  }

  return (
    <div className="upload">
      <button type="button" disabled={pending} onClick={() => input.current!.click()}>
        {pending ? 'Uploading…' : 'Upload images'}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        multiple
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          // Otherwise choosing the same file again does nothing.
          e.target.value = ''
          if (files.length > 0) upload(files)
        }}
      />
      <p className="note">JPEG, PNG, GIF or WebP, up to 10 MB each. Select them below once they are uploaded.</p>
      {uploaded.length > 0 && <p role="status">Uploaded: {uploaded.join(', ')}</p>}
      {errors.map((error, index) => (
        <p key={index} className="error" role="alert">{error}</p>
      ))}
    </div>
  )
}

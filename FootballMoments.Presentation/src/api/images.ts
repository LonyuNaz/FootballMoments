import { graphql } from './graphql'

const MAX_MEGABYTES = 10

/** The blobUris of all images in storage, or null if the API can't reach it. */
export async function fetchQuestionImages(token: string) {
  const data = await graphql<{ questionImages: string[] | null }>(
    `query QuestionImages {
      questionImages
    }`,
    {},
    token,
  )
  return data.questionImages
}

/** Returns the blobUri of the stored image. */
export async function uploadQuestionImage(file: File, token: string) {
  // The API checks this too, but could refuse a much larger file without a clear message.
  if (file.size > MAX_MEGABYTES * 1024 * 1024) throw new Error(`An image can be at most ${MAX_MEGABYTES} MB.`)

  const data = await graphql<{ uploadQuestionImage: string }>(
    `mutation UploadQuestionImage($fileName: String!, $contentBase64: String!) {
      uploadQuestionImage(fileName: $fileName, contentBase64: $contentBase64)
    }`,
    { fileName: file.name, contentBase64: await toBase64(file) },
    token,
  )
  return data.uploadQuestionImage
}

function toBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    // The result looks like "data:image/png;base64,iVBORw0…".
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('The file could not be read.'))
    reader.readAsDataURL(file)
  })
}

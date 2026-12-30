/**
 * Hands a text to the phone's share sheet, or copies it where there is none. Returns what to tell the user, or null
 * when the share sheet took over or was closed.
 */
export async function shareText(text: string) {
  try {
    if (navigator.share) {
      // Only text: with a separate URL some apps drop the text.
      await navigator.share({ text })
      return null
    }
    await navigator.clipboard.writeText(text)
    return 'Copied. Paste it wherever you like.'
  } catch (e) {
    // Closing the share sheet is not an error.
    return (e as Error).name === 'AbortError' ? null : 'Sharing is not available in this browser.'
  }
}

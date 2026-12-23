/**
 * Opens a tab during the click to avoid popup blocking, then loads the preview after pending
 * edits save.
 */
export async function openPreview(url: string, flushSave: () => Promise<void>) {
  const tab = window.open('about:blank', '_blank')
  if (!tab) throw new Error('Allow popups to open the presentation preview.')
  tab.opener = null
  tab.document.title = 'Opening preview…'

  try {
    await flushSave()
    tab.location.replace(new URL(url, window.location.href).href)
  } catch (error) {
    tab.close()
    throw error
  }
}

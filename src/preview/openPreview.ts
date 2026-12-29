/**
 * Opens a tab during the click to avoid popup blocking, then loads the preview after pending
 * edits save.
 */
export async function openPreview(url: string, flushSave: () => Promise<void>) {
  const tab = window.open('about:blank', '_blank')
  if (tab) {
    tab.opener = null
    tab.document.title = 'Opening preview…'
  }

  try {
    await flushSave()
    const destination = new URL(url, window.location.href).href
    if (tab) tab.location.replace(destination)
    else window.location.assign(destination)
  } catch (error) {
    tab?.close()
    throw error
  }
}

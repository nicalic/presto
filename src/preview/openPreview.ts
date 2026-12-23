export async function openPreview(url: string, flushSave: () => Promise<void>) {
  // Open during the click gesture, then navigate after saving to avoid popup blocking or stale data.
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

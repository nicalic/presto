import type { SlideElement } from '../../slides/elements/model'

/** One active dialog keeps panel, form, and element-editing state mutually exclusive. */
export type EditorDialog =
  | { type: 'title' | 'thumbnail' | 'delete' | 'slides' | 'revisions' }
  | { type: 'background'; slideId: string }
  | { type: 'element'; slideId: string; element: SlideElement; editing: boolean }

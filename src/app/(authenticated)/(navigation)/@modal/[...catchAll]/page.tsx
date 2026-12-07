// Soft navigation keeps a slot's last page when the new URL has no match in it,
// so without this the settings dialog would stay open after leaving /settings.
export default function CatchAll() {
  return null
}
